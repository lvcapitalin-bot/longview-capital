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
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "Perplexity-User",
          "ClaudeBot",
          "anthropic-ai",
          "Applebot",
          "Applebot-Extended",
        ],
        allow: "/",
        disallow: ["/api/", "/pms-preview", "/properties/admin", "/properties/admin.html"],
      },
    ],
    sitemap: "https://www.lvcapital.in/sitemap.xml",
  };
}
