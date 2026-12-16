import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/pms-preview", "/properties/admin", "/properties/admin.html"],
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "Google-Extended",
          "GPTBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Applebot",
        ],
        allow: "/",
        disallow: ["/api/", "/pms-preview", "/properties/admin", "/properties/admin.html"],
      },
    ],
    sitemap: "https://www.lvcapital.in/sitemap.xml",
  };
}
