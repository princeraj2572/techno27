// Side-view electric train for the /schedule page: engine in front (it runs left to right), three coaches,
// bogies with spoked wheels, rail on sleepers and ballast. Motion: `.train-run` in globals.css (parked in view for reduced motion).

const COACH_W = 260;
const ENGINE_W = 230;
const GAP = 10; // coupler gap

function Wheel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 104)`}>
      <circle r="11" fill="#1b1b1b" stroke="#000" strokeWidth="2" />
      <circle r="7" fill="#5b5b5b" />
      <path d="M-7 0H7M0-7V7M-5-5L5 5M-5 5L5-5" stroke="#2a2a2a" strokeWidth="1.5" />
      <circle r="2.2" fill="#c9c9c9" />
    </g>
  );
}

function Bogie({ x }: { x: number }) {
  // two wheels under a frame, with a little spring between them
  return (
    <g>
      <rect x={x - 26} y="92" width="52" height="7" rx="2" fill="#2b2b2b" />
      <path d={`M${x - 5} 93l3 5l3-5l3 5`} stroke="#777" strokeWidth="1.5" fill="none" />
      <Wheel x={x - 15} />
      <Wheel x={x + 15} />
    </g>
  );
}

function Coach({ x, n, label }: { x: number; n: number; label?: string }) {
  const w = COACH_W;
  return (
    <g transform={`translate(${x} 0)`}>
      {/* roof */}
      <rect x="4" y="20" width={w - 8} height="10" rx="5" fill="#5a1414" stroke="#000" strokeWidth="2" />
      {/* body */}
      <rect x="0" y="27" width={w} height="62" rx="6" fill="#7a1c1c" stroke="#000" strokeWidth="2.5" />
      {/* cream window band and stripe */}
      <rect x="2" y="37" width={w - 4} height="24" fill="#f3e3c3" />
      <rect x="2" y="72" width={w - 4} height="4" fill="#f5c928" />
      {/* doors at both ends */}
      {[10, w - 32].map((dx) => (
        <g key={dx}>
          <rect x={dx} y="34" width="22" height="52" rx="2" fill="#6a1616" stroke="#000" strokeWidth="1.5" />
          <rect x={dx + 5} y="40" width="12" height="16" rx="2" fill="#1a2a44" stroke="#000" strokeWidth="1" />
          <circle cx={dx + 18} cy="64" r="1.5" fill="#f5c928" />
        </g>
      ))}
      {/* windows */}
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={44 + i * 25} y="41" width="18" height="16" rx="2.5" fill="#1a2a44" stroke="#000" strokeWidth="1.2" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={`g${i}`} x={46 + i * 25} y="43" width="6" height="12" rx="1" fill="#ffffff" opacity=".18" />
      ))}
      <text x={w / 2} y="85" textAnchor="middle" fontSize="7.5" fontWeight="700" letterSpacing="1.5" fill="#f3e3c3" fontFamily="system-ui, sans-serif">
        {label ?? `TA${27 + n}`}
      </text>
      <Bogie x={48} />
      <Bogie x={w - 48} />
    </g>
  );
}

function Engine({ x }: { x: number }) {
  const w = ENGINE_W;
  return (
    <g transform={`translate(${x} 0)`}>
      {/* overhead pantograph */}
      <path d="M70 20l18-14l18 14M84 6h8" stroke="#1b1b1b" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
      <rect x="62" y="18" width="52" height="4" rx="1" fill="#3a3a3a" />
      {/* roof gear */}
      <rect x="20" y="20" width={w - 70} height="9" rx="4" fill="#8f1020" stroke="#000" strokeWidth="2" />
      {/* body with a sloped nose at the front (right) */}
      <path d={`M0 27H${w - 42}L${w - 6} 52V86a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4Z`} fill="#c8102e" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
      {/* white livery stripes */}
      <rect x="2" y="60" width={w - 10} height="6" fill="#ffffff" />
      <rect x="2" y="70" width={w - 10} height="3" fill="#f5c928" />
      {/* cab window + side windows */}
      <path d={`M${w - 46} 33H${w - 30}L${w - 14} 50H${w - 46}Z`} fill="#1a2a44" stroke="#000" strokeWidth="1.5" />
      {[16, 44, 72].map((wx) => <rect key={wx} x={wx} y="35" width="20" height="16" rx="2" fill="#1a2a44" stroke="#000" strokeWidth="1.2" />)}
      {/* cab door */}
      <rect x={w - 80} y="33" width="20" height="50" rx="2" fill="#a30d25" stroke="#000" strokeWidth="1.5" />
      {/* headlight with a soft beam */}
      <circle cx={w - 10} cy="58" r="4" fill="#fff6b0" stroke="#000" strokeWidth="1.2" />
      <path d={`M${w - 6} 55L${w + 40} 46V70L${w - 6} 61Z`} fill="#fff6b0" opacity=".35" />
      <text x="70" y="83" textAnchor="middle" fontSize="8" fontWeight="800" letterSpacing="2" fill="#ffffff" fontFamily="system-ui, sans-serif">TECHNO 27</text>
      {/* cow-catcher */}
      <path d={`M${w - 14} 86L${w - 2} 98H${w - 30}V86Z`} fill="#2b2b2b" />
      <Bogie x={52} />
      <Bogie x={w - 64} />
    </g>
  );
}

export function TrainStrip() {
  const coaches = 3;
  const total = coaches * (COACH_W + GAP) + ENGINE_W;
  return (
    <div aria-hidden className="relative h-40 overflow-hidden border-y-2 border-black bg-[#7a0014]">
      {/* overhead catenary wire */}
      <div className="absolute inset-x-0 top-[22px] h-[2px] bg-black/70" />
      <div className="train-run absolute bottom-[26px] left-0">
        <svg width={total + 60} height="118" viewBox={`0 0 ${total + 60} 118`} className="block">
          {Array.from({ length: coaches }, (_, i) => (
            <g key={i}>
              <Coach x={i * (COACH_W + GAP)} n={i + 1} label={i === 0 ? "TECHNO EXPRESS" : undefined} />
              {/* coupler to the next car */}
              <rect x={i * (COACH_W + GAP) + COACH_W - 2} y="78" width={GAP + 4} height="5" fill="#1b1b1b" />
            </g>
          ))}
          <Engine x={coaches * (COACH_W + GAP)} />
        </svg>
      </div>
      {/* rail on sleepers over ballast */}
      <div className="absolute inset-x-0 bottom-[22px] h-[6px] border-y border-black bg-gradient-to-b from-[#d9d9d9] to-[#7a7a7a]" />
      <div className="absolute inset-x-0 bottom-[12px] h-[10px]" style={{ background: "repeating-linear-gradient(90deg,#4a2c1a 0 26px,transparent 26px 40px)" }} />
      <div className="absolute inset-x-0 bottom-0 h-[14px] border-t-2 border-black" style={{ background: "radial-gradient(circle at 3px 3px,#8a8178 1.4px,transparent 1.6px) 0 0/7px 7px,#5b4636" }} />
    </div>
  );
}
