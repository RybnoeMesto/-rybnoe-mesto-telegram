import test from "node:test";
import assert from "node:assert/strict";
import { getTelegramPlayerName, escapeHtml } from "../src/identity.js";

test("Telegram first and last name are used as the player nickname", () => {
  assert.equal(getTelegramPlayerName({ first_name: "Иван", last_name: "Петров" }), "Иван Петров");
});

test("Telegram username is a fallback when a first name is unavailable", () => {
  assert.equal(getTelegramPlayerName({ username: "@river_fisher" }), "@river_fisher");
});

test("missing Telegram profile has a safe fallback", () => {
  assert.equal(getTelegramPlayerName(null), "Рыбак");
  assert.equal(getTelegramPlayerName({ first_name: "  " }), "Рыбак");
});

test("player name is bounded and HTML escaped before insertion into a template", () => {
  assert.equal(getTelegramPlayerName({ first_name: "A".repeat(60) }).length, 40);
  assert.equal(escapeHtml('<img src=x onerror="bad">'), "&lt;img src=x onerror=&quot;bad&quot;&gt;");
});
