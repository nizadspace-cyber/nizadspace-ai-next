
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NIZADSPACE AI",
    short_name: "NIZADSPACE",
    description:
      "A tua inteligência artificial. Aprende, cria e transforma ideias.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#08080b",
    theme_color: "#08080b",
    icons: [
      {
        src: "/file_000000002c5c8211a6594170869d3d5f.png",
        sizes: "any",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
