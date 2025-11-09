# Testing Guide for SummarizeAnyPage

Quick reference for testing the extension locally.

## Prerequisites

1. Chrome/Chromium browser installed
2. API key from OpenAI (or backend proxy running)
3. Icons created (see ICONS_SETUP.md)

## Step-by-Step Testing

### 1. Create Placeholder Icons (Quick)

```bash
# If you have ImageMagick:
mkdir -p src/icons
convert -size 16x16 xc:#667eea src/icons/icon16.png
convert -size 48x48 xc:#667eea src/icons/icon48.png
convert -size 128x128 xc:#667eea src/icons/icon128.png

# OR use Python:
python3 -c "
from PIL import Image
import os
os.makedirs('src/icons', exist_ok=True)
for size in [16, 48, 128]:
    Image.new('RGB', (size, size), '#667eea').save(f'src/icons/icon{size}.png')
"

# OR download from: https://www.favicon-generator.org/
```

### 2. Load Extension in Chrome

1. Open Chrome and navigate to: `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right)
3. Click "Load unpacked"
4. Select the `SummarizeAnyPage` folder
5. Extension should appear in the list

### 3. Configure Settings

**Option A: Direct API (Testing Only)**

1. Click the extension icon (pin it first if needed)
2. Click the gear/settings icon
3. Uncheck "Use Backend Proxy"
4. Enter:
   - API Endpoint: `https://api.openai.com/v1/chat/completions`
   - API Key: `sk-your-api-key-here`
5. Click "Test Configuration"
6. Should see "API connection successful!"
7. Click "Save Settings"

**Option B: Backend Proxy (Recommended)**

1. Set up proxy server first (see README.md - Backend Proxy Setup)
2. Start server: `cd proxy-server && npm start`
3. In extension settings:
   - Check "Use Backend Proxy"
   - Proxy Endpoint: `http://localhost:3000/api/summarize`
4. Click "Test Configuration"
5. Should see "Proxy endpoint is working correctly!"
6. Click "Save Settings"

### 4. Test Basic Functionality

#### Test 1: Popup Summarization

1. Navigate to any article (try: https://en.wikipedia.org/wiki/Artificial_intelligence)
2. Click the extension icon
3. Click "Summarize Page" button
4. Wait 5-10 seconds
5. Summary should appear with:
   - Title
   - Main Summary
   - Key Points (bullets)
   - Quick Insights (optional)

**Expected Result**: ✅ Structured summary appears

#### Test 2: Context Menu

1. Navigate to any webpage
2. Right-click anywhere on the page
3. Select "Summarize this page" from context menu
4. Wait for notification (if enabled)
5. Click extension icon to view summary

**Expected Result**: ✅ Summary generated in background

#### Test 3: Keyboard Shortcut

1. Navigate to any webpage
2. Press `Ctrl+Shift+S` (Windows/Linux) or `Cmd+Shift+S` (Mac)
3. If auto-summarize disabled: notification appears
4. If auto-summarize enabled: summary generates
5. Click extension icon to view

**Expected Result**: ✅ Shortcut triggers summarization

#### Test 4: Custom Instructions

1. Open extension popup
2. In "Custom Instructions" field, enter: `Focus on technical details`
3. Click "Summarize Page"
4. Summary should reflect the custom focus

**Expected Result**: ✅ Summary adapts to instructions

#### Test 5: Copy to Clipboard

1. Generate a summary
2. Click "Copy to Clipboard" button
3. Paste somewhere (Notepad, email, etc.)
4. Should be formatted Markdown

**Expected Result**: ✅ Summary copied in Markdown format

#### Test 6: Open in New Tab

1. Generate a summary
2. Click "Open in New Tab" button
3. New tab opens with formatted summary

**Expected Result**: ✅ Summary opens in formatted HTML page

### 5. Test Edge Cases

#### Edge Case 1: Page with No Content

1. Navigate to: `chrome://extensions/`
2. Try to summarize
3. Should show error: "Could not extract text from this page"

**Expected Result**: ✅ Graceful error handling

#### Edge Case 2: Very Short Page

1. Create a test HTML file:
   ```html
   <html><body><p>Short text.</p></body></html>
   ```
2. Open in Chrome
3. Try to summarize
4. Should show error about minimum length

**Expected Result**: ✅ Validates content length

#### Edge Case 3: Selected Text

1. Navigate to any page
2. Select/highlight some text (at least 50+ chars)
3. Click extension icon
4. Click "Summarize Page"
5. Should summarize only selected text

**Expected Result**: ✅ Summarizes selection if present

#### Edge Case 4: Invalid API Key

1. Go to settings
2. Enter invalid API key
3. Save and try to summarize
4. Should show error: "Invalid API key"

**Expected Result**: ✅ Clear error message

### 6. Test Settings Page

1. Right-click extension icon → "Options"
2. Verify all settings load correctly
3. Change settings:
   - Toggle proxy mode
   - Change summary length
   - Toggle notifications
   - Toggle auto-summarize
4. Click "Save Settings"
5. Generate a new summary
6. Verify settings applied

**Expected Result**: ✅ Settings persist and apply

### 7. Performance Testing

#### Test Large Page

1. Navigate to long article (e.g., Wikipedia: https://en.wikipedia.org/wiki/World_War_II)
2. Summarize
3. Should complete within 15 seconds
4. Content should be truncated to 10,000 chars

**Expected Result**: ✅ Handles large pages efficiently

#### Test Multiple Summaries

1. Summarize 3-5 different pages in succession
2. Each should work independently
3. Check for memory leaks (Chrome Task Manager)

**Expected Result**: ✅ No performance degradation

### 8. Security Testing

#### Test Data Redaction

1. Create test page with:
   - Email: `test@example.com`
   - Phone: `123-456-7890`
   - Card: `4111-1111-1111-1111`
2. Summarize the page
3. Check network tab or proxy logs
4. Personal data should be redacted

**Expected Result**: ✅ Personal data anonymized

### 9. Compatibility Testing

Test on various websites:
- [ ] News sites (CNN, BBC, NYTimes)
- [ ] Blogs (Medium, Dev.to)
- [ ] Documentation (MDN, GitHub docs)
- [ ] Wikipedia articles
- [ ] E-commerce (Amazon, eBay) - product pages
- [ ] Social media (limited - most block scraping)
- [ ] Technical blogs (HackerNoon, CSS-Tricks)

### 10. Error Recovery

#### Test Network Failures

1. Disable internet
2. Try to summarize
3. Should show network error
4. Re-enable internet
5. Retry - should work

**Expected Result**: ✅ Graceful error handling and recovery

## Common Test URLs

Good pages for testing:

1. **Short technical article**: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
2. **Long comprehensive**: https://en.wikipedia.org/wiki/Machine_learning
3. **News article**: https://www.bbc.com/news
4. **Blog post**: https://dev.to/
5. **Documentation**: https://docs.github.com/

## Debugging

### Enable Detailed Logging

1. Open Chrome DevTools (F12)
2. Go to Console
3. Filter for "SummarizeAnyPage"
4. Look for error messages or warnings

### Check Extension Background

1. Go to `chrome://extensions/`
2. Find SummarizeAnyPage
3. Click "service worker" link
4. Opens DevTools for background script
5. Check Console for errors

### Inspect Storage

1. Open DevTools
2. Go to Application tab
3. Storage → Extensions → SummarizeAnyPage
4. View stored settings and cached summaries

## Automated Testing (Future)

```bash
# Placeholder for future automated tests
npm test
```

## Reporting Issues

When reporting bugs, include:

1. Chrome version: `chrome://version/`
2. Extension version: Check manifest.json
3. Error message (exact text)
4. Steps to reproduce
5. Console logs (if available)
6. Screenshot (if UI issue)

## Success Checklist

- [ ] Extension loads without errors
- [ ] Icons display correctly
- [ ] Settings page loads and saves
- [ ] Popup UI appears and functions
- [ ] Page text extraction works
- [ ] API/Proxy connection succeeds
- [ ] Summary generation works
- [ ] Structured output displays correctly
- [ ] Copy to clipboard works
- [ ] Open in new tab works
- [ ] Context menu appears and functions
- [ ] Keyboard shortcut works
- [ ] Notifications appear (if enabled)
- [ ] Error handling works gracefully
- [ ] Personal data is redacted
- [ ] Settings persist across sessions

## Next Steps After Testing

1. Fix any bugs found
2. Create custom professional icons
3. Test on more websites
4. Optimize performance
5. Add analytics (optional)
6. Prepare for Chrome Web Store submission
7. Create demo video/screenshots
8. Write detailed store listing

---

**Happy Testing! 🎉**

If you encounter issues, check the main README.md or open an issue on GitHub.
