export const REPOSITORY_URL = "https://github.com/UdayRajSahai2/Caissa";
export const ISSUES_URL = `${REPOSITORY_URL}/issues/new`;

/** The public address of this site, for absolute links. Auth.js already needs NEXTAUTH_URL in production. */
export function siteUrl(): URL {
  return new URL(process.env.NEXTAUTH_URL ?? "http://localhost:3000");
}
