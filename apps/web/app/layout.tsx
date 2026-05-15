import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Collab Live — Real-time Music Collaboration",
  description: "Play music together with anyone in the world, in real-time.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
