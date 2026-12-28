import type { MetadataRoute } from "next";
import { allLessons } from "@/lib/learn";
import { siteUrl } from "@/lib/site";

// The address comes from the running server, not from the machine that built it.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/learn", ...allLessons().map((lesson) => `/learn/${lesson.slug}`), "/accessibility", "/privacy"];
  return paths.map((path) => ({ url: new URL(path, siteUrl()).href }));
}
