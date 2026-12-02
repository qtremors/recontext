import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ReConText",
    short_name: "ReConText",
    description: "Capture project ideas with /name and hand them to your agents.",
    start_url: "/inbox",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/recontext.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
    // "Share to ReConText" on Android once the site is installed. It opens a prefilled form;
    // nothing is saved until you press Save, so a crafted link can't add ideas.
    share_target: {
      action: "/share",
      method: "GET",
      params: { title: "title", text: "text", url: "url" },
    },
    shortcuts: [
      { name: "Inbox", url: "/inbox" },
      { name: "Search", url: "/search" },
    ],
  };
}
