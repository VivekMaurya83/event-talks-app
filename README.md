# BQ Notes Studio 🚀

A premium web application for exploring Google BigQuery release notes, filtering updates by categories, searching keywords, and custom-drafting/sharing them directly to X (Twitter).

Built with a responsive, modern dark graphite glassmorphic UI using **Python Flask** for the backend and **Vanilla HTML, JavaScript, and CSS** for the frontend.

---

## ✨ Features

- 🔄 **Dynamic Live Feed Sync**: Fetches release notes directly from [Google BigQuery Feed](https://docs.cloud.google.com/feeds/bigquery-release-notes.xml).
- 🧩 **Granular Split-Parsing**: Parses daily feeds and splits multi-update entries into distinct, selectable cards (e.g. splitting *Features*, *Issues*, *Announcements*, and *Deprecations* occurring on the same day).
- ⚡ **Resilient Memory Caching**: Maintains an in-memory database with a 10-minute validity. If Google Cloud's feed is down or offline, the dashboard falls back to cached data, preventing crashes.
- 🔍 **Interactive Filters & Full-Text Search**: Search keywords or click category chips/stats cards to instantly filter the feed on the client side.
- 🐦 **High-Fidelity X (Twitter) Composer**:
  - **Auto-Truncation**: Automatically drafts tweets under the 280-character limit based on user formatting checkboxes (Include Date, Add Hashtags, Include Official Documentation Link).
  - **SVG Progress Circle**: Animates the character counter. It lights up in yellow for warnings ($\le$ 20 chars left) and red when the limit is exceeded.
  - **Web Intent Integration**: Safely redirects the user to share the pre-composed text on X.
- 📱 **Fully Responsive Layout**: Uses a grid/flex layout that shifts from split-pane on desktop to stacked drawers on mobile.

---

## 🛠️ Technology Stack

- **Backend**: Python 3, Flask, XML ElementTree, Regex
- **Frontend**: Plain HTML5 (Semantic Structure), Vanilla CSS3 (Custom properties, grid, transitions), ES6+ JavaScript
- **Fonts**: Outfit & Inter (loaded from Google Fonts)

---

## 📁 Project Directory

```
bq_notes_viewer/
├── app.py                  # Flask server logic (XML retrieval, caching, routes)
├── templates/
│   └── index.html          # Main HTML structure & mockup interfaces
├── static/
│   ├── css/
│   │   └── style.css       # Premium CSS design system, colors & animation rules
│   └── js/
│       └── app.js          # Main client-side search, sync & SVG composer engine
├── .gitignore              # Excluded development dependencies & IDE metadata
└── README.md               # Project documentation
```

---

## 🚀 Installation & Setup

Ensure you have Python 3 installed on your machine.

### 1. Clone or Move to Workspace
Open your terminal and navigate to the project root directory:
```bash
cd bq_notes_viewer
```

### 2. Install Flask
If Flask is not already installed on your system, install it using `pip`:
```bash
pip install flask
```

### 3. Run the Development Server
Launch the Flask server:
```bash
python app.py
```

### 4. Visit the Application
Once the local server initializes, navigate to:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 📜 Usage Instructions

1. **Check Status**: In the header, the green status indicator shows whether the feed is synced with Google Cloud.
2. **Reload Feed**: Click **Refresh** to trigger a force-download and clear the memory cache.
3. **Filter Notes**: Click the stats counter tiles (e.g. *Features*, *Issues*) or the filter chips above the list to filter items.
4. **Search Updates**: Use the search input box to search keywords.
5. **Select & Share**:
   - Click a release card to view details in the workspace pane.
   - Adjust the formatting checkboxes (Include Date, Add Hashtags, Include Link).
   - Edit the pre-filled text in the tweet composer textarea.
   - Click **Tweet** to share directly on X.
