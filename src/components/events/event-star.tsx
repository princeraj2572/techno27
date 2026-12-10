import Image from "next/image";

// Each event's own "savage" character: a transparent cut-out in the event's theme colours and its state's dress.
// Files live in public/images/events/chars/<slug>.webp (all ~1100px tall).
const STARS = new Set([
  "antaragni", "beat-battle", "business-quiz", "codigo", "designathon", "game-paradise", "ideathon", "kalakriti",
  "masterchef", "retail-sale-visual-merchandise", "riwayat-fashion-show", "roadies", "robovation",
  "startup-business-plan", "techlab", "voice-of-youth",
]);
export const hasStar = (slug: string) => STARS.has(slug);

// Each character's own savage dialogues (original): one in the hero, one beside the Join ticket.
export const STAR_LINES: Record<string, { hero: string; join: string }> = {
  ideathon: { hero: "Idea meri, credit bhi meri.", join: "Bulb jala? Toh register kar." },
  designathon: { hero: "Comic Sans? Seriously?", join: "Kerning theek kar, phir aana." },
  "business-quiz": { hero: "Galat jawab! Agla!", join: "Buzzer dabane ki himmat hai?" },
  "startup-business-plan": { hero: "Valuation? Ek crore. Kal tak.", join: "Pitch kar, ya PPT bana ke so ja." },
  "voice-of-youth": { hero: "Mic mera, mudda mera.", join: "Bolne ka dum hai? Stage pe aa." },
  "retail-sale-visual-merchandise": { hero: "Itne mein nahi milega, beta.", join: "Dukaan saja, ya ghar ja." },
  "game-paradise": { hero: "GG. Easy. Next.", join: "Noob ho? Phir bhi aa ja." },
  antaragni: { hero: "Ek round aur? Thak gaye?", join: "Taal mila sako toh milao." },
  "beat-battle": { hero: "Beat drop hoga, tu bhi.", join: "Speaker tod, sabko hila." },
  codigo: { hero: "Bug? Mere code mein? Kabhi nahi.", join: "Compile ho jaye toh milna." },
  kalakriti: { hero: "Yeh abstract hai, tum nahi samjhoge.", join: "Brush utha, drama bana." },
  masterchef: { hero: "Namak kam? Himmat kaise hui?", join: "Tadka laga, ya kitchen chhod." },
  "riwayat-fashion-show": { hero: "Lehenga bhaari, attitude usse bhi.", join: "Ramp pe aa, warna audience mein baith." },
  roadies: { hero: "Keechad? Yeh toh makeup hai.", join: "Trail pe milte hain, darpok." },
  robovation: { hero: "Mera bot, tera game over.", join: "Bot bana, ya bot ban ja." },
  techlab: { hero: "Dhuan nikla? Matlab chal raha hai.", join: "Solder kar, ya sorry bol." },
};

function Bubble({ text, ink, className = "" }: { text: string; ink: string; className?: string }) {
  return (
    <p className={`absolute left-1/2 z-10 w-max max-w-[13rem] -translate-x-1/2 -rotate-3 border-2 border-black bg-white px-3 py-1.5 text-center text-sm font-extrabold uppercase leading-tight shadow-[3px_3px_0_0_#000] ${className}`} style={{ color: ink }}>
      “{text}”
      <span aria-hidden className="absolute -bottom-[9px] left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-black bg-white" />
    </p>
  );
}
const src = (slug: string) => `/images/events/chars/${slug}.webp`;

// Hero: stands in the middle, in the gap between the text column and the stamp, leaning on the stamp's left edge.
// Rendered inside the stamp wrapper; laptops and up only (on narrower screens the hero stacks and there is no gap).
export function HeroStar({ slug, ink }: { slug: string; ink: string }) {
  const line = STAR_LINES[slug]?.hero;
  return (
    <div aria-hidden className="pointer-events-none absolute -bottom-6 right-[calc(100%-2.5rem)] z-20 hidden w-44 lg:block xl:w-52">
      {line && <Bubble text={line} ink={ink} className="-top-16" />}
      <Image src={src(slug)} alt="" width={730} height={1100} sizes="208px" className="h-auto w-full drop-shadow-[6px_6px_0_rgba(0,0,0,.35)]" />
    </div>
  );
}

// Join section: the character next to the ticket with a speech bubble. Shows on every screen size.
export function JoinStar({ slug, ink }: { slug: string; ink: string }) {
  const line = STAR_LINES[slug]?.join;
  return (
    <div className="relative mx-auto w-40 shrink-0 sm:mx-0 sm:w-56">
      {line && <Bubble text={line} ink={ink} className="-top-3 sm:-top-6" />}
      <Image src={src(slug)} alt="" width={730} height={1100} sizes="(min-width: 640px) 224px, 160px" className="h-auto w-full pt-10 drop-shadow-[6px_6px_0_rgba(0,0,0,.4)]" />
    </div>
  );
}
