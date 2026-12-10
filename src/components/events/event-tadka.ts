import type { CastName } from "@/components/home/side-cast";

// Desi tadka per event: the event's state greeting (as on its culture art), an original filmy one-liner,
// and which character from the cast stands beside its hero on wide screens.
export const EVENT_TADKA: Record<string, { greeting: string; line: string; cast: CastName }> = {
  "game-paradise": { greeting: "Namaskara!", line: "Game on, guru — agla level khul gaya", cast: "thug" },
  kalakriti: { greeting: "Pranam!", line: "Kala ka jaadu, rangon ka dhamaka", cast: "dancer" },
  robovation: { greeting: "Juhar!", line: "Metal ka dil, desi ka josh", cast: "robot" },
  masterchef: { greeting: "Namaskaram!", line: "Masala tez, muqabla aur bhi tez", cast: "chef" },
  antaragni: { greeting: "Kem cho!", line: "Dhol, dandiya aur full drama", cast: "dancer" },
  ideathon: { greeting: "Padharo mhare des!", line: "Ek idea, aur poora khel palat jaaye", cast: "nani" },
  "beat-battle": { greeting: "Sat Sri Akal!", line: "Balle balle — beat pe sab hilenge", cast: "singer" },
  techlab: { greeting: "Vanakkam!", line: "Aaj lab mein machine bhi naachegi", cast: "robot" },
  "startup-business-plan": { greeting: "Namaskar mandali!", line: "Pitch karo, dhamaka karo", cast: "thug" },
  "riwayat-fashion-show": { greeting: "Adaab!", line: "Ramp pe nawabi andaaz", cast: "saas" },
  roadies: { greeting: "Ram Ram ji!", line: "Kichad, cheekh aur jeet", cast: "uncle" },
  "voice-of-youth": { greeting: "Kaise ho, bhai log!", line: "Bolo, toh poori Dilli sune", cast: "aunty" },
  "business-quiz": { greeting: "Namaskaram!", line: "Dimaag lagao — sawaal tez hai", cast: "nani" },
  "retail-sale-visual-merchandise": { greeting: "Aao ji, aao!", line: "Dukaan sajao, dil churao", cast: "aunty" },
  codigo: { greeting: "Nomoskar!", line: "Code chalega, chai ke saath", cast: "thug" },
  designathon: { greeting: "Jai Johar!", line: "Design mein desi tadka", cast: "nani" },
};
