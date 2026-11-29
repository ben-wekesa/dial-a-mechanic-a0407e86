/**
 * Per-route document metadata. Called once in App with the current pathname.
 *
 * - Public routes (PUBLIC_SEO below: "/", "/request", "/login") get the
 *   marketing title, description, keywords, canonical, OG and Twitter tags.
 * - Every other route is an app page: title "{Page} · Dial-a-Mechanic" (page
 *   name from src/config/navigation.ts) and robots "noindex, nofollow".
 */
import { useEffect } from 'react';
import { site } from '@/config/site';
import { appNavigation, isNavItemActive } from '@/config/navigation';

interface SEOConfig {
  title: string;
  description: string;
  keywords?: string;
  canonicalPath?: string;
  ogType?: string;
}

const BASE_URL = site.url;

// Keep keywords and descriptions factual: no response times, ratings or
// claims we cannot back up (REVAMP_SPEC.md "Owner decisions").
const KEYWORDS = [
  'mobile mechanic Nairobi',
  'mechanic near me',
  'mechanic near me Nairobi',
  'car repair Nairobi',
  'roadside assistance Nairobi',
  'emergency mechanic Nairobi',
  'car breakdown Nairobi',
  'car service at home Nairobi',
  'mechanic Westlands',
  'mechanic Kilimani',
  'mechanic Karen',
  'mechanic Embakasi',
  'dial a mechanic',
  'fundi wa gari Nairobi',
].join(', ');

const PUBLIC_SEO: Record<string, SEOConfig> = {
  '/': {
    title: `Mobile Mechanic in Nairobi | ${site.name}`,
    description: `${site.name} sends a mobile mechanic to you in Nairobi, 24/7. Request online, follow your mechanic live and pay by M-Pesa. Call ${site.phone}.`,
    keywords: KEYWORDS,
    ogType: 'website',
  },
  '/request': {
    title: `Request a Mechanic in Nairobi | ${site.name}`,
    description: `Request a mobile mechanic in Nairobi: emergency rescue, repair at home or a normal service. Book online or call ${site.phone}.`,
    keywords: `request a mechanic Nairobi, book a mechanic Nairobi, emergency mechanic Nairobi, ${KEYWORDS}`,
    canonicalPath: '/request',
    ogType: 'website',
  },
  '/login': {
    title: `Log in | ${site.name}`,
    description: `Log in to your ${site.name} account to request a mechanic, follow your orders and pay.`,
    canonicalPath: '/login',
    ogType: 'website',
  },
};

export const isPublicRoute = (path: string) => path in PUBLIC_SEO;

/** "{Page} · Dial-a-Mechanic" for app routes. */
export function appPageTitle(path: string): string {
  const items = Object.values(appNavigation).flat();
  const match =
    items.find((item) => item.href === path) ?? items.find((item) => isNavItemActive(item, path));
  const page = match?.label ?? 'Page not found';
  return `${page} · ${site.name}`;
}

const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

function setMeta(selector: string, content: string) {
  document.querySelector(selector)?.setAttribute('content', content);
}

export function useSEO(path: string) {
  useEffect(() => {
    const config = PUBLIC_SEO[path];

    if (!config) {
      document.title = appPageTitle(path);
      setMeta('meta[name="robots"]', NOINDEX_ROBOTS);
      setMeta('meta[name="googlebot"]', NOINDEX_ROBOTS);
      setMeta('meta[name="bingbot"]', NOINDEX_ROBOTS);
      return;
    }

    const url = `${BASE_URL}${config.canonicalPath || path}`;

    document.title = config.title;
    setMeta('meta[name="robots"]', INDEX_ROBOTS);
    setMeta('meta[name="googlebot"]', 'index, follow, max-image-preview:large');
    setMeta('meta[name="bingbot"]', 'index, follow');
    setMeta('meta[name="description"]', config.description);
    if (config.keywords) setMeta('meta[name="keywords"]', config.keywords);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);

    setMeta('meta[property="og:title"]', config.title);
    setMeta('meta[property="og:description"]', config.description);
    setMeta('meta[property="og:type"]', config.ogType || 'website');
    setMeta('meta[property="og:url"]', url);

    setMeta('meta[name="twitter:title"]', config.title);
    setMeta('meta[name="twitter:description"]', config.description);
    setMeta('meta[name="twitter:url"]', url);
  }, [path]);
}

export default useSEO;
