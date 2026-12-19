import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NIZADSPACE AI",
  description:
    "A tua inteligência artificial. Aprende, cria e transforma ideias.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt">
      <body>{children}</body>
    </html>
  );
}
