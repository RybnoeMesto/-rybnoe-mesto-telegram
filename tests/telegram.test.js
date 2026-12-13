import test from "node:test";
import assert from "node:assert/strict";
import { telegramDisplayName, buildStartMessage } from "../src/telegram.js";

test("uses Telegram first and last name", () => {
  assert.equal(telegramDisplayName({ first_name: "Иван", last_name: "Петров" }), "Иван Петров");
});

test("falls back to Telegram username and then to Рыбак", () => {
  assert.equal(telegramDisplayName({ username: "river_fisher" }), "@river_fisher");
  assert.equal(telegramDisplayName({}), "Рыбак");
});

test("creates a welcome message with a Mini App launch button", () => {
  const message = buildStartMessage({ id: 77000, first_name: "Анна" }, "https://example.com/game");
  assert.equal(message.chat_id, 77000);
  assert.match(message.text, /Добро пожаловать, Анна/);
  assert.deepEqual(message.reply_markup.inline_keyboard[0][0], {
    text: "🎮 Играть",
    web_app: { url: "https://example.com/game" }
  });
});
