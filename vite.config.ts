import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { site } from "./src/config/site";

/**
 * Fills %SITE_*% placeholders in index.html from src/config/site.ts so brand
 * and contact details live in one file.
 */
function siteHtml(): Plugin {
  const values: Record<string, string> = {
    SITE_NAME: site.name,
    SITE_URL: site.url,
    SITE_HOST: new URL(site.url).host.replace(/^www\./, ""),
    SITE_PHONE: site.phone,
    SITE_EMAIL: site.email,
    SITE_WHATSAPP_URL: site.whatsappHref(),
  };
  return {
    name: "site-html",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.replace(/%(SITE_[A-Z_]+)%/g, (match, key: string) => values[key] ?? match),
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [siteHtml(), react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
