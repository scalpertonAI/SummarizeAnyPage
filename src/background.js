/**
 * background.js
 *
 * Background service worker for the SummarizeAnyPage extension.
 * Handles:
 * - Communication between content scripts and popup
 * - API calls to summarization service
 * - Context menu creation
 * - Keyboard shortcut handling
 * - Notifications
 */

import { callSummarizer, callProxySummarizer } from './utils/api.js';

// Extension installation/update handler
chrome.runtime.onInstalled.addListener((details) => {
  console.log('SummarizeAnyPage installed/updated:', details.reason);

  // Create context menu entry
  chrome.contextMenus.create({
    id: 'summarize-page',
    title: 'Summarize this page',
    contexts: ['page', 'selection']
  });

  // Set default settings if first install
  if (details.reason === 'install') {
    chrome.storage.local.set({
      apiEndpoint: 'https://api.openai.com/v1/chat/completions',
      apiKey: '', // User must set this
      summaryLength: 'standard',
      showNotifications: true,
      useProxy: false,
      proxyEndpoint: 'http://localhost:3000/api/summarize',
      autoSummarize: false // Require user confirmation before sending data
    });
  }
});

// Context menu click handler
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'summarize-page') {
    summarizeCurrentPage(tab.id);
  }
});

// Keyboard shortcut handler
chrome.commands.onCommand.addListener((command) => {
  if (command === 'summarize-page') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        summarizeCurrentPage(tabs[0].id);
      }
    });
  }
});

// Message handler from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request.action);

  switch (request.action) {
    case 'extractText':
      // Request handled by content script directly
      // This is here for future routing if needed
      break;

    case 'summarize':
      handleSummarization(request.data, request.options)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({
          success: false,
          error: error.message
        }));
      return true; // Will respond asynchronously

    case 'getSettings':
      chrome.storage.local.get(null, (settings) => {
        sendResponse(settings);
      });
      return true;

    case 'saveSettings':
      chrome.storage.local.set(request.settings, () => {
        sendResponse({ success: true });
      });
      return true;

    default:
      console.warn('Unknown action:', request.action);
  }
});

/**
 * Triggers summarization of the current page
 * @param {number} tabId - Tab ID to summarize
 */
async function summarizeCurrentPage(tabId) {
  try {
    // Inject content script if needed (in case it wasn't loaded)
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['src/content.js']
    });

    // Request text extraction from the content script
    const response = await chrome.tabs.sendMessage(tabId, {
      action: 'extractText'
    });

    if (response && response.text) {
      // Get settings
      const settings = await chrome.storage.local.get([
        'apiEndpoint', 'apiKey', 'summaryLength', 'showNotifications',
        'useProxy', 'proxyEndpoint', 'autoSummarize'
      ]);

      // Check if auto-summarize is enabled
      if (!settings.autoSummarize) {
        // Show notification asking for confirmation
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'src/icons/icon48.png',
          title: 'Summarize Page?',
          message: 'Click the extension icon to confirm and summarize this page.',
          priority: 1
        });
        return;
      }

      // Perform summarization
      const result = await handleSummarization(response, {
        length: settings.summaryLength
      });

      // Show notification
      if (settings.showNotifications) {
        if (result.success) {
          chrome.notifications.create({
            type: 'basic',
            iconUrl: 'src/icons/icon48.png',
            title: 'Summary Ready!',
            message: 'Click the extension icon to view the summary.',
            priority: 2
          });
        } else {
          chrome.notifications.create({
            type: 'basic',
            iconUrl: 'src/icons/icon48.png',
            title: 'Summarization Failed',
            message: result.error || 'An error occurred. Check the popup for details.',
            priority: 2
          });
        }
      }

      // Store the summary for the popup to retrieve
      await chrome.storage.local.set({
        [`summary_${tabId}`]: result,
        lastSummaryTabId: tabId
      });

    } else {
      throw new Error('Failed to extract text from page');
    }

  } catch (error) {
    console.error('Error in summarizeCurrentPage:', error);
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'src/icons/icon48.png',
      title: 'Error',
      message: error.message,
      priority: 2
    });
  }
}

/**
 * Handles the summarization process
 * @param {Object} pageData - Extracted page data (title, url, text)
 * @param {Object} options - Summarization options
 * @returns {Promise<Object>} Summarization result
 */
async function handleSummarization(pageData, options = {}) {
  try {
    // Validate input
    if (!pageData || !pageData.text) {
      throw new Error('No text content to summarize');
    }

    if (pageData.text.length < 50) {
      throw new Error('Page content too short to summarize (minimum 50 characters)');
    }

    // Get settings
    const settings = await chrome.storage.local.get([
      'apiEndpoint', 'apiKey', 'useProxy', 'proxyEndpoint'
    ]);

    // Check if using proxy or direct API
    let result;

    if (settings.useProxy && settings.proxyEndpoint) {
      // Use backend proxy (recommended for production)
      console.log('Using proxy endpoint:', settings.proxyEndpoint);
      result = await callProxySummarizer(
        settings.proxyEndpoint,
        pageData,
        options
      );
    } else {
      // Direct API call (development only)
      if (!settings.apiKey) {
        throw new Error('API key not configured. Please set it in the options page.');
      }

      if (!settings.apiEndpoint) {
        throw new Error('API endpoint not configured. Please set it in the options page.');
      }

      console.log('Using direct API endpoint:', settings.apiEndpoint);
      result = await callSummarizer(
        settings.apiEndpoint,
        settings.apiKey,
        pageData,
        options
      );
    }

    // Add metadata to the result
    if (result.success) {
      result.summary.sourceUrl = pageData.url;
      result.summary.sourceTitle = pageData.title;
      result.summary.wordCount = pageData.wordCount;
      result.summary.timestamp = new Date().toISOString();
    }

    return result;

  } catch (error) {
    console.error('Summarization error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Summarizes text directly (called from popup)
 * @param {string} text - Text to summarize
 * @param {Object} options - Options
 * @returns {Promise<Object>} Summary result
 */
export async function summarizeText(text, options = {}) {
  const pageData = {
    title: options.title || 'Custom Text',
    url: options.url || '',
    text: text,
    wordCount: text.split(/\s+/).length
  };

  return handleSummarization(pageData, options);
}

console.log('SummarizeAnyPage background service worker loaded');
