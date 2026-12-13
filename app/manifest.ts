import type { MetadataRoute } from "next";
import { brandConfig } from "@/config/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${brandConfig.name} In-store Kiosk`,
    short_name: brandConfig.name,
    description: "Landscape-only in-store kiosk experience.",
    start_url: brandConfig.kioskPath,
    display: "standalone",
    background_color: "#f5f5f7",
    theme_color: "#f5f5f7",
    orientation: "landscape",
  };
}
