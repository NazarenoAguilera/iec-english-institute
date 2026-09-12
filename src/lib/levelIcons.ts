const LEVEL_ICONS: Record<string, string> = {
  inicial: "🌱",
  a1: "🔤",
  a2: "📘",
  b1: "📗",
  b2: "📙",
  "b2 alto": "📕",
  c1: "🎓",
  c2: "🏆",
};

export function getLevelIcon(name: string): string {
  return LEVEL_ICONS[name.trim().toLowerCase()] ?? "📚";
}
