import Image from "next/image";
import { GALLERY } from "@/data/dummy";

// "Last time at …": real photos from earlier editions for the events that have them, as tilted polaroids.
// Captions come from the gallery data when the photo is in it.
const PHOTOS: Record<string, string[]> = {
  antaragni: ["/images/gallery/antaragni-classical.jpg", "/images/gallery/antaragni-dance.jpg", "/images/about/perform-shiva-dance.webp", "/images/about/group-dance.webp"],
  "riwayat-fashion-show": ["/images/gallery/riwayat-finale.jpg", "/images/gallery/runway-2024.jpg", "/images/about/riwayat-fashion-show.webp"],
  robovation: ["/images/about/build-robo-soccer.webp", "/images/about/robo-war.webp"],
  roadies: ["/images/gallery/roadies-riders.jpg", "/images/about/mud-race.webp"],
  techlab: ["/images/gallery/techlab-build.jpg", "/images/gallery/expo-floor-2025.jpg"],
  kalakriti: ["/images/gallery/kalakriti-installation.jpg"],
  "beat-battle": ["/images/gallery/bboy-cypher.jpg"],
  masterchef: ["/images/about/masterchef-prize.webp"],
  codigo: ["/images/about/create-coding-lab.webp"],
};

const TILT = ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3"];

export function EventPhotos({ slug, name, accent }: { slug: string; name: string; accent: string }) {
  const photos = PHOTOS[slug];
  if (!photos?.length) return null;
  return (
    <section className="relative overflow-hidden bg-[#1a0505] px-4 py-12 sm:px-6">
      <div aria-hidden className="absolute inset-0 opacity-20" style={{ backgroundImage: "url(/images/home/desi-wallpaper.webp)", backgroundSize: "420px 420px" }} />
      <div className="relative mx-auto max-w-5xl">
        <p className="text-xs font-bold uppercase tracking-[0.4em]" style={{ color: accent }}>Flashback</p>
        <h2 className="mt-1 text-3xl font-extrabold uppercase text-[#f5edd8] sm:text-5xl">Last time at {name}</h2>
        <div className="mt-8 flex flex-wrap justify-center gap-6 sm:gap-8">
          {photos.map((src, i) => {
            const g = GALLERY.find((x) => x.image === src);
            const caption = g ? `${g.caption} · ${g.year}` : `${name} · 2026`;
            return (
              <figure key={src} className={`w-[44%] bg-[#f5edd8] p-2 pb-3 shadow-[6px_6px_0_0_#000] transition-transform duration-300 hover:rotate-0 hover:-translate-y-1 sm:w-56 ${TILT[i % TILT.length]}`}>
                <div className="relative aspect-[4/5] overflow-hidden">
                  <Image src={src} alt={caption} fill sizes="(min-width: 640px) 224px, 44vw" className="object-cover" />
                </div>
                <figcaption className="mt-2 truncate text-center text-sm font-bold uppercase tracking-wide" style={{ color: "#1a0505" }}>{caption}</figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
