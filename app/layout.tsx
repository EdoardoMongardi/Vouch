import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Vouch",
  description: "Your agent goes out into the world for you.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
