import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";
import { SiteShell } from "@/src/components/site-shell";

const SITE_TITLE = "Mikroabenteuer Finder";
const SOCIAL_TITLE = "Mikroabenteuer Finder – kleine Ideen für echte Familientage";
const DESCRIPTION =
  "Geprüfte, datensparsame Mikroabenteuer für Erwachsene mit Kindern von 2 bis 6 Jahren – passend zu Zeit, Ort, Budget und Energie.";
const FALLBACK_HOST = "microactivity-finder.gerri-f-aus-e.chatgpt.site";

function firstHeaderValue(value: string | null) {
  return value?.split(",", 1)[0]?.trim() ?? null;
}

function safeHost(value: string | null) {
  const candidate = firstHeaderValue(value);
  if (!candidate) return FALLBACK_HOST;
  return /^[a-z0-9.-]+(?::\d{1,5})?$/i.test(candidate) ? candidate : FALLBACK_HOST;
}

function requestProtocol(value: string | null, host: string) {
  const candidate = firstHeaderValue(value)?.toLowerCase();
  if (candidate === "http" || candidate === "https") return candidate;
  return host === "localhost" || host.startsWith("localhost:") || host.startsWith("127.0.0.1:")
    ? "http"
    : "https";
}

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = safeHost(
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host"),
  );
  const protocol = requestProtocol(requestHeaders.get("x-forwarded-proto"), host);
  const origin = `${protocol}://${host}`;
  const socialImage = new URL("/og.png", `${origin}/`).toString();

  return {
    title: {
      default: SITE_TITLE,
      template: `%s | ${SITE_TITLE}`,
    },
    description: DESCRIPTION,
    openGraph: {
      type: "website",
      locale: "de_DE",
      siteName: SITE_TITLE,
      url: origin,
      title: SOCIAL_TITLE,
      description: DESCRIPTION,
      images: [
        {
          url: socialImage,
          width: 1200,
          height: 630,
          alt: "Editoriale Papiercollage in Creme, Waldgrün und warmen Naturfarben für den Mikroabenteuer Finder",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: SOCIAL_TITLE,
      description: DESCRIPTION,
      images: [socialImage],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="de-DE">
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
