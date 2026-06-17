import os
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_FILE = "notes_cache.json"

# In-memory cache
cache = {
    "notes": [],
    "last_updated": None,
    "status": "idle"
}

def clean_html_to_text(html):
    """
    Converts HTML release note body to clean plain text.
    Handles links by formatting them as 'text (url)' or just keeping text
    if the url is too long. Strips other HTML tags.
    """
    if not html:
        return ""
    
    # 1. Format hyperlinks: <a href="url">text</a> -> text (url)
    # If the URL is relative, prepend Google Cloud base URL
    base_url = "https://cloud.google.com"
    
    def replace_link(match):
        href = match.group(1).strip()
        text = match.group(2).strip()
        if href.startswith('/'):
            href = base_url + href
        return f"{text} ({href})"
        
    text = re.sub(r'<a\s+(?:[^>]*?\s+)?href="([^"]+)"[^>]*>(.*?)</a>', replace_link, html)
    
    # 2. Format list items: <li>item</li> -> - item
    text = re.sub(r'<li>(.*?)</li>', r'- \1\n', text)
    
    # 3. Strip all other HTML tags
    text = re.sub(r'<[^>]+>', '', text)
    
    # 4. Resolve HTML entities
    entities = {
        '&nbsp;': ' ',
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&#39;': "'",
        '&mdash;': '—',
        '&ndash;': '–'
    }
    for ent, val in entities.items():
        text = text.replace(ent, val)
        
    # 5. Clean up multiple newlines/spaces
    text = re.sub(r'\n\s*\n', '\n\n', text)
    text = re.sub(r' +', ' ', text)
    return text.strip()

def fetch_and_parse_feed():
    """
    Fetches the BigQuery release notes XML feed, parses it,
    and returns a list of formatted release items.
    """
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    }
    req = urllib.request.Request(FEED_URL, headers=headers)
    
    # Add a timeout of 10 seconds
    with urllib.request.urlopen(req, timeout=10) as response:
        xml_data = response.read()
        
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    parsed_items = []
    
    # Loop through atom:entry elements
    for entry in root.findall('atom:entry', ns):
        date_str = entry.find('atom:title', ns).text
        date_str = date_str.strip() if date_str else "Unknown Date"
        
        updated_str = entry.find('atom:updated', ns).text
        updated_str = updated_str.strip() if updated_str else ""
        
        # Format the display date
        display_date = date_str
        try:
            # Try to parse ISO date to make sorting easier
            # e.g., 2026-06-16T00:00:00-07:00
            iso_date = updated_str.split('T')[0]
            parsed_dt = datetime.strptime(iso_date, "%Y-%m-%d")
            display_date = parsed_dt.strftime("%B %d, %Y")
        except Exception:
            pass
            
        content_el = entry.find('atom:content', ns)
        content_html = content_el.text if content_el is not None else ""
        
        # Split entry content into sections by <h3> tags
        matches = list(re.finditer(r'<h3>(.*?)</h3>(.*?)(?=<h3>|$)', content_html, re.DOTALL))
        
        entry_id = entry.find('atom:id', ns).text
        entry_id = entry_id.strip() if entry_id else str(time.time())
        
        if matches:
            for i, m in enumerate(matches):
                item_type = m.group(1).strip()
                item_html = m.group(2).strip()
                item_text = clean_html_to_text(item_html)
                
                # Create a unique ID for each split item
                unique_id = f"{entry_id}_{i}"
                
                parsed_items.append({
                    'id': unique_id,
                    'date': display_date,
                    'iso_date': updated_str,
                    'type': item_type,
                    'html': item_html,
                    'text': item_text
                })
        else:
            # Fallback if no <h3> tags are present in the entry
            item_text = clean_html_to_text(content_html)
            parsed_items.append({
                'id': entry_id,
                'date': display_date,
                'iso_date': updated_str,
                'type': 'Update',
                'html': content_html,
                'text': item_text
            })
            
    return parsed_items

def update_cache(force=False):
    """
    Updates the memory cache. If force is False, only updates
    if cache is empty or older than 10 minutes.
    """
    now = time.time()
    
    # Cache duration: 10 minutes (600 seconds)
    if not force and cache["notes"] and cache["last_updated"] and (now - cache["last_updated"] < 600):
        return True, "Served from cache"
        
    try:
        notes = fetch_and_parse_feed()
        cache["notes"] = notes
        cache["last_updated"] = now
        cache["status"] = "success"
        return True, "Cache updated successfully"
    except Exception as e:
        # If fetch fails but we already have notes in memory, keep them
        if cache["notes"]:
            cache["status"] = "warning"
            return True, f"Failed to refresh, showing cached data. Error: {str(e)}"
        else:
            cache["status"] = "error"
            return False, f"Failed to fetch release notes: {str(e)}"

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes', methods=['GET'])
def get_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    success, message = update_cache(force=force_refresh)
    
    formatted_time = ""
    if cache["last_updated"]:
        formatted_time = datetime.fromtimestamp(cache["last_updated"]).strftime("%Y-%m-%d %I:%M:%S %p")
        
    return jsonify({
        "success": success,
        "message": message,
        "status": cache["status"],
        "last_updated": formatted_time,
        "notes_count": len(cache["notes"]),
        "notes": cache["notes"]
    })

if __name__ == '__main__':
    # Initialize cache on start
    print("Pre-fetching release notes...")
    try:
        update_cache()
    except Exception as e:
        print(f"Initial fetch failed: {e}")
    app.run(debug=True, port=5000)
