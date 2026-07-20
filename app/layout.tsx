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
