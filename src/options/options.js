/**
 * options.js
 *
 * Handles the options/settings page logic for SummarizeAnyPage extension.
 */

// DOM Elements
const elements = {
  // API Configuration
  useProxy: document.getElementById('useProxy'),
  apiEndpoint: document.getElementById('apiEndpoint'),
  apiKey: document.getElementById('apiKey'),
  toggleApiKey: document.getElementById('toggleApiKey'),
  proxyEndpoint: document.getElementById('proxyEndpoint'),
  directApiSettings: document.getElementById('directApiSettings'),
  proxySettings: document.getElementById('proxySettings'),

  // Summarization Settings
  summaryLength: document.getElementById('summaryLength'),

  // Privacy & Behavior
  autoSummarize: document.getElementById('autoSummarize'),
  showNotifications: document.getElementById('showNotifications'),

  // Actions
  saveBtn: document.getElementById('saveBtn'),
  resetBtn: document.getElementById('resetBtn'),
  testBtn: document.getElementById('testBtn'),
  statusMessage: document.getElementById('statusMessage'),

  // Links
  helpLink: document.getElementById('helpLink')
};

// Default settings
const DEFAULT_SETTINGS = {
  useProxy: false,
  apiEndpoint: 'https://api.openai.com/v1/chat/completions',
  apiKey: '',
  proxyEndpoint: 'http://localhost:3000/api/summarize',
  summaryLength: 'standard',
  autoSummarize: false,
  showNotifications: true
};

/**
 * Initialize the options page
 */
async function init() {
  console.log('Options page initializing...');

  // Load saved settings
  await loadSettings();

  // Set up event listeners
  setupEventListeners();
}

/**
 * Set up all event listeners
 */
function setupEventListeners() {
  // Proxy toggle
  elements.useProxy.addEventListener('change', handleProxyToggle);

  // API key visibility toggle
  elements.toggleApiKey.addEventListener('click', toggleApiKeyVisibility);

  // Action buttons
  elements.saveBtn.addEventListener('click', handleSave);
  elements.resetBtn.addEventListener('click', handleReset);
  elements.testBtn.addEventListener('click', handleTest);

  // Help link
  elements.helpLink.addEventListener('click', (e) => {
    e.preventDefault();
    showHelp();
  });
}

/**
 * Load settings from storage
 */
async function loadSettings() {
  try {
    const settings = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));

    // Merge with defaults
    const mergedSettings = { ...DEFAULT_SETTINGS, ...settings };

    // Apply to UI
    elements.useProxy.checked = mergedSettings.useProxy;
    elements.apiEndpoint.value = mergedSettings.apiEndpoint;
    elements.apiKey.value = mergedSettings.apiKey;
    elements.proxyEndpoint.value = mergedSettings.proxyEndpoint;
    elements.summaryLength.value = mergedSettings.summaryLength;
    elements.autoSummarize.checked = mergedSettings.autoSummarize;
    elements.showNotifications.checked = mergedSettings.showNotifications;

    // Update visibility based on proxy setting
    updateProxyVisibility(mergedSettings.useProxy);

  } catch (error) {
    console.error('Error loading settings:', error);
    showStatus('Error loading settings', 'error');
  }
}

/**
 * Handle proxy toggle
 */
function handleProxyToggle() {
  const useProxy = elements.useProxy.checked;
  updateProxyVisibility(useProxy);
}

/**
 * Update visibility of proxy vs direct API settings
 */
function updateProxyVisibility(useProxy) {
  if (useProxy) {
    elements.directApiSettings.classList.add('hidden');
    elements.proxySettings.classList.remove('hidden');
  } else {
    elements.directApiSettings.classList.remove('hidden');
    elements.proxySettings.classList.add('hidden');
  }
}

/**
 * Toggle API key visibility
 */
function toggleApiKeyVisibility() {
  const type = elements.apiKey.type;
  elements.apiKey.type = type === 'password' ? 'text' : 'password';

  // Update icon (optional)
  const eyeIcon = document.getElementById('eyeIcon');
  if (type === 'password') {
    // Showing - use eye-off icon
    eyeIcon.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
  } else {
    // Hidden - use eye icon
    eyeIcon.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  }
}

/**
 * Validate settings before saving
 */
function validateSettings() {
  const useProxy = elements.useProxy.checked;

  if (useProxy) {
    // Validate proxy endpoint
    const proxyEndpoint = elements.proxyEndpoint.value.trim();
    if (!proxyEndpoint) {
      return { valid: false, message: 'Proxy endpoint is required' };
    }

    try {
      new URL(proxyEndpoint);
    } catch (e) {
      return { valid: false, message: 'Proxy endpoint must be a valid URL' };
    }

  } else {
    // Validate direct API settings
    const apiEndpoint = elements.apiEndpoint.value.trim();
    const apiKey = elements.apiKey.value.trim();

    if (!apiEndpoint) {
      return { valid: false, message: 'API endpoint is required' };
    }

    if (!apiKey) {
      return { valid: false, message: 'API key is required' };
    }

    try {
      new URL(apiEndpoint);
    } catch (e) {
      return { valid: false, message: 'API endpoint must be a valid URL' };
    }
  }

  return { valid: true };
}

/**
 * Handle save button click
 */
async function handleSave() {
  try {
    // Validate settings
    const validation = validateSettings();
    if (!validation.valid) {
      showStatus(validation.message, 'error');
      return;
    }

    // Collect settings
    const settings = {
      useProxy: elements.useProxy.checked,
      apiEndpoint: elements.apiEndpoint.value.trim(),
      apiKey: elements.apiKey.value.trim(),
      proxyEndpoint: elements.proxyEndpoint.value.trim(),
      summaryLength: elements.summaryLength.value,
      autoSummarize: elements.autoSummarize.checked,
      showNotifications: elements.showNotifications.checked
    };

    // Save to storage
    await chrome.storage.local.set(settings);

    showStatus('Settings saved successfully!', 'success');

  } catch (error) {
    console.error('Error saving settings:', error);
    showStatus('Error saving settings: ' + error.message, 'error');
  }
}

/**
 * Handle reset button click
 */
async function handleReset() {
  if (!confirm('Are you sure you want to reset all settings to defaults? This cannot be undone.')) {
    return;
  }

  try {
    // Clear all settings and set defaults
    await chrome.storage.local.set(DEFAULT_SETTINGS);

    // Reload settings
    await loadSettings();

    showStatus('Settings reset to defaults', 'success');

  } catch (error) {
    console.error('Error resetting settings:', error);
    showStatus('Error resetting settings: ' + error.message, 'error');
  }
}

/**
 * Handle test button click
 */
async function handleTest() {
  try {
    elements.testBtn.disabled = true;
    elements.testBtn.textContent = 'Testing...';

    // Validate settings first
    const validation = validateSettings();
    if (!validation.valid) {
      showStatus(validation.message, 'error');
      return;
    }

    const useProxy = elements.useProxy.checked;

    if (useProxy) {
      // Test proxy endpoint
      const proxyEndpoint = elements.proxyEndpoint.value.trim();

      const response = await fetch(proxyEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: 'This is a test message to verify the proxy endpoint is working correctly.',
          title: 'Test',
          url: 'about:blank',
          options: { length: 'concise' }
        })
      });

      if (response.ok) {
        showStatus('Proxy endpoint is working correctly!', 'success');
      } else {
        const errorText = await response.text();
        showStatus(`Proxy endpoint error: ${response.status} - ${errorText}`, 'error');
      }

    } else {
      // Test direct API
      const apiEndpoint = elements.apiEndpoint.value.trim();
      const apiKey = elements.apiKey.value.trim();

      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'user',
              content: 'Say "API connection successful" if you receive this message.'
            }
          ],
          max_tokens: 20
        })
      });

      if (response.ok) {
        showStatus('API connection successful!', 'success');
      } else {
        const errorText = await response.text();
        let errorMessage = `API error: ${response.status}`;

        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.error?.message || errorMessage;
        } catch (e) {
          // Use default message
        }

        showStatus(errorMessage, 'error');
      }
    }

  } catch (error) {
    console.error('Test error:', error);
    showStatus('Test failed: ' + error.message, 'error');
  } finally {
    elements.testBtn.disabled = false;
    elements.testBtn.innerHTML = `
      <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
      Test Configuration
    `;
  }
}

/**
 * Show status message
 */
function showStatus(message, type = 'success') {
  elements.statusMessage.textContent = message;
  elements.statusMessage.className = `status-message ${type}`;
  elements.statusMessage.classList.remove('hidden');

  // Scroll to status message
  elements.statusMessage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  // Auto-hide after 5 seconds
  setTimeout(() => {
    elements.statusMessage.classList.add('hidden');
  }, 5000);
}

/**
 * Show help information
 */
function showHelp() {
  alert(`SummarizeAnyPage Help

SETUP:
1. Choose between Proxy or Direct API mode
2. If using Direct API: Enter your API endpoint and key
3. If using Proxy: Enter your backend proxy endpoint URL
4. Save settings and use Test button to verify

USAGE:
- Click the extension icon and press "Summarize Page"
- Right-click on any page and select "Summarize this page"
- Press Ctrl+Shift+S (Cmd+Shift+S on Mac) keyboard shortcut

SECURITY:
- Direct API mode stores your API key in browser storage (NOT SECURE)
- Use Proxy mode for production to keep API keys on your server
- See README.md for proxy server setup instructions

For more help, visit the GitHub repository.`);
}

// Initialize on load
document.addEventListener('DOMContentLoaded', init);
