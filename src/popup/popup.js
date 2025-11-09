/**
 * popup.js
 *
 * Handles the popup UI logic for SummarizeAnyPage extension.
 * Communicates with content script and background worker.
 */

// DOM Elements
const elements = {
  settingsBtn: document.getElementById('settingsBtn'),
  statusMessage: document.getElementById('statusMessage'),
  focusQuery: document.getElementById('focusQuery'),
  summarizeBtn: document.getElementById('summarizeBtn'),
  loadingSpinner: document.getElementById('loadingSpinner'),
  summaryContainer: document.getElementById('summaryContainer'),
  errorContainer: document.getElementById('errorContainer'),

  // Summary elements
  summaryTitle: document.getElementById('summaryTitle'),
  mainSummary: document.getElementById('mainSummary'),
  keyPointsList: document.getElementById('keyPointsList'),
  insightsList: document.getElementById('insightsList'),
  sourcesList: document.getElementById('sourcesList'),
  insightsSection: document.getElementById('insightsSection'),
  sourcesSection: document.getElementById('sourcesSection'),
  wordCount: document.getElementById('wordCount'),
  timestamp: document.getElementById('timestamp'),

  // Action buttons
  copyBtn: document.getElementById('copyBtn'),
  openTabBtn: document.getElementById('openTabBtn'),
  retryBtn: document.getElementById('retryBtn'),
  errorMessage: document.getElementById('errorMessage'),
  optionsLink: document.getElementById('optionsLink')
};

// State
let currentSummary = null;
let currentPageData = null;

/**
 * Initialize the popup
 */
async function init() {
  console.log('Popup initializing...');

  // Set up event listeners
  setupEventListeners();

  // Check if there's a cached summary for this tab
  await checkForCachedSummary();
}

/**
 * Set up all event listeners
 */
function setupEventListeners() {
  elements.summarizeBtn.addEventListener('click', handleSummarize);
  elements.copyBtn.addEventListener('click', handleCopy);
  elements.openTabBtn.addEventListener('click', handleOpenTab);
  elements.retryBtn.addEventListener('click', handleSummarize);
  elements.settingsBtn.addEventListener('click', openSettings);
  elements.optionsLink.addEventListener('click', (e) => {
    e.preventDefault();
    openSettings();
  });
}

/**
 * Check for cached summary for current tab
 */
async function checkForCachedSummary() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const storage = await chrome.storage.local.get([`summary_${tab.id}`, 'lastSummaryTabId']);

    if (storage[`summary_${tab.id}`]) {
      const cachedResult = storage[`summary_${tab.id}`];
      if (cachedResult.success) {
        displaySummary(cachedResult.summary);
        showStatus('Loaded cached summary', 'success');
      } else if (cachedResult.error) {
        displayError(cachedResult.error);
      }
    }
  } catch (error) {
    console.error('Error checking cache:', error);
  }
}

/**
 * Handle summarize button click
 */
async function handleSummarize() {
  try {
    // Hide previous results
    hideAll();
    elements.loadingSpinner.classList.remove('hidden');
    elements.summarizeBtn.disabled = true;

    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab) {
      throw new Error('No active tab found');
    }

    // Extract text from the page
    console.log('Extracting text from page...');
    const pageData = await chrome.tabs.sendMessage(tab.id, {
      action: 'extractText'
    });

    if (!pageData || !pageData.text) {
      throw new Error('Could not extract text from this page. The page might be restricted or empty.');
    }

    if (pageData.text.length < 50) {
      throw new Error('Page content is too short to summarize (minimum 50 characters).');
    }

    currentPageData = pageData;
    console.log('Extracted', pageData.wordCount, 'words from page');

    // Get focus query if provided
    const focusQuery = elements.focusQuery.value.trim();

    // Get settings for summary length
    const settings = await chrome.storage.local.get(['summaryLength']);

    // Send to background for summarization
    console.log('Sending to background for summarization...');
    const result = await chrome.runtime.sendMessage({
      action: 'summarize',
      data: pageData,
      options: {
        length: settings.summaryLength || 'standard',
        focusQuery: focusQuery
      }
    });

    // Hide loading
    elements.loadingSpinner.classList.add('hidden');
    elements.summarizeBtn.disabled = false;

    if (result.success) {
      currentSummary = result.summary;
      displaySummary(result.summary);

      // Cache the result
      await chrome.storage.local.set({
        [`summary_${tab.id}`]: result
      });
    } else {
      throw new Error(result.error || 'Summarization failed');
    }

  } catch (error) {
    console.error('Summarization error:', error);
    elements.loadingSpinner.classList.add('hidden');
    elements.summarizeBtn.disabled = false;
    displayError(error.message);
  }
}

/**
 * Display the summary in the UI
 */
function displaySummary(summary) {
  hideAll();

  // Set title
  elements.summaryTitle.textContent = summary.title || 'Summary';

  // Set main summary
  elements.mainSummary.textContent = summary.main_summary;

  // Set key points
  elements.keyPointsList.innerHTML = '';
  if (summary.key_points && summary.key_points.length > 0) {
    summary.key_points.forEach(point => {
      const li = document.createElement('li');
      li.textContent = point;
      elements.keyPointsList.appendChild(li);
    });
  }

  // Set quick insights
  if (summary.quick_insights && summary.quick_insights.length > 0) {
    elements.insightsList.innerHTML = '';
    summary.quick_insights.forEach(insight => {
      const li = document.createElement('li');
      li.textContent = insight;
      elements.insightsList.appendChild(li);
    });
    elements.insightsSection.classList.remove('hidden');
  } else {
    elements.insightsSection.classList.add('hidden');
  }

  // Set sources
  if (summary.sources && summary.sources.length > 0) {
    elements.sourcesList.innerHTML = '';
    summary.sources.forEach(source => {
      const li = document.createElement('li');
      li.textContent = source;
      elements.sourcesList.appendChild(li);
    });
    elements.sourcesSection.classList.remove('hidden');
  } else {
    elements.sourcesSection.classList.add('hidden');
  }

  // Set metadata
  if (summary.wordCount) {
    elements.wordCount.textContent = `${summary.wordCount} words`;
  }

  if (summary.timestamp) {
    const date = new Date(summary.timestamp);
    elements.timestamp.textContent = date.toLocaleTimeString();
  }

  // Show summary container
  elements.summaryContainer.classList.remove('hidden');
}

/**
 * Display error message
 */
function displayError(message) {
  hideAll();
  elements.errorMessage.textContent = message;
  elements.errorContainer.classList.remove('hidden');
}

/**
 * Hide all content sections
 */
function hideAll() {
  elements.summaryContainer.classList.add('hidden');
  elements.errorContainer.classList.add('hidden');
  elements.loadingSpinner.classList.add('hidden');
  elements.statusMessage.classList.add('hidden');
}

/**
 * Show status message
 */
function showStatus(message, type = 'success') {
  elements.statusMessage.textContent = message;
  elements.statusMessage.className = `status-message ${type}`;
  elements.statusMessage.classList.remove('hidden');

  // Auto-hide after 3 seconds
  setTimeout(() => {
    elements.statusMessage.classList.add('hidden');
  }, 3000);
}

/**
 * Handle copy to clipboard
 */
async function handleCopy() {
  if (!currentSummary) return;

  try {
    // Format the summary as markdown
    let text = `# ${currentSummary.title}\n\n`;
    text += `## Summary\n${currentSummary.main_summary}\n\n`;

    if (currentSummary.key_points && currentSummary.key_points.length > 0) {
      text += `## Key Points\n`;
      currentSummary.key_points.forEach(point => {
        text += `- ${point}\n`;
      });
      text += '\n';
    }

    if (currentSummary.quick_insights && currentSummary.quick_insights.length > 0) {
      text += `## Quick Insights\n`;
      currentSummary.quick_insights.forEach(insight => {
        text += `- ${insight}\n`;
      });
      text += '\n';
    }

    if (currentSummary.sourceUrl) {
      text += `\nSource: ${currentSummary.sourceUrl}\n`;
    }

    // Copy to clipboard
    await navigator.clipboard.writeText(text);
    showStatus('Copied to clipboard!', 'success');

  } catch (error) {
    console.error('Copy error:', error);
    showStatus('Failed to copy to clipboard', 'error');
  }
}

/**
 * Handle open in new tab
 */
async function handleOpenTab() {
  if (!currentSummary) return;

  try {
    // Create HTML page with the summary
    const html = generateSummaryHTML(currentSummary);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);

    // Open in new tab
    await chrome.tabs.create({ url });

  } catch (error) {
    console.error('Open tab error:', error);
    showStatus('Failed to open in new tab', 'error');
  }
}

/**
 * Generate HTML page for summary
 */
function generateSummaryHTML(summary) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${summary.title} - Summary</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.7;
      color: #2d3748;
      background: #f7fafc;
      padding: 40px 20px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      padding: 40px;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    h1 {
      font-size: 32px;
      margin-bottom: 24px;
      color: #1a202c;
      border-bottom: 3px solid #667eea;
      padding-bottom: 16px;
    }
    h2 {
      font-size: 20px;
      margin: 32px 0 16px;
      color: #4a5568;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    p { margin-bottom: 16px; }
    ul {
      margin: 16px 0;
      padding-left: 24px;
    }
    li {
      margin-bottom: 12px;
    }
    .metadata {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e2e8f0;
      color: #718096;
      font-size: 14px;
    }
    .metadata a {
      color: #667eea;
      text-decoration: none;
    }
    .metadata a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>${summary.title}</h1>

    <h2>Summary</h2>
    <p>${summary.main_summary}</p>

    ${summary.key_points && summary.key_points.length > 0 ? `
      <h2>Key Points</h2>
      <ul>
        ${summary.key_points.map(p => `<li>${p}</li>`).join('')}
      </ul>
    ` : ''}

    ${summary.quick_insights && summary.quick_insights.length > 0 ? `
      <h2>Quick Insights</h2>
      <ul>
        ${summary.quick_insights.map(i => `<li>${i}</li>`).join('')}
      </ul>
    ` : ''}

    ${summary.sources && summary.sources.length > 0 ? `
      <h2>Sources</h2>
      <ul>
        ${summary.sources.map(s => `<li>${s}</li>`).join('')}
      </ul>
    ` : ''}

    <div class="metadata">
      ${summary.sourceUrl ? `<p>Source: <a href="${summary.sourceUrl}" target="_blank">${summary.sourceTitle || summary.sourceUrl}</a></p>` : ''}
      ${summary.wordCount ? `<p>Original word count: ${summary.wordCount}</p>` : ''}
      <p>Generated: ${new Date(summary.timestamp).toLocaleString()}</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Open settings/options page
 */
function openSettings() {
  chrome.runtime.openOptionsPage();
}

// Initialize on load
document.addEventListener('DOMContentLoaded', init);
