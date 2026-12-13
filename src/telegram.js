export function telegramDisplayName(user) {
  if (!user || typeof user !== "object") return "Рыбак";
  const first = typeof user.first_name === "string" ? user.first_name.trim() : "";
  const last = typeof user.last_name === "string" ? user.last_name.trim() : "";
  const fullName = [first, last].filter(Boolean).join(" ").replace(/\\s+/g, " ").trim();
  if (fullName) return fullName.slice(0, 40);
  const username = typeof user.username === "string" ? user.username.trim().replace(/^@+/, "") : "";
  return username ? ("@" + username).slice(0, 40) : "Рыбак";
}

export function buildStartMessage(user, webAppUrl) {
  const name = telegramDisplayName(user);
  return {
    chat_id: user.id,
    text: `👋 Добро пожаловать, ${name}!\\n\\n🎣 Ты попал в «Рыбное место: Большой улов»!\\n\\nТебя ждут красивые водоёмы, редкая рыба, новые снасти, задания и соревнования.\\n\\n🐟 Твоё приключение начинается на Камышовом озере. Удачного клёва!`,
    reply_markup: {
      inline_keyboard: [[{
        text: "🎮 Играть",
        web_app: { url: webAppUrl }
      }]]
    }
  };
}
