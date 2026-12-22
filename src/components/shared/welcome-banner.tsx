import type { ReactNode } from "react";

/** The school campus at golden hour, crisp emerald-to-amber SVG scene. Decorative only. */
function CampusScene() {
  return (
    <svg
      viewBox="0 0 1120 190"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <radialGradient id="wb-glow" cx="0.78" cy="0.45" r="0.38">
          <stop offset="0" stopColor="#fce7a8" stopOpacity="0.65" />
          <stop offset="0.6" stopColor="#e5a94c" stopOpacity="0.22" />
          <stop offset="1" stopColor="#d99a3a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wb-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#265f3c" stopOpacity="0.65" />
          <stop offset="1" stopColor="#143b24" stopOpacity="0.85" />
        </linearGradient>
      </defs>

      <circle cx="850" cy="84" r="220" fill="url(#wb-glow)" />

      {/* Distant soft hills */}
      <path d="M520 156 Q680 120 840 148 T1140 132 V190 H520Z" fill="#1b593c" opacity="0.4" />
      <path d="M540 162 H1140 V190 H540Z" fill="url(#wb-ground)" />

      {/* Campus courtyard pathway */}
      <path d="M748 158 L818 158 L836 190 H730Z" fill="#efe4c9" opacity="0.82" />

      {/* Left & right lush trees */}
      <g>
        <rect x="615" y="138" width="5" height="22" fill="#4f3723" />
        <circle cx="618" cy="126" r="22" fill="#4a8a4b" opacity="0.92" />
        <circle cx="603" cy="134" r="15" fill="#6aa55c" opacity="0.9" />
        <circle cx="634" cy="136" r="14" fill="#3a713c" opacity="0.9" />

        <rect x="655" y="142" width="4" height="18" fill="#4f3723" />
        <circle cx="657" cy="132" r="14" fill="#6ca95e" opacity="0.88" />

        <rect x="912" y="136" width="5" height="24" fill="#4f3723" />
        <circle cx="914" cy="124" r="23" fill="#4e8c4c" opacity="0.92" />
        <circle cx="932" cy="134" r="16" fill="#6aa55c" opacity="0.88" />
        <circle cx="898" cy="136" r="13" fill="#3a713c" opacity="0.9" />
      </g>

      {/* Main classical school building */}
      <g transform="translate(672 30)">
        {/* Left & right wings */}
        <rect x="0" y="72" width="222" height="58" rx="1" fill="#f3e6ca" stroke="#c8b083" strokeWidth="1" />
        <rect x="0" y="66" width="222" height="7" fill="#d9c297" />
        {/* Roofs */}
        <path d="M-4 66 L18 52 H204 L226 66Z" fill="#706253" />
        {/* Wing windows */}
        <g fill="#5b6f75" opacity="0.85">
          {[14, 34, 54, 152, 172, 192].flatMap((x) =>
            [82, 104].map((y) => (
              <rect key={`${x}-${y}`} x={x} y={y} width="12" height="16" rx="1.5" />
            )),
          )}
        </g>
        {/* Central portico */}
        <rect x="74" y="54" width="74" height="76" fill="#f9efd8" stroke="#c8b083" strokeWidth="1" />
        <path d="M68 54 L111 32 L154 54Z" fill="#e8d6b2" stroke="#c4ac7c" strokeWidth="1" />
        {/* Columns */}
        <g fill="#fff8e8">
          {[80, 94, 108, 122, 136].map((x) => (
            <rect key={x} x={x} y="56" width="5.5" height="74" />
          ))}
        </g>
        {/* Entrance arch */}
        <path d="M101 130 V106 C101 99 121 99 121 106 V130Z" fill="#4f3723" />
        {/* Clock tower */}
        <rect x="96" y="14" width="30" height="24" fill="#f6ebd0" stroke="#c8b083" strokeWidth="1" />
        <path d="M92 14 L111 -2 L130 14Z" fill="#6b5c4d" />
        <rect x="110" y="-12" width="2" height="12" fill="#e6cfa0" />
        <circle cx="111" cy="25" r="7" fill="#fffdf6" stroke="#b9a176" strokeWidth="1" />
        <path d="M111 25 V21 M111 25 L114 27" stroke="#3b2f23" strokeWidth="1.3" strokeLinecap="round" />
      </g>

      {/* Tiny walking student silhouettes */}
      <g fill="#1c2a24" opacity="0.82">
        <circle cx="712" cy="156" r="2.6" />
        <path d="M712 159 L709 170 M712 159 L715 170 M709 162 L715 162" stroke="#2c3e55" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="766" cy="160" r="2.5" />
        <path d="M766 163 L763 174 M766 163 L769 174" stroke="#3c4c42" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="808" cy="161" r="2.5" />
        <path d="M808 164 L805 175 M808 164 L811 175" stroke="#b06b34" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="852" cy="156" r="2.6" />
        <path d="M852 159 L849 170 M852 159 L855 170" stroke="#2c493a" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Hexagonal emerald-and-gold "Academic Excellence" crest badge on the right edge of the banner. */
function ExcellenceBadge({ label }: { label: string }) {
  const words = label.split(" ");
  return (
    <div className="relative z-10 mr-5 hidden flex-none items-center justify-center md:flex lg:mr-8">
      <div className="relative flex h-[118px] w-[108px] flex-col items-center justify-center">
        <svg viewBox="0 0 110 120" className="absolute inset-0 h-full w-full drop-shadow-[0_12px_22px_rgba(0,0,0,0.35)]" aria-hidden="true">
          <defs>
            <linearGradient id="badge-border" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f5de9a" />
              <stop offset="0.5" stopColor="#c99639" />
              <stop offset="1" stopColor="#f2d588" />
            </linearGradient>
            <linearGradient id="badge-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1b593c" />
              <stop offset="1" stopColor="#0d3020" />
            </linearGradient>
          </defs>
          <path
            d="M55 4 L102 28 V84 L55 114 L8 84 V28 Z"
            fill="url(#badge-bg)"
            stroke="url(#badge-border)"
            strokeWidth="5"
          />
          <path
            d="M55 12 L94 32 V80 L55 105 L16 80 V32 Z"
            fill="none"
            stroke="#f5de9a"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          {/* Trophy */}
          <g transform="translate(41 20)" fill="#f0c869">
            <path d="M5 4 H23 V12 C23 17 19 21 14 21 C9 21 5 17 5 12 Z" />
            <path d="M5 6 H1 V10 C1 13 3 15 5 15" fill="none" stroke="#f0c869" strokeWidth="2.2" />
            <path d="M23 6 H27 V10 C27 13 25 15 23 15" fill="none" stroke="#f0c869" strokeWidth="2.2" />
            <rect x="12" y="21" width="4" height="5" />
            <rect x="8" y="26" width="12" height="3" rx="1" />
          </g>
        </svg>
        <div className="relative mt-8 text-center">
          <p className="font-sans text-[0.76rem] leading-[1.15] font-bold text-[#f7ecc8]">
            {words.map((w) => (
              <span key={w} className="block">
                {w}
              </span>
            ))}
          </p>
          <p className="mt-1 text-[0.65rem] tracking-[0.14em] text-[#f0c869]" aria-hidden="true">
            ★★★★★
          </p>
        </div>
      </div>
    </div>
  );
}

/** Wide welcome banner for the top of a dashboard: greeting, actions, campus scene and badge. */
export function WelcomeBanner({
  title,
  subtitle,
  badge = "Academic Excellence",
  actions,
  eyebrow,
}: {
  title: string;
  subtitle: string;
  /** A small line above the greeting, usually today's date. */
  eyebrow?: string;
  badge?: string;
  actions?: ReactNode;
}) {
  return (
    <section
      className="relative mb-5 flex min-h-[168px] items-center justify-between overflow-hidden rounded-[22px] shadow-[0_14px_34px_-18px_rgba(11,45,31,0.45)]"
      style={{
        background: "linear-gradient(96deg, #0b462d 0%, #156241 44%, #828e48 76%, #d99b3d 100%)",
      }}
    >
      <CampusScene />
      {/* Dark emerald wash behind the text ensures crisp contrast across widths. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(9,56,36,0.92)_0%,rgba(14,72,47,0.82)_42%,rgba(14,72,47,0.18)_70%,transparent_100%)]"
      />
      <div className="relative z-10 flex max-w-[38rem] flex-col justify-center gap-1.5 px-6 py-6 lg:px-8">
        <h1 className="font-sans text-[clamp(1.65rem,3vw,2.15rem)] leading-tight font-bold tracking-tight text-white">
          {title}
        </h1>
        <p className="max-w-[46ch] text-[0.9rem] text-white/85">{subtitle}</p>
        {eyebrow ? (
          <p className="mt-1.5 text-[0.7rem] font-semibold tracking-[0.12em] text-white/75 uppercase">
            {eyebrow}
          </p>
        ) : null}
        {actions ? <div className="mt-3 flex flex-wrap gap-2.5">{actions}</div> : null}
      </div>
      <ExcellenceBadge label={badge} />
    </section>
  );
}

/** "Good morning", "Good afternoon" or "Good evening" for the hour of the day. */
export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
