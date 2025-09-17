// server.js - 一个非常简单的 proxy，把请求转发到 OpenRouter
require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors()); // 开发时允许所有来源；上线请只允许你的网站/域名
app.use(express.json());

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const API_KEY = process.env.OPENROUTER_API_KEY;

if (!API_KEY) {
  console.error('请在 .env 中设置 OPENROUTER_API_KEY，然后重启');
  process.exit(1);
}

// POST /api/chat
// body 期望 { model?: string, messages: [{role:"user"/"assistant"/"system", content:"..."}], max_tokens?, temperature? }
app.post('/api/chat', async (req, res) => {
  try {
    const body = req.body;

    // 简单保护/默认值：确保 messages 存在并限制最大历史长度（防止过大）
    const messages = Array.isArray(body.messages) ? body.messages.slice(-20) : [];

    const payload = {
        model: body.model || 'deepseek/deepseek-chat-v3.1:free',
      messages: messages,
      max_tokens: body.max_tokens || 512,
      temperature: typeof body.temperature !== 'undefined' ? body.temperature : 0.7,
      stream: false
    };

    const r = await axios.post(OPENROUTER_URL, payload, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 60000
    });

    // 直接把 OpenRouter 的响应回传给 Unity（客户端解析 choices）
    res.json(r.data);
  } catch (err) {
    console.error('Proxy error:', err?.response?.data || err.message || err);
    res.status(500).json({ error: 'proxy_error', details: err?.response?.data || err.message });
  }
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Proxy listening on http://localhost:${port}`));