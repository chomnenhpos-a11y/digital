import {
  checkRateLimit,
  formatTelegramGroup,
  isAllowedOrigin,
} from './_security.js';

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

  const authHeader = req.headers?.authorization || '';
  if (!authHeader.startsWith('Bearer ') || authHeader.length < 16) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (!checkRateLimit(req, { maxRequests: 15, windowMs: 60_000 })) {
    return res.status(429).json({
      success: false,
      message: 'Too many requests. Please try again shortly.',
    });
  }

  try {
    const formattedGroup = formatTelegramGroup(req.body?.group);
    if (!formattedGroup) {
      return res.status(400).json({
        success: false,
        message: 'A valid Telegram group username, link, or chat ID is required.',
      });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) {
      return res.status(500).json({
        success: false,
        message: 'Telegram bot token is not configured on the server.',
      });
    }

    const response = await fetch(
      `https://api.telegram.org/bot${token}/getChat?chat_id=${encodeURIComponent(formattedGroup)}`
    );
    const data = await response.json();

    if (!response.ok || !data?.ok) {
      return res.status(400).json({
        success: false,
        message: data?.description || 'Failed to verify Telegram group.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        chat_id: String(data.result.id),
        title: data.result.title,
        username: data.result.username,
        type: data.result.type,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Telegram verification request failed.',
    });
  }
}
