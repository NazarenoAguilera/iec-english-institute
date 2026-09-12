const VIEW_W = 375;
const VIEW_H = 230;
const BLUE = "#1E3F8F";
const GLOBE_FILL = "#C7CBD1";
const CONTINENT = "#9CA3AF";

export function Logo({ size = 40 }: { size?: number }) {
  const height = size;
  const width = size * (VIEW_W / VIEW_H);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-label="IEC English Institute"
    >
      <defs>
        <clipPath id="iec-globe-clip">
          <circle cx="255" cy="112" r="95" />
        </clipPath>
      </defs>

      {/* I */}
      <rect x="0" y="15" width="150" height="26" fill={BLUE} />
      <rect x="0" y="184" width="150" height="26" fill={BLUE} />
      <rect x="0" y="15" width="30" height="195" fill={BLUE} />

      {/* E */}
      <rect x="70" y="15" width="28" height="195" fill={BLUE} />
      <rect x="70" y="99" width="80" height="24" fill={BLUE} />

      {/* Globe */}
      <circle cx="255" cy="112" r="95" fill={GLOBE_FILL} />
      <g clipPath="url(#iec-globe-clip)" fill={CONTINENT}>
        {/* North America */}
        <path d="M 205 45 C 222 38, 246 42, 252 60 C 257 74, 250 88, 234 93 C 218 98, 200 90, 196 74 C 194 62, 194 51, 205 45 Z" />
        {/* Central + South America */}
        <path d="M 232 90 C 248 92, 262 106, 259 132 C 257 156, 247 178, 234 180 C 222 182, 215 164, 217 138 C 219 114, 220 88, 232 90 Z" />
        {/* Small island / Africa hint near the ring opening */}
        <path d="M 302 72 C 316 66, 330 76, 327 92 C 324 104, 308 109, 297 100 C 288 93, 291 78, 302 72 Z" />
        {/* small island near south */}
        <path d="M 285 155 C 293 152, 300 158, 297 166 C 294 173, 284 174, 280 167 C 277 161, 279 158, 285 155 Z" />
      </g>

      {/* Blue "C" ring around the globe */}
      <path
        d="M 329.9 170.6 A 95 95 0 1 1 329.9 53.4"
        fill="none"
        stroke={BLUE}
        strokeWidth={28}
      />
    </svg>
  );
}
