import type { ReactNode } from "react";
import "./globals.css";
import { SiteShell } from "@/src/components/site-shell";

export const metadata = {
  title: {
    default: "Miris Mikroabenteuer",
    template: "%s | Miris Mikroabenteuer",
  },
  description:
    "Ruhige, geprüfte Mikroabenteuer für Eltern und andere erwachsene Bezugspersonen mit Kindern von 2 bis 6 Jahren.",
  openGraph: {
    type: "website",
    locale: "de_DE",
    title: "Miris Mikroabenteuer",
    description:
      "Kleine gemeinsame Ideen, passend zu Zeit, Budget, Ort und eurer Energie im Moment.",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Papiercollage mit Sonne, Aktivitätskarten, Blatt und Entdeckerpfad",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Miris Mikroabenteuer",
    description:
      "Kleine gemeinsame Ideen für erwachsene Bezugspersonen mit Kindern von 2 bis 6 Jahren.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="de-DE">
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
