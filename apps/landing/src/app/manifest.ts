import { displayName } from "@repo/identity";
import { BRAND_PAPER } from "@repo/ui/lib/brand";
import type { MetadataRoute } from "next";

import { DESCRIPTION } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: BRAND_PAPER,
    description: DESCRIPTION,
    display: "browser",
    icons: [{ sizes: "any", src: "/icon", type: "image/svg+xml" }],
    name: displayName,
    short_name: displayName,
    start_url: "/",
    theme_color: BRAND_PAPER,
  };
}
