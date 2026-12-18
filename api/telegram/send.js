import {
  checkRateLimit,
  isAllowedOrigin,
  isValidChatId,
} from './_security.js';

const MAX_MESSAGE_LENGTH = 4096;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed',
    });
  }

  if (!isAllowedOrigin(req)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden origin',
    });
  }

  if (!checkRateLimit(req, { maxRequests: 20, windowMs: 60_000 })) {
    return res.status(429).json({
      success: false,
      message: 'Too many requests. Please try again shortly.',
    });
  }

  try {
    const { chatId, text } = req.body || {};

    if (!isValidChatId(chatId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid numeric chatId is required',
      });
    }

    if (typeof text !== 'string' || !text.trim() || text.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `text is required and must be at most ${MAX_MESSAGE_LENGTH} characters`,
      });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;

    if (!token) {
      return res.status(500).json({
        success: false,
        message: 'Telegram bot token is not configured on the server',
      });
    }

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: String(chatId).trim(),
          text,
          parse_mode: 'HTML',
        }),
      }
    );

    const telegramData = await telegramResponse.json();

    if (!telegramResponse.ok || !telegramData.ok) {
      return res.status(400).json({
        success: false,
        message: telegramData.description || 'Failed to send Telegram message',
      });
    }

    return res.status(200).json({
      success: true,
      data: telegramData,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Telegram request failed',
    });
  }
}
