import { buildStartMessage } from "../src/telegram.js";

function safeSecretEqual(actual, expected) {
  if (typeof actual !== "string" || typeof expected !== "string") return false;
  if (actual.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < actual.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).json({ ok: true, service: "telegram-webhook" });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const token = process.env.BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const webAppUrl = process.env.WEB_APP_URL || "https://rybnoemesto.github.io/-rybnoe-mesto-telegram/";
  if (!token || !secret) {
    return res.status(503).json({ ok: false, error: "Bot environment is not configured" });
  }

  const suppliedSecret = req.headers["x-telegram-bot-api-secret-token"];
  if (!safeSecretEqual(suppliedSecret, secret)) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }

  let update = req.body;
  if (typeof update === "string") {
    try { update = JSON.parse(update); }
    catch { return res.status(400).json({ ok: false, error: "Invalid JSON" }); }
  }
  const message = update?.message;
  const command = typeof message?.text === "string" ? message.text.trim() : "";
  if (message?.chat?.type !== "private" || !/^\\/start(?:@\\w+)?(?:\\s|$)/i.test(command)) {
    return res.status(200).json({ ok: true, ignored: true });
  }

  const payload = buildStartMessage(message.from || {}, webAppUrl);
  payload.chat_id = message.chat.id;
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const details = await response.text();
      console.error("Telegram sendMessage failed:", response.status, details.slice(0, 300));
      return res.status(502).json({ ok: false, error: "Telegram API request failed" });
    }
    return res.status(200).json({ ok: true, sent: true });
  } catch (error) {
    console.error("Telegram webhook error:", error);
    return res.status(502).json({ ok: false, error: "Telegram API unavailable" });
  }
}
