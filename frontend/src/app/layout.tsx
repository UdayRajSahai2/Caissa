import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Atkinson_Hyperlegible_Next, Lexend } from "next/font/google";
import { AuthProvider } from "@/components/auth-provider";
import { ServiceWorker } from "@/components/service-worker";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { siteUrl } from "@/lib/site";
import { themeInitScript } from "@/lib/theme";
import { messages } from "@/messages/en";
import "./globals.css";

const lexend = Lexend({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-lexend",
  display: "swap",
});

const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-atkinson",
  display: "swap",
});

/** The browser bar matches the header (--field) in each theme. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf7ec" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0c14" },
  ],
};

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  openGraph: { siteName: "Caissa", type: "website", images: ["/icon-512.png"] },
  title: {
    default: "Caissa — See where your games are really lost",
    template: "%s — Caissa",
  },
  description: messages.homeLead,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // The CSP nonce from middleware.ts; without it the browser refuses the inline theme script.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" className={`${lexend.variable} ${atkinson.variable}`} suppressHydrationWarning>
      <head>
        {/* Browsers hide a nonce from the DOM once the script runs, so the client always reads it as empty. */}
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          {messages.skip}
        </a>
        <AuthProvider>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
        </AuthProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
