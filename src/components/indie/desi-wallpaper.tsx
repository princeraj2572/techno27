// Chaotic desi collage wallpaper (film reels, radios, tickets, marigolds, truck art) under a dark veil,
// so gold and cream text on top stays readable. Use as a Band overlay or as the first child of a relative section.
export function DesiWallpaper({ veil = 0.78 }: { veil?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0" style={{ backgroundImage: "url(/images/home/desi-wallpaper.webp)", backgroundSize: "520px 520px" }} />
      <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, rgba(90,0,16,${veil}) 0%, rgba(27,15,74,${veil}) 100%)` }} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,.45))]" />
    </div>
  );
}
