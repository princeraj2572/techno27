import type { CSSProperties } from "react";

// Each event's Rules and Lineup are drawn as the event's own object, chosen from what the event is:
// a cooking contest gets a recipe card and a menu, a coding contest a terminal, a beat battle a cassette
// tracklist, a trail race checkpoints, a fashion show a ramp… Colours always come from the event theme.
type Theme = { ink: string; soft: string; accent: string; accentInk: string; accent2: string; card: string; cardInk: string };
type RulesKind = "recipe" | "terminal" | "tracklist" | "quiz" | "checkpoints" | "blueprint" | "plain";
type LineupKind = "menu" | "marquee" | "gallery" | "spec" | "ramp" | "plain";

export const EVENT_FORMAT: Record<string, { about: string; rulesTitle: string; rules: RulesKind; lineupTitle: string; lineup: LineupKind }> = {
  antaragni: { about: "The stage", rulesTitle: "Backstage rules", rules: "checkpoints", lineupTitle: "Tonight on stage", lineup: "marquee" },
  "beat-battle": { about: "The battle", rulesTitle: "The tracklist", rules: "tracklist", lineupTitle: "On the decks", lineup: "marquee" },
  "business-quiz": { about: "The quiz", rulesTitle: "Quiz rules", rules: "quiz", lineupTitle: "The rounds", lineup: "spec" },
  codigo: { about: "README", rulesTitle: "rules.txt", rules: "terminal", lineupTitle: "Problem set", lineup: "spec" },
  designathon: { about: "The brief", rulesTitle: "Design brief", rules: "blueprint", lineupTitle: "The briefs", lineup: "gallery" },
  "game-paradise": { about: "The game", rulesTitle: "Game rules", rules: "checkpoints", lineupTitle: "Choose your game", lineup: "spec" },
  ideathon: { about: "The idea", rulesTitle: "The idea checklist", rules: "blueprint", lineupTitle: "Problem statements", lineup: "spec" },
  kalakriti: { about: "The studio", rulesTitle: "Studio rules", rules: "plain", lineupTitle: "On the walls", lineup: "gallery" },
  masterchef: { about: "The dish", rulesTitle: "Recipe for the round", rules: "recipe", lineupTitle: "On the menu", lineup: "menu" },
  "retail-sale-visual-merchandise": { about: "The bazaar", rulesTitle: "Stall rules", rules: "quiz", lineupTitle: "The stalls", lineup: "spec" },
  "riwayat-fashion-show": { about: "The show", rulesTitle: "Ramp rules", rules: "plain", lineupTitle: "On the ramp", lineup: "ramp" },
  roadies: { about: "The trail", rulesTitle: "The trail", rules: "checkpoints", lineupTitle: "The tasks", lineup: "spec" },
  robovation: { about: "The arena", rulesTitle: "Bot rulebook", rules: "blueprint", lineupTitle: "The arenas", lineup: "spec" },
  "startup-business-plan": { about: "The pitch", rulesTitle: "Pitch checklist", rules: "quiz", lineupTitle: "The rounds", lineup: "spec" },
  techlab: { about: "The lab", rulesTitle: "Lab protocol", rules: "blueprint", lineupTitle: "Lab tracks", lineup: "spec" },
  "voice-of-youth": { about: "The motion", rulesTitle: "Order, order!", rules: "quiz", lineupTitle: "The rounds", lineup: "spec" },
};

const two = (i: number) => String(i + 1).padStart(2, "0");

export function RulesBlock({ kind, rules, t }: { kind: RulesKind; rules: string[]; t: Theme }) {
  const card: CSSProperties = { background: t.card, color: t.cardInk, border: `2px solid ${t.accent2}`, boxShadow: `5px 5px 0 ${t.accent2}` };

  if (kind === "terminal") {
    return (
      <div className="overflow-hidden rounded-md border-2 border-black bg-[#0d1117] font-mono text-[#c9f7c9] shadow-[5px_5px_0_0_#000]">
        <div className="flex items-center gap-1.5 border-b border-white/10 bg-[#161b22] px-3 py-2">
          {["#ff5f56", "#ffbd2e", "#27c93f"].map((c) => <span key={c} className="h-3 w-3 rounded-full" style={{ background: c }} />)}
          <span className="ml-2 text-xs text-white/50">~/codigo $ cat rules.txt</span>
        </div>
        <ol className="space-y-2 p-4 text-sm leading-relaxed sm:text-base">
          {rules.map((r, i) => (
            <li key={r} className="flex gap-3"><span className="shrink-0 text-[#7ee787]">{two(i)}</span><span>{r}</span></li>
          ))}
          <li className="text-[#7ee787]">$ <span className="inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-[#7ee787] motion-reduce:animate-none" /></li>
        </ol>
      </div>
    );
  }

  if (kind === "recipe") {
    return (
      <div className="relative border-2 border-black bg-[#fdf6e3] p-5 text-[#3a1a08] shadow-[5px_5px_0_0_#000]" style={{ backgroundImage: "repeating-linear-gradient(transparent 0 31px, rgba(161,0,26,.18) 31px 32px)" }}>
        <p className="mb-3 border-b-2 border-dashed border-[#a1001a]/40 pb-2 text-xs font-extrabold uppercase tracking-[0.3em] text-[#a1001a]">Method · serves the judges</p>
        <ol className="space-y-2">
          {rules.map((r, i) => (
            <li key={r} className="flex gap-3 text-base leading-snug sm:text-lg"><span className="shrink-0 font-extrabold text-[#a1001a]">Step {i + 1}.</span><span>{r}</span></li>
          ))}
        </ol>
      </div>
    );
  }

  if (kind === "tracklist") {
    return (
      <div className="border-2 border-black p-4 shadow-[5px_5px_0_0_#000]" style={{ background: t.card, color: t.cardInk }}>
        <div className="mb-3 flex items-center gap-3 border-b-2 border-dashed pb-3" style={{ borderColor: `${t.accent}88` }}>
          {/* cassette reels */}
          {[0, 1].map((n) => <span key={n} aria-hidden className="h-8 w-8 rounded-full border-[6px] border-dotted" style={{ borderColor: t.accent }} />)}
          <span className="text-xs font-extrabold uppercase tracking-[0.3em]" style={{ color: t.accent }}>Side A · Rules</span>
        </div>
        <ol className="space-y-2">
          {rules.map((r, i) => (
            <li key={r} className="flex gap-3 text-base leading-snug sm:text-lg"><span className="shrink-0 font-mono font-bold" style={{ color: t.accent }}>Track {two(i)}</span><span>{r}</span></li>
          ))}
        </ol>
      </div>
    );
  }

  if (kind === "quiz") {
    return (
      <ol className="grid gap-3">
        {rules.map((r, i) => (
          <li key={r} className={`flex gap-3 border-2 border-black p-3 shadow-[4px_4px_0_0_#000] ${i % 2 ? "rotate-[0.6deg]" : "-rotate-[0.6deg]"}`} style={{ background: t.card, color: t.cardInk }}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black text-sm font-extrabold" style={{ background: t.accent, color: t.accentInk }}>Q{i + 1}</span>
            <span className="pt-1 text-base leading-snug sm:text-lg">{r}</span>
          </li>
        ))}
      </ol>
    );
  }

  if (kind === "checkpoints") {
    return (
      <ol className="relative space-y-4 border-l-4 border-dashed pl-6" style={{ borderColor: t.accent }}>
        {rules.map((r, i) => (
          <li key={r} className="relative">
            <span aria-hidden className="absolute -left-[38px] top-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-black text-xs font-extrabold" style={{ background: t.accent, color: t.accentInk }}>{i + 1}</span>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.3em]" style={{ color: t.soft }}>Checkpoint {two(i)}</p>
            <p className="text-base leading-snug sm:text-lg">{r}</p>
          </li>
        ))}
      </ol>
    );
  }

  if (kind === "blueprint") {
    return (
      <div className="border-2 border-black p-4 shadow-[5px_5px_0_0_#000]" style={{ background: "#0b2a6b", color: "#e8f1ff", backgroundImage: "linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px)", backgroundSize: "22px 22px" }}>
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.3em] text-[#9cc3ff]">Spec sheet · rev. 2027</p>
        <ol className="space-y-2">
          {rules.map((r, i) => (
            <li key={r} className="flex gap-3 text-base leading-snug sm:text-lg"><span className="shrink-0 font-mono text-[#ffd23a]">[{two(i)}]</span><span>{r}</span></li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <ol className="divide-y-2 divide-dashed" style={card}>
      {rules.map((r, i) => (
        <li key={r} className="flex gap-3 px-4 py-3" style={{ borderColor: `${t.accent2}55` }}>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold" style={{ background: t.accent, color: t.accentInk }}>{i + 1}</span>
          <span className="text-base leading-snug sm:text-lg">{r}</span>
        </li>
      ))}
    </ol>
  );
}

function Info({ text }: { text?: string }) {
  if (!text) return null;
  return text.includes(" · ") ? (
    <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-base leading-snug opacity-80">{text.split(" · ").map((l) => <li key={l}>{l}</li>)}</ul>
  ) : <p className="mt-1 text-base leading-snug opacity-80">{text}</p>;
}

export function LineupBlock({ kind, items, info, t }: { kind: LineupKind; items: string[]; info?: Record<string, string>; t: Theme }) {
  if (kind === "menu") {
    return (
      <div className="mx-auto max-w-3xl border-4 border-double border-black bg-[#fdf6e3] p-6 text-[#3a1a08] shadow-[6px_6px_0_0_#000]">
        <p className="text-center text-xs font-extrabold uppercase tracking-[0.4em] text-[#a1001a]">Aaj ka special · Today&apos;s menu</p>
        <ul className="mt-4 space-y-4">
          {items.map((s) => (
            <li key={s}>
              <p className="flex items-baseline gap-2 text-lg font-extrabold uppercase sm:text-xl">{s}<span aria-hidden className="flex-1 border-b-2 border-dotted border-[#3a1a08]/40" /><span aria-hidden className="text-[#a1001a]">✦</span></p>
              <Info text={info?.[s]} />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (kind === "marquee") {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((s, i) => (
          <div key={s} className="relative border-4 border-black p-4 shadow-[5px_5px_0_0_#000]" style={{ background: t.card, color: t.cardInk }}>
            {/* marquee bulbs */}
            <div aria-hidden className="absolute inset-x-2 -top-2 flex justify-between">{Array.from({ length: 9 }, (_, b) => <span key={b} className="h-3 w-3 rounded-full border border-black" style={{ background: b % 2 ? t.accent : "#fff6c8", boxShadow: `0 0 8px ${t.accent}` }} />)}</div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.3em]" style={{ color: t.soft }}>Act {two(i)}</p>
            <p className="text-lg font-extrabold uppercase leading-tight sm:text-xl">{s}</p>
            <Info text={info?.[s]} />
          </div>
        ))}
      </div>
    );
  }

  if (kind === "gallery") {
    return (
      <div className="grid gap-5 sm:grid-cols-2">
        {items.map((s, i) => (
          <div key={s} className={`border-[10px] p-4 shadow-[6px_6px_0_0_#000] ${i % 2 ? "rotate-1" : "-rotate-1"}`} style={{ borderColor: "#6b3e1e", background: "#fdf6e3", color: "#3a1a08", outline: "2px solid #000" }}>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-[#a1001a]">Exhibit {two(i)}</p>
            <p className="text-lg font-extrabold uppercase leading-tight sm:text-xl">{s}</p>
            <Info text={info?.[s]} />
          </div>
        ))}
      </div>
    );
  }

  if (kind === "ramp") {
    return (
      <div className="relative mx-auto max-w-3xl overflow-hidden border-2 border-black bg-[#120a1f] px-4 pb-6 pt-10 text-[#f5edd8] shadow-[6px_6px_0_0_#000]">
        <div aria-hidden className="absolute inset-x-0 top-0 h-full bg-[radial-gradient(ellipse_at_top,rgba(255,240,200,.25),transparent_60%)]" />
        <ol className="relative mx-auto max-w-md space-y-4" style={{ perspective: "600px" }}>
          {items.map((s, i) => (
            <li key={s} className="border-x-4 border-[#f5c928]/60 bg-[#f5edd8]/5 px-4 py-3 text-center [&_ul]:list-none [&_ul]:pl-0">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-[#f5c928]">Look {two(i)}</p>
              <p className="text-lg font-extrabold uppercase leading-tight sm:text-xl">{s}</p>
              <Info text={info?.[s]} />
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (kind === "spec") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((s, i) => (
          <div key={s} className="border-2 border-black p-4 shadow-[4px_4px_0_0_#000]" style={{ background: t.card, color: t.cardInk }}>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.2em]" style={{ color: t.soft }}>No. {two(i)}</span>
              <span aria-hidden className="h-2 w-10" style={{ background: t.accent }} />
            </div>
            <p className="text-lg font-extrabold uppercase leading-tight sm:text-xl">{s}</p>
            <Info text={info?.[s]} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map((s, i) => (
        <div key={s} className="flex items-start gap-3 px-4 py-3" style={{ background: t.card, color: t.cardInk, border: `2px solid ${t.accent2}`, boxShadow: `5px 5px 0 ${t.accent2}` }}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold" style={{ background: t.accent, color: t.accentInk }}>{two(i)}</span>
          <div className="min-w-0 pt-1.5"><p className="text-lg font-bold uppercase leading-tight sm:text-xl">{s}</p><Info text={info?.[s]} /></div>
        </div>
      ))}
    </div>
  );
}
