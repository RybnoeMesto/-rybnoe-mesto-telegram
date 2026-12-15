export function telegramDisplayName(user) {
  if (!user || typeof user !== "object") return "Рыбак";
  const first = typeof user.first_name === "string" ? user.first_name.trim() : "";
  const last = typeof user.last_name === "string" ? user.last_name.trim() : "";
  const fullName = [first, last].filter(Boolean).join(" ").replace(/ +/g, " ").trim();
  if (fullName) return fullName.slice(0, 40);
  const username = typeof user.username === "string" ? user.username.trim().replace(/^@+/, "") : "";
  return username ? ("@" + username).slice(0, 40) : "Рыбак";
}

export function buildStartMessage(user, webAppUrl) {
  const name = telegramDisplayName(user);
  return {
    chat_id: user.id,
    text: [
      "👋 Добро пожаловать, " + name + "!",
      "",
      "🎣 Ты попал в «Рыбное место: Большой улов»!",
      "",
      "Тебя ждут красивые водоёмы, редкая рыба, новые снасти, задания и соревнования.",
      "",
      "🐟 Твоё приключение начинается на Камышовом озере. Удачного клёва!"
    ].join("\n"),
    reply_markup: {
      inline_keyboard: [[{
        text: "🎮 Играть",
        web_app: { url: webAppUrl }
      }]]
    }
  };
}

export function buildGroupWelcomeMessage(user, groupChatId, botUsername) {
  const name = telegramDisplayName(user);
  const username = String(botUsername || "Rybnoe_mestoo_bot").replace(/^@+/, "");
  return {
    chat_id: groupChatId,
    text: [
      "👋 Добро пожаловать, " + name + "!",
      "",
      "🎣 Это чат игроков «Рыбное место: Большой улов». Здесь хвастаются уловами, ищут соперников на дуэли и обсуждают игру.",
      "",
      "Правила простые: уважайте друг друга, без спама и рекламы. Удачного клёва!",
      "",
      "👇 Нажми кнопку ниже, чтобы открыть игру."
    ].join("\n"),
    reply_markup: {
      inline_keyboard: [[{
        text: "🎮 Играть",
        url: "https://t.me/" + username + "?start=from_group"
      }]]
    }
  };
}
