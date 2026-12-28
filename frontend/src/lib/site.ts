export const REPOSITORY_URL = "https://github.com/UdayRajSahai2/Caissa";
export const ISSUES_URL = `${REPOSITORY_URL}/issues/new`;

/** The public address of this site, for absolute links. Auth.js already needs NEXTAUTH_URL in production. */
export function siteUrl(): URL {
  return new URL(process.env.NEXTAUTH_URL ?? "http://localhost:3000");
}

/**
 * Whether a request's Origin header names this site. Compared with the configured address: behind an HTTPS
 * proxy, Next.js only knows its own inner address (such as http://localhost:3000), never the public one.
 */
export function isThisSite(origin: string | null): boolean {
  return origin === siteUrl().origin;
}
