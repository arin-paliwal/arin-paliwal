export const STICKY_COLORS = ["#ffd84d", "#9ff0c0", "#c9bfff", "#ff9fd0", "#7cc8ff"];

const BASE_STYLE = `
    svg{--bg:#fbfaf6;--dot:#d8d5cc;--ink:#151515;--mute:#7a776f;--line:#e3e0d7;--panel:#ffffff;--accent:#5a4ff3;--on:#ffffff;--tape:#ffffff;--h1:#e2dcfd;--h2:#c4b9fb;--h3:#978af6;--h4:#5a4ff3}
    @media (prefers-color-scheme:dark){svg{--bg:#0e0e10;--dot:#2c2c31;--ink:#f3f2ee;--mute:#8e8d94;--line:#27272c;--panel:#17171a;--accent:#8f87ff;--on:#0e0e10;--tape:#e9e9ee;--h1:#2b2850;--h2:#4a4494;--h3:#6f67d6;--h4:#aaa3ff}}
    .sans{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Helvetica,Arial,sans-serif}
    .mono{font-family:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace}
    .bg{fill:var(--bg);stroke:var(--line)}
    .dot{fill:var(--dot)}
    .ink{fill:var(--ink)}
    .mute{fill:var(--mute)}
    .accent{fill:var(--accent)}`;

export const fmt = (n) => n.toLocaleString("en-US");

export const escapeXml = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function board({ height, title, desc, label, right = "", style = "", defs = "", body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" width="1200" height="${height}" role="img" aria-labelledby="title desc">
  <title id="title">${escapeXml(title)}</title>
  <desc id="desc">${escapeXml(desc)}</desc>
  <style>${BASE_STYLE}${style}
  </style>
  <defs>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="12" cy="12" r="1.2" class="dot"/>
    </pattern>
    <clipPath id="board">
      <rect x="1" y="1" width="1198" height="${height - 2}" rx="28"/>
    </clipPath>${defs}
  </defs>
  <rect x="1" y="1" width="1198" height="${height - 2}" rx="28" class="bg"/>
  <rect x="1" y="1" width="1198" height="${height - 2}" fill="url(#dots)" clip-path="url(#board)"/>
  <rect x="48" y="48" width="9" height="9" rx="2.5" class="accent"/>
  <text x="66" y="57" class="mono mute" font-size="13">${escapeXml(label)}</text>
${right}
${body}
</svg>
`;
}
