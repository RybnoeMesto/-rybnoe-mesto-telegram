import { buildStartMessage, buildGroupWelcomeMessage } from "../src/telegram.js";

function safeSecretEqual(actual, expected) {
  if (typeof actual !== "string" || typeof expected !== "string") return false;
  if (actual.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < actual.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

async function sendTelegramMessage(token, payload) {
  const response = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const details = await response.text();
    console.error("Telegram sendMessage failed:", response.status, details.slice(0, 300));
    throw new Error("Telegram API request failed");
  }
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
  const botUsername = process.env.BOT_USERNAME || "Rybnoe_mestoo_bot";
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

  try {
    const message = update?.message;
    if (message?.chat?.type === "private") {
      const command = typeof message.text === "string" ? message.text.trim().split(" ")[0] : "";
      if (command === "/start" || command.startsWith("/start@")) {
        const payload = buildStartMessage(message.from || {}, webAppUrl);
        payload.chat_id = message.chat.id;
        await sendTelegramMessage(token, payload);
        return res.status(200).json({ ok: true, sent: true, type: "private_welcome" });
      }
    }

    const newMembers = Array.isArray(message?.new_chat_members) ? message.new_chat_members : [];
    if (message?.chat?.type !== "private" && newMembers.length) {
      let sent = 0;
      for (const member of newMembers) {
        if (member?.is_bot) continue;
        await sendTelegramMessage(token, buildGroupWelcomeMessage(member, message.chat.id, botUsername));
        sent++;
      }
      return res.status(200).json({ ok: true, sent, type: "group_welcome" });
    }
    return res.status(200).json({ ok: true, ignored: true });
  } catch (error) {
    console.error("Telegram webhook error:", error);
    return res.status(502).json({ ok: false, error: "Telegram API unavailable" });
  }
}
