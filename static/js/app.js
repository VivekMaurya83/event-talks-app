// Global Application State
let appState = {
    notes: [],
    selectedNote: null,
    currentFilter: 'all',
    searchQuery: ''
};

// SVG Progress Circle Settings
const CIRCLE_RADIUS = 9;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS; // ~56.548

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refreshBtn'),
    syncStatus: document.getElementById('syncStatus'),
    lastUpdated: document.getElementById('lastUpdated'),
    statTotal: document.getElementById('statTotal'),
    statFeatures: document.getElementById('statFeatures'),
    statAnnouncements: document.getElementById('statAnnouncements'),
    statIssues: document.getElementById('statIssues'),
    statDeprecations: document.getElementById('statDeprecations'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    filterChips: document.getElementById('filterChips'),
    feedLoading: document.getElementById('feedLoading'),
    feedError: document.getElementById('feedError'),
    feedErrorMsg: document.getElementById('feedErrorMsg'),
    retryBtn: document.getElementById('retryBtn'),
    feedList: document.getElementById('feedList'),
    workspaceWelcome: document.getElementById('workspaceWelcome'),
    workspaceContent: document.getElementById('workspaceContent'),
    detailsBadge: document.getElementById('detailsBadge'),
    detailsDate: document.getElementById('detailsDate'),
    detailsBody: document.getElementById('detailsBody'),
    optIncludeDate: document.getElementById('optIncludeDate'),
    optAddHashtags: document.getElementById('optAddHashtags'),
    optIncludeLink: document.getElementById('optIncludeLink'),
    tweetTextarea: document.getElementById('tweetTextarea'),
    charCountRing: document.getElementById('charCountRing'),
    charCountCircle: document.getElementById('charCountCircle'),
    charCountNumber: document.getElementById('charCountNumber'),
    tweetBtn: document.getElementById('tweetBtn'),
    statsPanel: document.querySelector('.stats-panel')
};

// Initialize the Application
document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    fetchNotes(false);
    
    // Set up SVG stroke attributes
    if (elements.charCountCircle) {
        elements.charCountCircle.style.strokeDasharray = `${CIRCLE_CIRCUMFERENCE} ${CIRCLE_CIRCUMFERENCE}`;
        elements.charCountCircle.style.strokeDashoffset = CIRCLE_CIRCUMFERENCE;
    }
});

// Event Listeners Registration
function initEventListeners() {
    // Refresh buttons
    elements.refreshBtn.addEventListener('click', () => fetchNotes(true));
    elements.retryBtn.addEventListener('click', () => fetchNotes(true));
    
    // Search inputs
    elements.searchInput.addEventListener('input', handleSearch);
    elements.clearSearchBtn.addEventListener('click', clearSearch);
    
    // Filter chips clicking
    elements.filterChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        
        // Remove active class from all chips
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        
        setFilter(chip.dataset.type);
    });
    
    // Stats cards clicking (acts as filters)
    elements.statsPanel.addEventListener('click', (e) => {
        const card = e.target.closest('.stat-card');
        if (!card) return;
        
        // Find corresponding chip
        const type = card.dataset.filter;
        const chip = elements.filterChips.querySelector(`[data-type="${type}"]`);
        if (chip) {
            chip.click();
            // Scroll to feed list if on mobile view
            if (window.innerWidth <= 1024) {
                elements.feedList.scrollIntoView({ behavior: 'smooth' });
            }
        }
    });
    
    // Tweet formatting toggles
    elements.optIncludeDate.addEventListener('change', updateTweetDraft);
    elements.optAddHashtags.addEventListener('change', updateTweetDraft);
    elements.optIncludeLink.addEventListener('change', updateTweetDraft);
    
    // Tweet textarea live input
    elements.tweetTextarea.addEventListener('input', handleTweetTextareaInput);
    
    // Tweet action button
    elements.tweetBtn.addEventListener('click', launchTweetIntent);
}

// Fetch Notes from API
async function fetchNotes(forceRefresh = false) {
    setLoadingState(true);
    
    try {
        const url = `/api/notes${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            appState.notes = data.notes;
            updateSyncStatus(data.status, data.last_updated);
            renderDashboard();
        } else {
            throw new Error(data.message || "Unknown error occurred while fetching notes.");
        }
        
    } catch (error) {
        console.error("Fetch Notes Error:", error);
        showError(error.message);
    } finally {
        setLoadingState(false);
    }
}

// Update UI to Loading or Loaded
function setLoadingState(isLoading) {
    if (isLoading) {
        elements.refreshBtn.disabled = true;
        elements.refreshBtn.querySelector('.icon-refresh').classList.add('spin-anim');
        
        elements.syncStatus.querySelector('.status-dot').className = 'status-dot loading';
        elements.syncStatus.querySelector('.status-text').textContent = 'Syncing...';
        
        // Only show full loading if we don't have notes already (initial load)
        if (appState.notes.length === 0) {
            elements.feedLoading.style.display = 'flex';
            elements.feedError.style.display = 'none';
        }
    } else {
        elements.refreshBtn.disabled = false;
        elements.refreshBtn.querySelector('.icon-refresh').classList.remove('spin-anim');
    }
}

// Update Sync Info Header
function updateSyncStatus(status, lastUpdated) {
    const dot = elements.syncStatus.querySelector('.status-dot');
    const text = elements.syncStatus.querySelector('.status-text');
    
    dot.className = `status-dot ${status === 'success' ? 'success' : (status === 'warning' ? 'loading' : 'error')}`;
    
    if (status === 'success') {
        text.textContent = 'Synced';
    } else if (status === 'warning') {
        text.textContent = 'Sync Warning';
    } else {
        text.textContent = 'Sync Error';
    }
    
    elements.lastUpdated.textContent = `Last updated: ${lastUpdated || 'Never'}`;
}

// Render Dashboard (Stats & Feed)
function renderDashboard() {
    elements.feedLoading.style.display = 'none';
    elements.feedError.style.display = 'none';
    
    // Update Stats Panel
    const counts = {
        total: appState.notes.length,
        feature: 0,
        announcement: 0,
        issue: 0,
        deprecation: 0
    };
    
    appState.notes.forEach(note => {
        const type = note.type.toLowerCase();
        if (type.includes('feature')) counts.feature++;
        else if (type.includes('announcement')) counts.announcement++;
        else if (type.includes('issue')) counts.issue++;
        else if (type.includes('deprecation')) counts.deprecation++;
    });
    
    elements.statTotal.textContent = counts.total;
    elements.statFeatures.textContent = counts.feature;
    elements.statAnnouncements.textContent = counts.announcement;
    elements.statIssues.textContent = counts.issue;
    elements.statDeprecations.textContent = counts.deprecation;
    
    // Filter and Search notes
    renderFeedList();
}

// Render Feed List
function renderFeedList() {
    elements.feedList.innerHTML = '';
    
    const filteredNotes = getFilteredAndSearchedNotes();
    
    if (filteredNotes.length === 0) {
        elements.feedList.innerHTML = `
            <div class="no-results">
                <p>No release notes found matching your criteria.</p>
            </div>
        `;
        return;
    }
    
    filteredNotes.forEach(note => {
        const card = document.createElement('article');
        card.className = `feed-card ${appState.selectedNote && appState.selectedNote.id === note.id ? 'active' : ''}`;
        card.dataset.id = note.id;
        
        const typeClass = getBadgeClass(note.type);
        
        card.innerHTML = `
            <div class="card-header">
                <span class="badge ${typeClass}">${note.type}</span>
                <span class="card-date">${note.date}</span>
            </div>
            <p class="card-preview">${escapeHtml(note.text)}</p>
        `;
        
        card.addEventListener('click', () => selectNote(note));
        elements.feedList.appendChild(card);
    });
}

// Get Badge Class based on type
function getBadgeClass(type) {
    const t = type.toLowerCase();
    if (t.includes('feature')) return 'badge-feature';
    if (t.includes('announcement')) return 'badge-announcement';
    if (t.includes('issue')) return 'badge-issue';
    if (t.includes('deprecation')) return 'badge-deprecation';
    return 'badge-generic';
}

// Filter and Search Notes logic
function getFilteredAndSearchedNotes() {
    return appState.notes.filter(note => {
        // Filter match
        let matchesFilter = true;
        if (appState.currentFilter !== 'all') {
            matchesFilter = note.type.toLowerCase().includes(appState.currentFilter);
        }
        
        // Search match
        let matchesSearch = true;
        if (appState.searchQuery) {
            const query = appState.searchQuery.toLowerCase();
            matchesSearch = note.text.toLowerCase().includes(query) || 
                            note.type.toLowerCase().includes(query) || 
                            note.date.toLowerCase().includes(query);
        }
        
        return matchesFilter && matchesSearch;
    });
}

// Select a release note item
function selectNote(note) {
    appState.selectedNote = note;
    
    // Highlight Card
    document.querySelectorAll('.feed-card').forEach(card => {
        if (card.dataset.id === note.id) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });
    
    // Render Workspace
    elements.workspaceWelcome.style.display = 'none';
    elements.workspaceContent.style.display = 'flex';
    
    // Set Badge & Date
    elements.detailsBadge.className = `badge ${getBadgeClass(note.type)}`;
    elements.detailsBadge.textContent = note.type;
    elements.detailsDate.textContent = note.date;
    
    // Render HTML content
    // Check if the html starts with header, if yes remove the header since we show the badge
    let displayHtml = note.html;
    elements.detailsBody.innerHTML = `<h3>${note.type}</h3>` + displayHtml;
    
    // Populate Composer text
    updateTweetDraft();
    
    // Scroll workspace into view on mobile
    if (window.innerWidth <= 1024) {
        elements.workspacePane.scrollIntoView({ behavior: 'smooth' });
    }
}

// Generate the Tweet Draft
function updateTweetDraft() {
    if (!appState.selectedNote) return;
    
    const note = appState.selectedNote;
    const includeDate = elements.optIncludeDate.checked;
    const addHashtags = elements.optAddHashtags.checked;
    const includeLink = elements.optIncludeLink.checked;
    
    let prefix = `BigQuery ${note.type}: `;
    if (includeDate) {
        prefix = `[${note.date}] BigQuery ${note.type}:\n`;
    }
    
    let link = "";
    if (includeLink) {
        link = " https://cloud.google.com/bigquery/docs/release-notes";
    }
    
    let hashtags = "";
    if (addHashtags) {
        hashtags = "\n#BigQuery #GoogleCloud #GCP";
    }
    
    // Twitter 280-char calculation budget
    const reservedLength = prefix.length + link.length + hashtags.length;
    const maxBodyLength = 280 - reservedLength;
    
    let body = note.text;
    if (body.length > maxBodyLength) {
        // Truncate cleanly at word boundary
        let truncated = body.substring(0, maxBodyLength - 3);
        const lastSpace = truncated.lastIndexOf(' ');
        if (lastSpace > 0) {
            truncated = truncated.substring(0, lastSpace);
        }
        body = truncated + "...";
    }
    
    const tweetText = `${prefix}${body}${link}${hashtags}`;
    elements.tweetTextarea.value = tweetText;
    
    updateCharacterCount(tweetText.length);
}

// Handle Custom Tweaking in TextArea
function handleTweetTextareaInput() {
    const text = elements.tweetTextarea.value;
    updateCharacterCount(text.length);
}

// Update Character progress circle metrics
function updateCharacterCount(count) {
    const limit = 280;
    const remaining = limit - count;
    
    elements.charCountNumber.textContent = remaining;
    
    // Visual indicators classes
    elements.charCountRing.classList.remove('warn', 'danger');
    if (remaining <= 20 && remaining >= 0) {
        elements.charCountRing.classList.add('warn');
    } else if (remaining < 0) {
        elements.charCountRing.classList.add('danger');
    }
    
    // Update SVG stroke-dashoffset
    const progress = Math.min(count, limit) / limit;
    const offset = CIRCLE_CIRCUMFERENCE - (progress * CIRCLE_CIRCUMFERENCE);
    elements.charCountCircle.style.strokeDashoffset = offset;
    
    // Color stroke based on count
    if (remaining < 0) {
        elements.charCountCircle.style.stroke = 'var(--color-deprecation)';
    } else if (remaining <= 20) {
        elements.charCountCircle.style.stroke = 'var(--color-issue)';
    } else {
        elements.charCountCircle.style.stroke = 'var(--color-twitter)';
    }
    
    // Disable tweet button if empty or exceeds limit
    elements.tweetBtn.disabled = (count === 0 || remaining < 0);
}

// Launch Tweet Action Web Intent
function launchTweetIntent() {
    const text = elements.tweetTextarea.value;
    if (!text || text.length > 280) return;
    
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'width=550,height=420,referrerpolicy=no-referrer');
}

// Set Active Category Filter
function setFilter(type) {
    appState.currentFilter = type;
    
    // Sync chip highlighting
    document.querySelectorAll('.chip').forEach(chip => {
        if (chip.dataset.type === type) {
            chip.classList.add('active');
        } else {
            chip.classList.remove('active');
        }
    });
    
    // Synchronize stats card highlighting
    document.querySelectorAll('.stat-card').forEach(card => {
        if (card.dataset.filter === type) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });
    
    renderFeedList();
}

// Search Filter Handler
function handleSearch(e) {
    appState.searchQuery = e.target.value;
    
    if (appState.searchQuery.length > 0) {
        elements.clearSearchBtn.style.display = 'block';
    } else {
        elements.clearSearchBtn.style.display = 'none';
    }
    
    renderFeedList();
}

// Clear Search Input Handler
function clearSearch() {
    elements.searchInput.value = '';
    appState.searchQuery = '';
    elements.clearSearchBtn.style.display = 'none';
    renderFeedList();
}

// Show API/Network Error
function showError(message) {
    elements.feedLoading.style.display = 'none';
    elements.feedError.style.display = 'flex';
    elements.feedErrorMsg.textContent = message || "An unexpected error occurred while communicating with the server.";
    elements.syncStatus.querySelector('.status-dot').className = 'status-dot error';
    elements.syncStatus.querySelector('.status-text').textContent = 'Error';
}

// Utilities: HTML escape
function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
