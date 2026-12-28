import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// The address comes from the running server, not from the machine that built it.
export const dynamic = "force-dynamic";

/** Player pages need a sign-in, so there is nothing there for a search engine to read. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/player/", "/account", "/progress", "/welcome", "/signin"] },
    sitemap: new URL("/sitemap.xml", siteUrl()).href,
  };
}
