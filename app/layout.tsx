
import type { Metadata } from "next";
import "./globals.css";
import ServiceWorkerRegister from "./sw-register";

export const metadata: Metadata = {
  title: "NIZADSPACE AI",
  description:
    "A tua inteligência artificial. Aprende, cria e transforma ideias.",
  applicationName: "NIZADSPACE AI",
  manifest: "/manifest.webmanifest",
  themeColor: "#08080b",
  appleWebApp: {
    capable: true,
    title: "NIZADSPACE AI",
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt">
      <body>
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
