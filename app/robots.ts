import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/+$/, "")
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/pricing", "/guide", "/sign-in", "/sign-up"],
        disallow: ["/api/", "/admin/", "/settings/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
