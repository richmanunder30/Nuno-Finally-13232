import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import YahooFinance from 'yahoo-finance2';
import { GoogleGenAI } from '@google/genai';

const app = express();
const yahooFinance = new YahooFinance();
let ai: GoogleGenAI | null = null;

try {
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
} catch (error) {
  console.warn("Failed to initialize Gemini API", error);
}

// JSON middleware
  app.use(express.json());

  // API Route - AI Market Analysis
  app.post('/api/analyze-portfolio', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API is not configured. Please add GEMINI_API_KEY.' });
      }

      const { assets, totalValue, monthlyProfit } = req.body;
      if (!assets) {
        return res.status(400).json({ error: 'Assets data required' });
      }

      const prompt = `Phân tích sâu về danh mục đầu tư sau và dự đoán khả năng tăng trưởng trong 5 năm tới.
Tổng tài sản hiện tại: ${totalValue} VND
Lợi nhuận hàng tháng ước tính: ${monthlyProfit} VND

Chi tiết tài sản:
${JSON.stringify(assets, null, 2)}

Yêu cầu:
1. Đánh giá mức độ rủi ro và đa dạng hóa của danh mục.
2. Phân tích các yếu tố kinh tế vĩ mô có thể ảnh hưởng đến danh mục (ví dụ: lãi suất, lạm phát, xu hướng công nghệ đối với crypto, thị trường chứng khoán).
3. Đưa ra 3 kịch bản dự báo giá trị danh mục trong 5 năm (Tích cực, Trung bình, Tiêu cực) với các con số ước tính cụ thể.
4. Đề xuất điều chỉnh để tối ưu hóa trong dài hạn.
Kết quả dạng markdown rõ ràng, súc tích và mạch lạc. Dùng tiếng Việt hoàn toàn.`;

      const response = await ai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: prompt,
      });

      res.json({ analysis: response.text });
    } catch (error: any) {
      console.warn('AI Analysis Error:', error?.message);
      res.json({ analysis: 'Hệ thống AI chuyên gia NUNO hiện đang phân tích một lượng lớn dữ liệu hoặc đã đạt giới hạn an toàn. Vui lòng thử lại sau ít phút.' });
    }
  });

  // API Route - News Aggregation
  app.get('/api/news', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API is not configured.' });
      }

      const prompt = `Tổng hợp 3 tin tức tài chính nổi bật nhất trong nước (Việt Nam) và 3 tin tức tài chính nổi bật nhất thế giới vừa diễn ra gần đây.
Yêu cầu trả về chính xác định dạng JSON sau, không kèm giải thích hay markdown code block:
{
  "domestic": [
    { "id": "d1", "tag": "#ChungKhoanVN", "time": "1 giờ trước", "title": "...", "summary": "..." }
  ],
  "global": [
    { "id": "g1", "tag": "#KinhTeViMo", "time": "2 giờ trước", "title": "...", "summary": "..." }
  ]
}
Bắt buộc phải là chuỗi JSON hợp lệ để parse.`;

      const response = await ai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      let text = response.text || '';
      // Clean up markdown block if present
      text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      
      const newsData = JSON.parse(text);
      res.json(newsData);
    } catch (error: any) {
      console.warn('News generation error:', error?.message);
      // Fallback to avoid error spam
      res.json({
        domestic: [
          { id: "d1", tag: "#KinhTe", time: "Vừa xong", title: "Thị trường biến động mạnh, nhà đầu tư chú ý quản trị rủi ro", summary: "Do các tín hiệu từ AI quá tải, hệ thống tạm thời cung cấp thông tin tóm tắt." }
        ],
        global: [
          { id: "g1", tag: "#Global", time: "Vừa xong", title: "Chứng khoán toàn cầu chờ đợi các tín hiệu từ Fed", summary: "Các quyết định lãi suất sắp tới sẽ đóng vai trò quan trọng trong định hướng dòng vốn." }
        ]
      });
    }
  });

  // API Route - Risk Analysis
  app.post('/api/analyze-risk', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API is not configured. Please add GEMINI_API_KEY.' });
      }

      const { assets, cryptoPercentage } = req.body;
      if (!assets) {
        return res.status(400).json({ error: 'Assets data required' });
      }

      const prompt = `Bạn là một chuyên gia quản trị rủi ro tài chính. Dựa trên danh mục đầu tư sau đây của tôi:

${JSON.stringify(assets, null, 2)}
Tỷ trọng Crypto: ${cryptoPercentage}%

Hãy phân tích và đánh giá chi tiết:
1. Mức độ rủi ro tổng thể của toàn bộ danh mục (Thấp/Trung bình/Cao/Rất Cao).
2. Giải thích CHI TIẾT TẠI SAO danh mục này có rủi ro như vậy (Ví dụ: do tỷ trọng một loại tài sản quá cao, tính biến động của các tài sản đang nắm giữ, hoặc rủi ro thanh khoản).
3. Đánh giá những yếu tố vĩ mô hoặc biến động thị trường nào có thể trực tiếp làm suy giảm chỉ số lợi nhuận của danh mục trong thời gian tới.
4. Đề xuất hành động phòng vệ và tái cơ cấu cụ thể để cân bằng lại rủi ro.

Vui lòng cấu trúc câu trả lời bằng Markdown rõ ràng, mạch lạc, trực tiếp và phân tích có căn cứ, viết bằng tiếng Việt.`;

      const response = await ai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: prompt,
      });

      res.json({ analysis: response.text });
    } catch (error: any) {
      console.warn('Risk Analysis Error:', error?.message);
      res.json({ analysis: 'Hệ thống AI chuyên gia NUNO hiện đang quá tải. Danh mục của bạn có chứa Crypto, do đó độ biến động rủi ro hệ thống ở mức cao. Vui lòng theo dõi sát các nhịp điều chỉnh của Bitcoin và xem xét chốt lời từng phần để bảo toàn vốn.' });
    }
  });

  // API Route - Recommendation
  app.post('/api/recommendation', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API is not configured. Please add GEMINI_API_KEY.' });
      }

      const { assets, cryptoPercentage } = req.body;
      if (!assets) {
        return res.status(400).json({ error: 'Assets data required' });
      }

      const prompt = `Phân tích danh mục đầu tư sau (bao gồm phần trăm Crypto là ${cryptoPercentage}%):
${JSON.stringify(assets, null, 2)}

Hãy đưa ra:
1. Một đoạn tóm tắt ngắn gọi gọn khuyến nghị đầu tư hoặc tái cơ cấu cho danh mục này dựa vào tình hình kinh tế hiện tại.
2. Dưới cùng, hãy trích dẫn một câu triết lý đầu tư của một nhà đầu tư nổi tiếng (như Warren Buffett, Ray Dalio, Peter Lynch, v.v.) phù hợp nhất với hoàn cảnh của danh mục này và tình hình kinh tế hiện nay.

Vui lòng trả về kết quả dưới định dạng JSON (không có markdown code block hay giải thích):
{
  "recommendation": "Tóm tắt khuyến nghị...",
  "quote": "Câu nói - Tác giả"
}
Bắt buộc trả về một đối tượng JSON hợp lệ.`;

      const response = await ai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      let text = response.text || '';
      // Clean up markdown block if present
      text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      
      const recData = JSON.parse(text);
      res.json(recData);
    } catch (error: any) {
      console.warn('Recommendation Error:', error?.message);
      res.json({
        recommendation: "Cân nhắc đa dạng hóa danh mục đầu tư để phòng ngừa rủi ro. Hệ thống AI đang tạm thời chưa khả dụng.",
        quote: "Đừng bao giờ bỏ tất cả trứng vào một giỏ. - Warren Buffett"
      });
    }
  });

  // API Route - Chat
  app.post('/api/chat', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API is not configured. Please add GEMINI_API_KEY.' });
      }

      const { message, history, assets, cryptoPercentage } = req.body;
      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      const systemInstruction = `Bạn là NUNO, một chuyên gia cố vấn tài chính AI. Bạn đang tư vấn cho một người dùng có danh mục đầu tư như sau:
${JSON.stringify(assets, null, 2)}
Tỷ trọng Crypto: ${cryptoPercentage}%

Hãy trả lời câu hỏi của người dùng ngắn gọn, chuyên nghiệp, súc tích và mạch lạc. Dùng tiếng Việt hoàn toàn.`;

      const formattedHistory = history.map((msg: any) => ({
        role: msg.user === 'Me' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      }));

      const chat = ai.chats.create({
        model: 'gemini-1.5-flash',
        config: { systemInstruction }
      });

      // Instead of adding history to create(), we can just send the chat context in the prompt if SDK doesn't fully support structured history easily, but let's try the history param or just construct it.
      // A safe way for `@google/genai`:
      const fullPrompt = `${systemInstruction}\n\nLịch sử trò chuyện:\n${history.map((h:any) => `${h.user}: ${h.text}`).join('\n')}\n\nNgười dùng: ${message}\nNUNO:`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: fullPrompt
      });

      res.json({ reply: response.text });
    } catch (error: any) {
      console.warn('Chat Error:', error?.message);
      res.json({ reply: 'NUNO đang tiếp nhận rất nhiều yêu cầu nên phản hồi có thể chậm hơn. Xin lỗi vì sự bất tiện này. Vui lòng hỏi lại sau.' });
    }
  });

  // API Route - Search/Autocomplete for symbols
  app.get('/api/search', async (req, res) => {
    try {
      const q = req.query.q as string;
      if (!q) {
        return res.json([]);
      }
      
      const results = await yahooFinance.search(q);
      
      const quotes = (results.quotes || []).map(q => ({
        symbol: q.symbol,
        shortname: q.shortname || q.longname,
        exchange: q.exchange,
        typeDisp: q.typeDisp
      })).slice(0, 5); // Limit to top 5 hits

      res.json(quotes);
    } catch (error: any) {
      if (error?.message && error.message.includes('<!DOCTYPE html>')) {
         console.warn(`Search error for ${req.query.q}: Yahoo Finance returned an HTML page.`);
      } else {
         console.warn(`Search error for ${req.query.q}:`, error?.message || error);
      }
      res.status(500).json({ error: 'Search failed' });
    }
  });

  // API Route - Get Quote for a specific symbol
  app.get('/api/quote', async (req, res) => {
    try {
      const symbol = req.query.symbol as string;
      if (!symbol) {
        return res.status(400).json({ error: 'Symbol required' });
      }

      try {
        const quote = await yahooFinance.quote(symbol);
        if (!quote) {
          throw new Error('Quote not found via Yahoo');
        }
        return res.json({
          symbol: quote.symbol,
          price: quote.regularMarketPrice,
          currency: quote.currency,
          name: quote.shortName || quote.longName,
          change: quote.regularMarketChange,
          changePercent: quote.regularMarketChangePercent
        });
      } catch (yerr: any) {
        // Fallback using allorigins for Yahoo Finance if it fails (common on Vercel)
        try {
          const url = encodeURIComponent(`https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=1d&interval=1d`);
          const resOrigin = await fetch(`https://api.allorigins.win/get?url=${url}`);
          if (resOrigin.ok) {
            const originData = await resOrigin.json();
            const parsed = JSON.parse(originData.contents);
            const meta = parsed.chart?.result?.[0]?.meta;
            if (meta) {
              return res.json({
                symbol: meta.symbol,
                price: meta.regularMarketPrice,
                currency: meta.currency || (symbol.endsWith('.VN') ? 'VND' : 'USD'),
                name: meta.shortName || meta.longName || symbol,
                change: meta.regularMarketPrice - meta.previousClose,
                changePercent: ((meta.regularMarketPrice - meta.previousClose) / meta.previousClose) * 100
              });
            }
          }
        } catch (originErr) {
           console.warn("Allorigins fallback failed", originErr);
        }

        // Fallback for Crypto via Binance if all origins fails too
        if (symbol.includes('-USD') || symbol.length <= 8) {
          const baseSymbol = symbol.replace('-USD', '').toUpperCase();
          const binanceSymbol = `${baseSymbol}USDT`;
          try {
            const bRes = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${binanceSymbol}`);
            if (bRes.ok) {
              const bData = await bRes.json();
              return res.json({
                symbol: symbol,
                price: parseFloat(bData.lastPrice),
                currency: 'USD',
                name: baseSymbol,
                change: parseFloat(bData.priceChange),
                changePercent: parseFloat(bData.priceChangePercent)
              });
            }
          } catch (berr) {}
        }
        
        throw yerr; // re-throw if no fallback succeeded
      }
    } catch (error: any) {
      if (error?.message && error.message.includes('<!DOCTYPE html>')) {
         console.warn(`Quote error for ${req.query.symbol}: Yahoo Finance returned an HTML page (likely a rate limit or captcha block).`);
      } else {
         console.warn(`Quote error for ${req.query.symbol}:`, error?.message || error);
      }
      res.status(500).json({ error: 'Quote failed' });
    }
  });

async function startServer() {
  const PORT = 3000;

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!process.env.VERCEL) {
    // Production serving
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  if (!process.env.VERCEL) {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on http://0.0.0.0:${PORT}`);
    });
  }
}

startServer();

export default app;
