type Img = { name: string; slug: string; image: string | null; categorySlug: string | null };

const PALETTES: [string, string, string][] = [
  ["#1c1700", "#ffd60a", "#ff6a00"],
  ["#211005", "#ff6a00", "#ffd60a"],
  ["#161616", "#ffffff", "#ffd60a"],
  ["#1b1b1b", "#ffd60a", "#ffffff"],
  ["#251200", "#ff8a2a", "#ffe14d"],
  ["#101010", "#ff6a00", "#ffffff"],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function Motif({ kind, a, b }: { kind: string; a: string; b: string }) {
  switch (kind) {
    case "luts": // colour swatches
      return (<g><rect x="22" y="30" width="14" height="40" rx="3" fill={a} /><rect x="39" y="30" width="14" height="40" rx="3" fill={b} /><rect x="56" y="30" width="14" height="40" rx="3" fill={a} opacity=".55" /><rect x="73" y="30" width="6" height="40" rx="3" fill={b} opacity=".5" /></g>);
    case "presets": // sliders
      return (<g stroke={b} strokeWidth="3" strokeLinecap="round"><path d="M24 34h52M24 50h52M24 66h52" opacity=".5" /><circle cx="40" cy="34" r="6" fill={a} /><circle cx="62" cy="50" r="6" fill={a} /><circle cx="34" cy="66" r="6" fill={a} /></g>);
    case "overlays": // light leak circles
      return (<g><circle cx="42" cy="48" r="24" fill={a} opacity=".55" /><circle cx="60" cy="56" r="20" fill={b} opacity=".4" /><circle cx="52" cy="38" r="10" fill="#fff" opacity=".5" /></g>);
    case "sound": // waveform
      return (<g fill={a}>{[14, 28, 44, 30, 52, 36, 20, 40, 24, 12].map((h, i) => <rect key={i} x={22 + i * 6} y={50 - h / 2} width="3.6" height={h} rx="1.8" />)}</g>);
    case "templates": // title frame
      return (<g><rect x="22" y="30" width="56" height="40" rx="4" fill="none" stroke={b} strokeWidth="3" /><rect x="30" y="46" width="30" height="5" rx="2.5" fill={a} /><rect x="30" y="56" width="18" height="4" rx="2" fill={b} opacity=".5" /></g>);
    default: // play frame
      return (<g><rect x="22" y="30" width="56" height="40" rx="5" fill={a} /><path d="M45 40l14 10-14 10z" fill={b} /></g>);
  }
}

/** Shows the uploaded photo, or generated artwork when a product has no photo yet. */
export default function ProductImage({ p }: { p: Img }) {
  if (p.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.image} alt={p.name} loading="lazy" />;
  }
  const [bg, a, b] = PALETTES[hash(p.slug) % PALETTES.length];
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" role="img" aria-label={p.name}>
      <rect width="100" height="100" fill={bg} />
      <circle cx="78" cy="24" r="14" fill={a} opacity=".18" />
      <Motif kind={p.categorySlug ?? ""} a={a} b={b} />
    </svg>
  );
}
