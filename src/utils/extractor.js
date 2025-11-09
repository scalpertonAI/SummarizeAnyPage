/**
 * extractor.js
 *
 * Robust text extraction from web pages.
 * Implements DOM heuristics to extract main content while filtering out
 * navigation, footers, ads, and boilerplate content.
 *
 * Security: Sanitizes extracted text and can anonymize personal data.
 */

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
      console.warn(`Failed to remove selector ${selector}:`, e);
    }
  });
}

/**
 * Attempts to find the main content area using various heuristics
 * @param {Document} doc - Document object
 * @returns {Element|null} Main content element
 */
function findMainContent(doc) {
  // Try semantic HTML5 elements first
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
      // Only include elements with substantial text
      if (text.length > 10) {
        // Filter out hidden elements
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
 * Anonymizes personal data from text (basic implementation)
 * @param {string} text - Input text
 * @returns {string} Anonymized text
 */
function anonymizePersonalData(text) {
  // Remove email addresses
  text = text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL_REDACTED]');

  // Remove phone numbers (basic patterns)
  text = text.replace(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, '[PHONE_REDACTED]');
  text = text.replace(/\b\(\d{3}\)\s*\d{3}[-.]?\d{4}\b/g, '[PHONE_REDACTED]');

  // Remove credit card numbers (basic pattern)
  text = text.replace(/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, '[CARD_REDACTED]');

  return text;
}

/**
 * Main extraction function
 * Extracts meaningful text from the current page
 *
 * @param {Object} options - Extraction options
 * @param {boolean} options.anonymize - Whether to anonymize personal data (default: true)
 * @param {number} options.maxLength - Maximum text length in characters (default: 10000)
 * @returns {Object} Extracted page data
 */
export function extractPageText(options = {}) {
  const {
    anonymize = true,
    maxLength = 10000
  } = options;

  try {
    // Get page metadata
    const title = document.title || 'Untitled Page';
    const url = window.location.href;

    // Clone the body to avoid modifying the actual page
    const bodyClone = document.body.cloneNode(true);

    // Remove boilerplate elements
    removeBoilerplate(bodyClone);

    // Try to find main content area
    let mainContent = findMainContent(bodyClone);

    // Fallback to body if no main content found
    if (!mainContent) {
      mainContent = bodyClone;
    }

    // Extract text
    let text = extractTextFromElements(mainContent);

    // Fallback to simple textContent if structured extraction failed
    if (!text || text.length < 100) {
      text = mainContent.textContent || '';
    }

    // Clean up whitespace
    text = text
      .replace(/\s+/g, ' ')  // Normalize whitespace
      .replace(/\n\s*\n\s*\n/g, '\n\n')  // Remove excessive newlines
      .trim();

    // Anonymize personal data if requested
    if (anonymize) {
      text = anonymizePersonalData(text);
    }

    // Truncate if too long
    if (text.length > maxLength) {
      text = text.substring(0, maxLength) + '... [Content truncated]';
    }

    // Count words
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
export function extractSelectedText() {
  const selection = window.getSelection();
  const text = selection?.toString().trim();
  return text && text.length > 0 ? text : null;
}
