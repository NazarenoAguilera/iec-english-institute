const LEVEL_ICONS: Record<string, string> = {
  inicial: "🌱",
  beginner: "🌱",
  a1: "🔤",
  a2: "📘",
  b1: "📗",
  b2: "📙",
  "b2 alto": "📕",
  c1: "🎓",
  c2: "🏆",
  conversation: "💬",
  conversacion: "💬",
  conversación: "💬",
  italiano: "🇮🇹",
  portugues: "🇧🇷",
  portugués: "🇧🇷",
};

const KEYCAPS = ["", "1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣"];

export function getLevelIcon(name: string): string {
  const key = name.trim().toLowerCase();
  if (LEVEL_ICONS[key]) return LEVEL_ICONS[key];

  const year = key.match(/^(\d)\s*(?:st|nd|rd|th|°|º)?\s*year/);
  if (year) return KEYCAPS[Number(year[1])] || "📚";

  if (key.includes("intensive")) return "⚡";
  if (key.includes("conversa")) return "💬";
  return "📚";
}
