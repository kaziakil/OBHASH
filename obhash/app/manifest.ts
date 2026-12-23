import type { MetadataRoute } from "next";
import { site } from "@/lib/seo";

// Lets people add OBHASH to their home screen. iPhones and iPads show reminders only then.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name, short_name: "OBHASH", description: site.description,
    start_url: "/dashboard", display: "standalone", background_color: "#ffffff", theme_color: "#ffffff",
    icons: [192, 512].map((n) => ({ src: `/brand/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
  };
}
