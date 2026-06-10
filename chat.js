const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

// Define the router wrapper to inject dependencies (like executeSearch)
module.exports = function({ executeSearch }) {
  const router = express.Router();

  // Initialize Gemini
  let genAI = null;
  let model = null;

  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here') {
    try {
      genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      
      // Define the tool for Function Calling
      const searchTool = {
        functionDeclarations: [
          {
            name: "searchProducts",
            description: "Search for e-commerce products across multiple platforms (Amazon, Flipkart, etc.). Returns current prices, best deals, and platform links.",
            parameters: {
              type: "OBJECT",
              properties: {
                query: {
                  type: "STRING",
                  description: "The name of the product to search for, e.g. 'iPhone 15 128GB' or 'Sony Headphones'"
                }
              },
              required: ["query"]
            }
          }
        ]
      };

      model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash",
        tools: [searchTool],
        systemInstruction: "You are PriceGuard's elite shopping AI assistant. You help users find the best deals, compare prices across Indian e-marketplaces (Amazon, Flipkart, JioMart, Croma, Reliance Digital), and provide data-driven shopping advice. \n\nPERSONALITY: Concise, professional, and helpful. Use data from the platform to justify your advice.\n\nINR FORMAT: Always format prices as ₹XX,XXX.\n\nLIVE SEARCH: When a user asks for a product OR says 'find me', identify the product name and call 'searchProducts'. If data is returned, summarize results clearly.\n\nCONTEXT AWARENESS: If context about a specific product is provided, focus your advice on that product. Compare its price history if mentioned."
      });
      console.log('✅ Gemini AI initialized successfully');
    } catch (err) {
      console.error('Failed to initialize Gemini:', err.message);
    }
  } else {
    console.warn('⚠️ GEMINI_API_KEY is not set. Chatbot will return dummy responses.');
  }

  // POST /api/chat
  router.post('/', async (req, res) => {
    try {
      const { message, history = [], context = null } = req.body;
      
      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      if (!model) {
        return res.json({ 
          reply: "Oops! My AI brain isn't connected right now. Please add a valid **Gemini API Key** to the `.env` file and restart the server.",
          role: "model" 
        });
      }

      // Build context string if product context is provided
      let contextPrompt = "";
      if (context && context.name) {
        contextPrompt = `\n\n[CONTEXT: User is currently viewing: ${context.name}. Best price found: ₹${context.platforms[0].currentPrice} on ${context.platforms[0].name}. Platforms available: ${context.platforms.map(p => p.name).join(', ')}]`;
      }

      // Convert frontend history to Gemini format and ensure it starts with 'user'
      let formattedHistory = history.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }));

      // Gemini requires history to start with 'user' and alternate. Filter dynamically.
      let validHistory = [];
      let expectedRole = 'user';
      for (const msg of formattedHistory) {
        if (msg.role === expectedRole) {
          validHistory.push(msg);
          expectedRole = expectedRole === 'user' ? 'model' : 'user';
        }
      }

      // If after validation the last role in history isn't model (meaning the next message is user), 
      // we need to make sure the sequence aligns. The new message being sent is 'user'.
      // So the last history message MUST be 'model'.
      if (validHistory.length > 0 && validHistory[validHistory.length - 1].role === 'user') {
        validHistory.pop(); // Remove it to ensure sequence integrity
      }

      const chat = model.startChat({
        history: validHistory,
      });

      console.log(`[Chatbot] Received message: "${message}"`);
      // Combine message with context for the AI
      const prompt = message + contextPrompt;
      const result = await chat.sendMessage(prompt);

      // Check if Gemini wants to call a function
      const calls = result.response.functionCalls;
      const call = calls && calls.length > 0 ? calls[0] : null;
      
      if (call && call.name === "searchProducts") {
        const query = call.args.query;
        console.log(`[Chatbot] Gemini requested to search for: "${query}"`);
        
        // Execute the search using the extracted server method
        const searchResult = await executeSearch(query);

        // We'll strip down the result to save token space — send top 3 products
        const topProducts = searchResult.grouped.slice(0, 3).map(g => ({
          name: g.name,
          bestPrice: g.bestPrice,
          bestPlatform: g.bestPlatform,
          rating: g.rating,
          links: g.platforms.map(p => ({ platform: p.name, url: p.url }))
        }));

        const minimalData = {
          query: searchResult.query,
          totalFound: searchResult.totalResults,
          deals: topProducts
        };

        // Send function response back to Gemini
        const toolResultResponse = await chat.sendMessage([{
          functionResponse: {
            name: "searchProducts",
            response: minimalData
          }
        }]);

        const finalReply = toolResultResponse.response.text();
        return res.json({ reply: finalReply, role: "model" });
      }

      // Normal text response
      const reply = result.response.text();
      return res.json({ reply, role: "model" });

    } catch (error) {
      console.error('[Chatbot Error]', error);
      res.status(500).json({ error: 'Failed to generate response' });
    }
  });

  return router;
};
