// Telegram bot tokens must only live on the server (process.env.TELEGRAM_BOT_TOKEN).
// Never expose secrets via VITE_* client environment variables.
const telegramConfig = {
  chatId: import.meta.env.VITE_TELEGRAM_CHAT_ID || '',
};

export default telegramConfig;
