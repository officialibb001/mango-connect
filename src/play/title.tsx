export function TitleArt() {
  const cells = [[0, 0, 1], [0, 2, 2], [1, 1, 1], [1, 2, 1], [2, 0, 2], [2, 1, 2], [2, 2, 1], [3, 2, 2]];
  return <svg viewBox="0 0 320 270" role="img" aria-label="">
    <defs>
      <radialGradient id="lantern" r="55%"><stop offset="0" stopColor="#ffd98a" stopOpacity=".55" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
      <radialGradient id="gold" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#fff2b8" /><stop offset=".5" stopColor="var(--signal)" /><stop offset="1" stopColor="#a8700a" /></radialGradient>
      <radialGradient id="coral" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#ffc2c4" /><stop offset=".5" stopColor="#ff5a64" /><stop offset="1" stopColor="#9c1d33" /></radialGradient>
    </defs>
    <circle cx="250" cy="60" r="90" fill="url(#lantern)" />
    <path d="M250 0v28" stroke="#0b0f26" strokeWidth="3" />
    <rect x="234" y="28" width="32" height="44" rx="10" fill="#ffcf6b" stroke="#6b3a12" strokeWidth="4" />
    <rect x="40" y="74" width="214" height="176" rx="18" fill="#1f5f7a" stroke="#123a4d" strokeWidth="6" transform="rotate(-6 147 162)" />
    <g transform="rotate(-6 147 162)">
      {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={78 + (i % 4) * 46} cy={112 + Math.floor(i / 4) * 50} r="18" fill="#0b1030" />)}
      {cells.map(([c, r, p], i) => <circle key={i} cx={78 + c * 46} cy={112 + r * 50} r="18" fill={p === 1 ? "url(#gold)" : "url(#coral)"} />)}
    </g>
    <circle cx="282" cy="196" r="24" fill="url(#gold)" />
    <circle cx="282" cy="196" r="15" fill="none" stroke="#a8700a" strokeOpacity=".5" strokeWidth="3" />
  </svg>;
}
