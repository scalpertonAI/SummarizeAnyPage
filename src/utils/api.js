/**
 * api.js
 *
 * API wrapper for external summarization service.
 *
 * SECURITY WARNING:
 * - Storing API keys in chrome.storage.local is NOT secure for production.
 * - API keys can be extracted by inspecting the extension.
 * - For production, use a backend proxy server to keep API keys secret.
 * - This implementation is for development/testing only.
 *
 * PRODUCTION RECOMMENDATION:
 * - Set up a backend server (Node.js, Python, etc.)
 * - Store API keys on the server
 * - Extension calls your backend, backend calls the LLM provider
 * - Implement rate limiting and authentication on your backend
 */

/**
 * System prompt for the summarization LLM
 * Instructs the model to produce structured, factual summaries
 */
const SYSTEM_PROMPT = `You are a concise and factual summarizer. Produce a short, factual summary of the following webpage content with clear structure and minimal hallucination. Always include sources if provided.

Your response MUST be valid JSON with the following structure:
{
  "title": "A concise title for the content (max 10 words)",
  "main_summary": "A factual summary in 3-6 sentences (max 120 words)",
  "key_points": ["Point 1", "Point 2", ...],  // Array of 3-6 key bullet points
  "quick_insights": ["Action 1", "Action 2", ...],  // Array of 3-4 actionable insights or takeaways
  "sources": ["Source 1", "Source 2", ...]  // Array of mentioned sources or references if any
}

Be concise, factual, and avoid speculation. Focus on the most important information.`;

/**
 * Calls the summarization API with the provided text
 *
 * @param {string} apiEndpoint - The API endpoint URL
 * @param {string} apiKey - The API key for authentication
 * @param {Object} payload - The request payload
 * @param {string} payload.text - Text to summarize
 * @param {string} payload.title - Page title
 * @param {string} payload.url - Page URL
 * @param {Object} options - Additional options
 * @param {string} options.length - Summary length: 'concise', 'standard', 'detailed'
 * @param {string} options.focusQuery - Optional focus query (e.g., "focus on key metrics")
 * @returns {Promise<Object>} Parsed summary response
 */
export async function callSummarizer(apiEndpoint, apiKey, payload, options = {}) {
  const { length = 'standard', focusQuery = '' } = options;

  // Build the user prompt
  let userPrompt = `Webpage Title: ${payload.title}
URL: ${payload.url}
Word Count: ${payload.text.split(/\s+/).length}

${focusQuery ? `Special Instructions: ${focusQuery}\n\n` : ''}Text Content:
${payload.text}

Instructions: Produce a ${length} summary in the JSON format specified in the system prompt.`;

  // Adjust max tokens based on length preference
  const maxTokensMap = {
    concise: 300,
    standard: 500,
    detailed: 800
  };

  const maxTokens = maxTokensMap[length] || 500;

  // Construct the API request body
  // This format works for OpenAI-compatible APIs
  // Adjust for other providers (Anthropic, Cohere, etc.)
  const requestBody = {
    model: 'gpt-3.5-turbo', // Default model, can be configured in options
    messages: [
      {
        role: 'system',
        content: SYSTEM_PROMPT
      },
      {
        role: 'user',
        content: userPrompt
      }
    ],
    temperature: 0.3, // Low temperature for factual summaries
    max_tokens: maxTokens,
    response_format: { type: 'json_object' } // Request JSON response (OpenAI feature)
  };

  try {
    // Make the API request
    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    });

    // Check for HTTP errors
    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `API request failed: ${response.status} ${response.statusText}`;

      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.error?.message || errorMessage;
      } catch (e) {
        // Use default error message
      }

      throw new Error(errorMessage);
    }

    // Parse the response
    const data = await response.json();

    // Extract the content (OpenAI format)
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in API response');
    }

    // Parse the JSON response from the LLM
    const summary = JSON.parse(content);

    // Validate the structure
    if (!summary.title || !summary.main_summary || !summary.key_points) {
      throw new Error('Invalid summary structure from API');
    }

    return {
      success: true,
      summary: {
        title: summary.title,
        main_summary: summary.main_summary,
        key_points: Array.isArray(summary.key_points) ? summary.key_points : [],
        quick_insights: Array.isArray(summary.quick_insights) ? summary.quick_insights : [],
        sources: Array.isArray(summary.sources) ? summary.sources : []
      },
      usage: data.usage || {}
    };

  } catch (error) {
    console.error('Summarization API error:', error);

    // Provide user-friendly error messages
    let userMessage = error.message;

    if (error.message.includes('401')) {
      userMessage = 'Invalid API key. Please check your API key in the options page.';
    } else if (error.message.includes('429')) {
      userMessage = 'Rate limit exceeded. Please try again later.';
    } else if (error.message.includes('network') || error.message.includes('fetch')) {
      userMessage = 'Network error. Please check your connection.';
    }

    return {
      success: false,
      error: userMessage,
      details: error.message
    };
  }
}

/**
 * Alternative: Call a custom backend proxy
 * Use this in production to keep API keys secure on the server side
 *
 * @param {string} proxyEndpoint - Your backend proxy endpoint
 * @param {Object} payload - The request payload
 * @param {Object} options - Additional options
 * @returns {Promise<Object>} Parsed summary response
 */
export async function callProxySummarizer(proxyEndpoint, payload, options = {}) {
  try {
    const response = await fetch(proxyEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: payload.text,
        title: payload.title,
        url: payload.url,
        options: options
      })
    });

    if (!response.ok) {
      throw new Error(`Proxy request failed: ${response.status}`);
    }

    const data = await response.json();
    return data;

  } catch (error) {
    console.error('Proxy summarization error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Example backend proxy server code (Node.js/Express)
 *
 * Save this as server.js and run with: node server.js
 *
 * ```javascript
 * const express = require('express');
 * const cors = require('cors');
 * const fetch = require('node-fetch');
 * require('dotenv').config();
 *
 * const app = express();
 * app.use(cors());
 * app.use(express.json({ limit: '10mb' }));
 *
 * const OPENAI_API_KEY = process.env.OPENAI_API_KEY; // Store in .env file
 * const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
 *
 * app.post('/api/summarize', async (req, res) => {
 *   try {
 *     const { text, title, url, options } = req.body;
 *
 *     // Add rate limiting here (e.g., using express-rate-limit)
 *     // Add authentication here if needed
 *
 *     const response = await fetch(OPENAI_ENDPOINT, {
 *       method: 'POST',
 *       headers: {
 *         'Content-Type': 'application/json',
 *         'Authorization': `Bearer ${OPENAI_API_KEY}`
 *       },
 *       body: JSON.stringify({
 *         // ... construct request as shown in callSummarizer
 *       })
 *     });
 *
 *     const data = await response.json();
 *     res.json({ success: true, summary: data });
 *   } catch (error) {
 *     res.status(500).json({ success: false, error: error.message });
 *   }
 * });
 *
 * app.listen(3000, () => console.log('Proxy server running on port 3000'));
 * ```
 */
