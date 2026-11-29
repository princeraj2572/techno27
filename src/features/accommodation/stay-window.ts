// When participants can stay: from two days before the fest (16–18 Feb 2027) to two days after, India time.
// Used by the accommodation form (date picker limits) and the server (the real check).
export const STAY_FROM = "2027-02-14T00:00";
export const STAY_TO = "2027-02-20T23:59";
const FROM = new Date(`${STAY_FROM}:00+05:30`);
const TO = new Date(`${STAY_TO}:59+05:30`);

/** An error message if these stay dates aren't allowed, else null. */
export function stayDatesProblem(arrival: Date, departure: Date): string | null {
  if (Number.isNaN(arrival.getTime()) || Number.isNaN(departure.getTime())) return "Enter your arrival and departure dates.";
  if (arrival < FROM || departure > TO) return "Stay dates must be between 14 and 20 February 2027.";
  if (departure <= arrival) return "Departure must be after arrival.";
  return null;
}
