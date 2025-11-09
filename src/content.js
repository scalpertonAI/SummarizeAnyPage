/**
 * content.js
 *
 * Content script that runs on all web pages.
 * Responsible for extracting page text and communicating with the background script.
 *
 * Note: This script has access to the page DOM but runs in an isolated context.
 * It cannot directly access page JavaScript variables but can read/modify the DOM.
 */

// Import the extractor utility
// Note: In Manifest V3 content scripts, we need to use dynamic import or inline the code
// For simplicity, we'll inline the extraction logic here

/**
 * Removes common boilerplate selectors from the DOM clone
 * @param {Element} clone - Cloned document element
 */
function removeBoilerplate(clone) {
  const boilerplateSelectors = [
    'script', 'style', 'noscript', 'iframe',
    'nav', 'header', 'footer', 'aside',
    '[role="navigation"]', '[role="banner"]', '[role="complementary"]',
    '.advertisement', '.ad', '.ads', '.sidebar', '.comments',
    '.social-share', '.cookie-banner', '.newsletter-signup',
    '#cookie-notice', '#newsletter', '#comments'
  ];

  boilerplateSelectors.forEach(selector => {
    try {
      clone.querySelectorAll(selector).forEach(el => el.remove());
    } catch (e) {
      // Ignore errors for invalid selectors
    }
  });
}

/**
 * Attempts to find the main content area
 * @param {Document} doc - Document object
 * @returns {Element|null} Main content element
 */
function findMainContent(doc) {
  const semanticSelectors = [
    'article',
    '[role="main"]',
    'main',
    '.main-content',
    '#main-content',
    '.article-content',
    '.post-content',
    '.entry-content',
    '.content'
  ];

  for (const selector of semanticSelectors) {
    const element = doc.querySelector(selector);
    if (element && element.textContent.trim().length > 200) {
      return element;
    }
  }

  return null;
}

/**
 * Extracts text from paragraphs and headings
 * @param {Element} container - Container element
 * @returns {string} Extracted text
 */
function extractTextFromElements(container) {
  const textSelectors = [
    'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'li', 'blockquote', 'pre', 'code', 'td', 'th'
  ];

  const textParts = [];

  textSelectors.forEach(selector => {
    container.querySelectorAll(selector).forEach(el => {
      const text = el.textContent.trim();
      if (text.length > 10) {
        const style = window.getComputedStyle(el);
        if (style.display !== 'none' && style.visibility !== 'hidden') {
          textParts.push(text);
        }
      }
    });
  });

  return textParts.join('\n\n');
}

/**
 * Anonymizes personal data from text
 * @param {string} text - Input text
 * @returns {string} Anonymized text
 */
function anonymizePersonalData(text) {
  text = text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL_REDACTED]');
  text = text.replace(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, '[PHONE_REDACTED]');
  text = text.replace(/\b\(\d{3}\)\s*\d{3}[-.]?\d{4}\b/g, '[PHONE_REDACTED]');
  text = text.replace(/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, '[CARD_REDACTED]');
  return text;
}

/**
 * Main extraction function
 * @param {Object} options - Extraction options
 * @returns {Object} Extracted page data
 */
function extractPageText(options = {}) {
  const {
    anonymize = true,
    maxLength = 10000
  } = options;

  try {
    const title = document.title || 'Untitled Page';
    const url = window.location.href;

    const bodyClone = document.body.cloneNode(true);
    removeBoilerplate(bodyClone);

    let mainContent = findMainContent(bodyClone);
    if (!mainContent) {
      mainContent = bodyClone;
    }

    let text = extractTextFromElements(mainContent);

    if (!text || text.length < 100) {
      text = mainContent.textContent || '';
    }

    text = text
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n\s*\n/g, '\n\n')
      .trim();

    if (anonymize) {
      text = anonymizePersonalData(text);
    }

    if (text.length > maxLength) {
      text = text.substring(0, maxLength) + '... [Content truncated]';
    }

    const wordCount = text.split(/\s+/).filter(word => word.length > 0).length;

    return {
      title,
      url,
      text,
      wordCount,
      timestamp: new Date().toISOString()
    };

  } catch (error) {
    console.error('Error extracting page text:', error);
    return {
      title: document.title || 'Error',
      url: window.location.href,
      text: '',
      wordCount: 0,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * Extracts selected text from the page
 * @returns {string|null} Selected text or null
 */
function extractSelectedText() {
  const selection = window.getSelection();
  const text = selection?.toString().trim();
  return text && text.length > 0 ? text : null;
}

// Message listener from background script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Content script received message:', request.action);

  switch (request.action) {
    case 'extractText': {
      const options = request.options || {};
      const selectedText = extractSelectedText();

      // If user has text selected, extract only that
      if (selectedText && selectedText.length > 50) {
        sendResponse({
          title: document.title,
          url: window.location.href,
          text: selectedText,
          wordCount: selectedText.split(/\s+/).length,
          timestamp: new Date().toISOString(),
          isSelection: true
        });
      } else {
        // Extract full page content
        const pageData = extractPageText(options);
        sendResponse(pageData);
      }
      break;
    }

    case 'ping':
      sendResponse({ status: 'ready' });
      break;

    default:
      console.warn('Unknown action:', request.action);
      sendResponse({ error: 'Unknown action' });
  }

  return true; // Keep the message channel open for async responses
});

// Send a message to indicate content script is ready
// This helps the background script know when it can communicate
console.log('SummarizeAnyPage content script loaded on:', window.location.href);

// Optional: Add a visual indicator when text is being extracted
let extractionIndicator = null;

function showExtractionIndicator() {
  if (extractionIndicator) return;

  extractionIndicator = document.createElement('div');
  extractionIndicator.id = 'summarize-extraction-indicator';
  extractionIndicator.innerHTML = `
    <style>
      #summarize-extraction-indicator {
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 999999;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: slideIn 0.3s ease-out;
      }

      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }

      #summarize-extraction-indicator::before {
        content: '';
        width: 16px;
        height: 16px;
        border: 2px solid white;
        border-top-color: transparent;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    </style>
    Extracting page content...
  `;

  document.body.appendChild(extractionIndicator);

  setTimeout(() => {
    if (extractionIndicator && extractionIndicator.parentNode) {
      extractionIndicator.style.animation = 'slideIn 0.3s ease-out reverse';
      setTimeout(() => {
        extractionIndicator?.remove();
        extractionIndicator = null;
      }, 300);
    }
  }, 2000);
}
