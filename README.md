# SummarizeAnyPage - Chrome Extension

A powerful Chrome extension that instantly summarizes any webpage using AI-powered language models. Get structured summaries with key points, insights, and actionable takeaways in seconds.

## Features

- **Instant Summarization**: Summarize any webpage with one click or keyboard shortcut
- **Structured Output**: Get organized summaries with:
  - Title
  - Main Summary (3-6 sentences)
  - Key Points (3-6 bullets)
  - Quick Insights (3-4 action items)
  - Sources (if mentioned)
- **Multiple Trigger Methods**:
  - Extension popup button
  - Context menu (right-click)
  - Keyboard shortcut (Ctrl+Shift+S / Cmd+Shift+S)
- **Smart Text Extraction**: Intelligently extracts main content while filtering out navigation, ads, and boilerplate
- **Privacy-Focused**: Automatically redacts personal data (emails, phone numbers, credit cards) before sending to API
- **Flexible API Support**: Works with OpenAI, Azure OpenAI, and any OpenAI-compatible API
- **Backend Proxy Support**: Keep API keys secure on your server (recommended for production)
- **Customizable**: Configure summary length, API endpoint, and behavior preferences

## Security & Privacy

### ⚠️ Important Security Notices

1. **API Keys in Extensions Are NOT Secure**:
   - Storing API keys in browser extensions is inherently insecure
   - Keys can be extracted by inspecting the extension
   - **Development/Testing Only**: Use direct API mode only for personal testing

2. **Production Recommendation**:
   - **Always use a backend proxy** to keep API keys secure
   - Store API keys on your server, not in the browser
   - See [Backend Proxy Setup](#backend-proxy-setup) below

3. **Privacy Protection**:
   - Personal data is automatically anonymized before sending to API
   - Emails → `[EMAIL_REDACTED]`
   - Phone numbers → `[PHONE_REDACTED]`
   - Credit card numbers → `[CARD_REDACTED]`
   - Auto-summarize requires user confirmation before sending data

4. **Permissions Explained**:
   - `activeTab`: Access current tab content for extraction
   - `scripting`: Inject content script to extract page text
   - `storage`: Save settings and cached summaries
   - `contextMenus`: Add right-click menu option
   - `notifications`: Show summary ready/error notifications
   - `<all_urls>`: Extract content from any website (required for text extraction)

## Installation & Setup

### Method 1: Load Unpacked (Development)

1. **Download/Clone the Repository**
   ```bash
   git clone https://github.com/yourusername/summarize-any-page.git
   cd summarize-any-page
   ```

2. **Create Icon Placeholder Files** (see [Icon Setup](#icon-setup) below)

3. **Open Chrome Extensions Page**
   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)

4. **Load the Extension**
   - Click "Load unpacked"
   - Select the `SummarizeAnyPage` folder
   - Extension should now appear in your extensions list

5. **Configure API Settings**
   - Click the extension icon
   - Click the settings (gear) icon or "Settings" link
   - Choose your configuration mode:

   **Option A: Direct API (Development Only)**
   - Uncheck "Use Backend Proxy"
   - Enter API Endpoint: `https://api.openai.com/v1/chat/completions`
   - Enter your OpenAI API Key: `sk-...`
   - ⚠️ WARNING: This is NOT secure for production use

   **Option B: Backend Proxy (Recommended)**
   - Check "Use Backend Proxy"
   - Enter your proxy endpoint: `http://localhost:3000/api/summarize`
   - See [Backend Proxy Setup](#backend-proxy-setup) below

6. **Test the Configuration**
   - Click "Test Configuration" button
   - Should see "API connection successful!" or "Proxy endpoint is working correctly!"

7. **Save Settings**
   - Click "Save Settings"

### Method 2: Chrome Web Store (Coming Soon)

*Extension will be published to Chrome Web Store after initial testing phase.*

## Icon Setup

The extension requires three icon sizes. You can create placeholder icons or design custom ones:

### Quick Placeholder Icons (for testing)

Create simple colored PNG files at these sizes:
- `src/icons/icon16.png` (16x16 pixels)
- `src/icons/icon48.png` (48x48 pixels)
- `src/icons/icon128.png` (128x128 pixels)

**Using ImageMagick (if installed):**
```bash
mkdir -p src/icons
convert -size 16x16 xc:#667eea src/icons/icon16.png
convert -size 48x48 xc:#667eea src/icons/icon48.png
convert -size 128x128 xc:#667eea src/icons/icon128.png
```

**Using Online Tool:**
1. Visit https://www.favicon-generator.org/
2. Upload any square image
3. Download the generated icons
4. Rename and place in `src/icons/`

**Design Your Own:**
- Use design tools like Figma, Canva, or Photoshop
- Recommended: Icon representing a document with sparkles or summary symbol
- Colors: Use gradient from #667eea to #764ba2 (matches extension theme)

## Backend Proxy Setup

**For production use, you MUST use a backend proxy to keep API keys secure.**

### Node.js/Express Proxy Server

1. **Create Proxy Server Directory**
   ```bash
   mkdir proxy-server
   cd proxy-server
   ```

2. **Create `server.js`**
   ```javascript
   const express = require('express');
   const cors = require('cors');
   require('dotenv').config();

   const app = express();
   const PORT = process.env.PORT || 3000;

   // Middleware
   app.use(cors());
   app.use(express.json({ limit: '10mb' }));

   // Rate limiting (optional but recommended)
   const rateLimit = require('express-rate-limit');
   const limiter = rateLimit({
     windowMs: 15 * 60 * 1000, // 15 minutes
     max: 100, // Limit each IP to 100 requests per windowMs
     message: 'Too many requests, please try again later.'
   });
   app.use('/api/', limiter);

   // API Configuration
   const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
   const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

   if (!OPENAI_API_KEY) {
     console.error('ERROR: OPENAI_API_KEY environment variable is not set!');
     process.exit(1);
   }

   // System prompt for summarization
   const SYSTEM_PROMPT = `You are a concise and factual summarizer. Produce a short, factual summary of the following webpage content with clear structure and minimal hallucination. Always include sources if provided.

   Your response MUST be valid JSON with the following structure:
   {
     "title": "A concise title for the content (max 10 words)",
     "main_summary": "A factual summary in 3-6 sentences (max 120 words)",
     "key_points": ["Point 1", "Point 2", ...],
     "quick_insights": ["Action 1", "Action 2", ...],
     "sources": ["Source 1", "Source 2", ...]
   }`;

   // Summarization endpoint
   app.post('/api/summarize', async (req, res) => {
     try {
       const { text, title, url, options } = req.body;

       // Validate input
       if (!text) {
         return res.status(400).json({ success: false, error: 'Text is required' });
       }

       const { length = 'standard', focusQuery = '' } = options || {};

       // Build user prompt
       let userPrompt = `Webpage Title: ${title || 'Untitled'}
   URL: ${url || 'Unknown'}
   Word Count: ${text.split(/\s+/).length}

   ${focusQuery ? `Special Instructions: ${focusQuery}\n\n` : ''}Text Content:
   ${text}

   Instructions: Produce a ${length} summary in the JSON format specified in the system prompt.`;

       // Determine max tokens based on length
       const maxTokensMap = { concise: 300, standard: 500, detailed: 800 };
       const maxTokens = maxTokensMap[length] || 500;

       // Call OpenAI API
       const response = await fetch(OPENAI_ENDPOINT, {
         method: 'POST',
         headers: {
           'Content-Type': 'application/json',
           'Authorization': `Bearer ${OPENAI_API_KEY}`
         },
         body: JSON.stringify({
           model: 'gpt-3.5-turbo',
           messages: [
             { role: 'system', content: SYSTEM_PROMPT },
             { role: 'user', content: userPrompt }
           ],
           temperature: 0.3,
           max_tokens: maxTokens,
           response_format: { type: 'json_object' }
         })
       });

       if (!response.ok) {
         const errorText = await response.text();
         console.error('OpenAI API error:', errorText);
         return res.status(response.status).json({
           success: false,
           error: 'API request failed'
         });
       }

       const data = await response.json();
       const content = data.choices?.[0]?.message?.content;

       if (!content) {
         return res.status(500).json({
           success: false,
           error: 'No content in API response'
         });
       }

       // Parse JSON response
       const summary = JSON.parse(content);

       res.json({
         success: true,
         summary: {
           title: summary.title,
           main_summary: summary.main_summary,
           key_points: summary.key_points || [],
           quick_insights: summary.quick_insights || [],
           sources: summary.sources || []
         },
         usage: data.usage || {}
       });

     } catch (error) {
       console.error('Summarization error:', error);
       res.status(500).json({
         success: false,
         error: error.message
       });
     }
   });

   // Health check endpoint
   app.get('/health', (req, res) => {
     res.json({ status: 'ok', timestamp: new Date().toISOString() });
   });

   app.listen(PORT, () => {
     console.log(`✅ Proxy server running on http://localhost:${PORT}`);
     console.log(`✅ Summarization endpoint: http://localhost:${PORT}/api/summarize`);
   });
   ```

3. **Create `.env` File**
   ```bash
   OPENAI_API_KEY=sk-your-actual-api-key-here
   PORT=3000
   ```

4. **Create `package.json`**
   ```json
   {
     "name": "summarize-proxy-server",
     "version": "1.0.0",
     "description": "Backend proxy for SummarizeAnyPage extension",
     "main": "server.js",
     "scripts": {
       "start": "node server.js",
       "dev": "nodemon server.js"
     },
     "dependencies": {
       "express": "^4.18.2",
       "cors": "^2.8.5",
       "dotenv": "^16.0.3",
       "express-rate-limit": "^6.7.0"
     },
     "devDependencies": {
       "nodemon": "^2.0.22"
     }
   }
   ```

5. **Install Dependencies**
   ```bash
   npm install
   ```

6. **Run the Server**
   ```bash
   npm start
   ```

   Server should start on `http://localhost:3000`

7. **Configure Extension**
   - Open extension options
   - Enable "Use Backend Proxy"
   - Set proxy endpoint to: `http://localhost:3000/api/summarize`
   - Save and test

### Deploying to Production

**Deploy your proxy server to:**
- **Heroku**: Easy deployment with buildpacks
- **Vercel/Netlify**: Serverless functions
- **AWS Lambda**: Serverless with API Gateway
- **DigitalOcean/Linode**: VPS with Node.js
- **Google Cloud Run**: Containerized deployment

**Important for Production:**
1. Use HTTPS endpoints only
2. Implement authentication (API keys, JWT tokens)
3. Add rate limiting per user
4. Monitor usage and costs
5. Add logging and error tracking
6. Set up CORS properly for your extension ID

## Usage Guide

### Method 1: Popup

1. Navigate to any webpage
2. Click the SummarizeAnyPage extension icon
3. (Optional) Add custom instructions in the text field
4. Click "Summarize Page" button
5. Wait for the summary to appear (2-10 seconds)
6. Use action buttons:
   - **Copy to Clipboard**: Copy formatted summary as Markdown
   - **Open in New Tab**: View summary in a formatted page

### Method 2: Context Menu

1. Right-click anywhere on a webpage
2. Select "Summarize this page"
3. Summary will be generated in background
4. Click extension icon to view the summary

### Method 3: Keyboard Shortcut

1. Navigate to any webpage
2. Press `Ctrl+Shift+S` (Windows/Linux) or `Cmd+Shift+S` (Mac)
3. If auto-summarize is enabled, summary starts immediately
4. Otherwise, you'll get a notification to confirm via popup

### Custom Instructions

Use the "Custom Instructions" field to focus the summary:

Examples:
- "Focus on key statistics and data"
- "Summarize for a beginner audience"
- "Extract action items and next steps"
- "Highlight technical implementation details"
- "Summarize from a business perspective"

## Troubleshooting

### Common Issues

**1. "Could not extract text from this page"**
- Some websites block content scripts (e.g., Chrome Web Store, internal pages)
- Try refreshing the page
- Check if the page has loaded completely

**2. "API key not configured"**
- Go to extension options (settings)
- Enter your API key or configure proxy endpoint
- Save settings and try again

**3. "API request failed: 401"**
- Invalid API key
- Check your API key is correct in settings
- Verify API key has sufficient quota/credits

**4. "API request failed: 429"**
- Rate limit exceeded
- Wait a few minutes before trying again
- Check your API usage limits

**5. "Network error"**
- Check internet connection
- If using proxy: ensure server is running
- Check firewall/network settings

**6. Summary is inaccurate or incomplete**
- Try a different summary length (concise/standard/detailed)
- Use custom instructions to guide the summary
- Some pages may have limited extractable content

**7. Extension icon doesn't appear**
- Pin the extension to toolbar: Click puzzle icon → Click pin next to SummarizeAnyPage
- Reload the extension from chrome://extensions/

### Debug Mode

1. Open Chrome DevTools (F12)
2. Go to Console tab
3. Look for messages prefixed with "SummarizeAnyPage"
4. Check for errors or warnings

## API Provider Configuration

### OpenAI (Default)

```
Endpoint: https://api.openai.com/v1/chat/completions
API Key: sk-...
Model: gpt-3.5-turbo (configurable in api.js)
```

### Azure OpenAI

```
Endpoint: https://YOUR-RESOURCE.openai.azure.com/openai/deployments/YOUR-DEPLOYMENT/chat/completions?api-version=2023-05-15
API Key: Your Azure API key
```

Note: Modify `src/utils/api.js` header from `Authorization: Bearer` to `api-key: YOUR_KEY`

### Other OpenAI-Compatible APIs

**LocalAI, Ollama, etc.**
- Set endpoint to your local/remote API URL
- Ensure it follows OpenAI's chat completions format
- May need to modify `src/utils/api.js` for custom auth

## Advanced Customization

### Modify Summary Structure

Edit the `SYSTEM_PROMPT` in `src/utils/api.js` to change:
- Summary format
- Number of key points
- Types of insights
- Output structure

### Change Default Model

In `src/utils/api.js`, line ~50:
```javascript
model: 'gpt-3.5-turbo', // Change to 'gpt-4', 'gpt-4-turbo', etc.
```

### Adjust Summary Length

Modify `maxTokensMap` in `src/utils/api.js`:
```javascript
const maxTokensMap = {
  concise: 300,   // Increase for longer summaries
  standard: 500,
  detailed: 800
};
```

### Custom Text Extraction Rules

Edit `src/utils/extractor.js`:
- Add more selectors to `boilerplateSelectors` to filter more elements
- Modify `semanticSelectors` to target different content areas
- Adjust `maxLength` for longer/shorter text extraction

## Development

### Project Structure

```
SummarizeAnyPage/
├── manifest.json                 # Extension manifest (Manifest V3)
├── package.json                  # NPM dependencies and scripts
├── README.md                     # This file
├── src/
│   ├── background.js            # Service worker (handles API calls, context menu)
│   ├── content.js               # Content script (extracts page text)
│   ├── popup/
│   │   ├── popup.html           # Popup UI structure
│   │   ├── popup.css            # Popup styles
│   │   └── popup.js             # Popup logic
│   ├── options/
│   │   ├── options.html         # Settings page structure
│   │   ├── options.css          # Settings page styles
│   │   └── options.js           # Settings page logic
│   ├── utils/
│   │   ├── api.js               # API wrapper for LLM calls
│   │   └── extractor.js         # Text extraction utilities
│   └── icons/
│       ├── icon16.png           # 16x16 icon
│       ├── icon48.png           # 48x48 icon
│       └── icon128.png          # 128x128 icon
└── proxy-server/                # Optional backend proxy
    ├── server.js                # Express server
    ├── package.json             # Server dependencies
    └── .env                     # Environment variables (API keys)
```

### Building for Production

1. **Install Dependencies** (optional)
   ```bash
   npm install
   ```

2. **Validate Manifest**
   ```bash
   npm run validate
   ```

3. **Create Distribution ZIP**
   ```bash
   npm run zip
   ```

4. **Upload to Chrome Web Store**
   - Go to [Chrome Developer Dashboard](https://chrome.google.com/webstore/developer/dashboard)
   - Create new item
   - Upload `summarize-any-page.zip`
   - Fill in store listing details
   - Submit for review

## Next Steps & Future Features

### Planned Features

1. **Notion Integration**
   - Save summaries directly to Notion database
   - OAuth authentication
   - Custom Notion templates

2. **Summary History**
   - Local storage of past summaries
   - Search and filter history
   - Export history to JSON/CSV

3. **Analytics Dashboard**
   - Track usage statistics
   - Average summary length
   - Most summarized domains
   - Time saved estimates

4. **Multi-Language Support**
   - Detect page language
   - Summarize in user's preferred language
   - Translation capabilities

5. **Comparison Mode**
   - Summarize multiple tabs
   - Compare summaries side-by-side
   - Detect duplicate/similar content

6. **Custom Prompts Library**
   - Save frequently used custom instructions
   - Share prompts with community
   - Import/export prompt templates

7. **Browser Sync**
   - Sync settings across devices
   - Chrome sync storage
   - Cloud backup of summaries

8. **PDF Support**
   - Summarize PDF documents
   - Extract text from PDFs
   - Batch summarization

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details

## Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/summarize-any-page/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/summarize-any-page/discussions)
- **Email**: your.email@example.com

## Acknowledgments

- Built with modern web technologies (ES6+, Manifest V3)
- Icons design inspired by modern UI kits
- Thanks to the Chrome Extensions community

## Disclaimer

This extension sends webpage content to external AI APIs for summarization. By using this extension:

- You agree to the terms of service of your chosen AI provider
- You understand that webpage content will be sent to external servers
- You are responsible for API costs and usage
- Personal data is automatically redacted but you should still review content before summarizing sensitive pages
- The extension is provided "as is" without warranties

**Do not use this extension on pages containing:**
- Highly sensitive personal information
- Proprietary or confidential business data
- Medical records or protected health information
- Financial account details
- Legal documents requiring confidentiality

Unless you are using a trusted, secure backend proxy under your control.

---

**Made with ❤️ for productivity enthusiasts**
