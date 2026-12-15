import test from "node:test";
import assert from "node:assert/strict";
import { telegramDisplayName, buildStartMessage, buildGroupWelcomeMessage } from "../src/telegram.js";

test("uses Telegram first and last name", () => {
  assert.equal(telegramDisplayName({ first_name: "Иван", last_name: "Петров" }), "Иван Петров");
});

test("falls back to Telegram username and then to Рыбак", () => {
  assert.equal(telegramDisplayName({ username: "river_fisher" }), "@river_fisher");
  assert.equal(telegramDisplayName({}), "Рыбак");
});

test("private welcome includes a Telegram Mini App button", () => {
  const message = buildStartMessage({ id: 77000, first_name: "Анна" }, "https://example.com/game");
  assert.equal(message.chat_id, 77000);
  assert.match(message.text, /Добро пожаловать, Анна/);
  assert.deepEqual(message.reply_markup.inline_keyboard[0][0], {
    text: "🎮 Играть",
    web_app: { url: "https://example.com/game" }
  });
});

test("group welcome greets a new member and links to the private bot", () => {
  const message = buildGroupWelcomeMessage({ first_name: "Павел" }, -100123, "@Rybnoe_mestoo_bot");
  assert.equal(message.chat_id, -100123);
  assert.match(message.text, /Добро пожаловать, Павел/);
  assert.deepEqual(message.reply_markup.inline_keyboard[0][0], {
    text: "🎮 Играть",
    url: "https://t.me/Rybnoe_mestoo_bot?start=from_group"
  });
});
