export function Logo({ size = 40 }: { size?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm"
      style={{ width: size, height: size }}
    >
      <svg
        width={size * 0.55}
        height={size * 0.55}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 14 21 9 12 4 3 9l9 5Z" />
        <path d="M12 14v6" />
        <path d="M6 11.3V16c0 1.5 2.5 3 6 3s6-1.5 6-3v-4.7" />
      </svg>
    </div>
  );
}
