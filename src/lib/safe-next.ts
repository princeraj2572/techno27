// Where to send someone after signup/login (?next=...). Only paths on this site: "//evil.com" or
// "https://evil.com" would turn the login page into an open redirect.
export function safeNext(next: string | null | undefined): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : null;
}
