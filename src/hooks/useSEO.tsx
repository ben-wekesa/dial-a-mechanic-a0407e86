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

// "Near me" focused keywords - these are CRITICAL for local search
const NEAR_ME_KEYWORDS = 'mechanic near me, mobile mechanic near me, car mechanic near me, auto mechanic near me, mechanic near me open now, 24 hour mechanic near me, emergency mechanic near me, roadside assistance near me, car repair near me, auto repair near me, garage near me, car service near me, tire repair near me, battery replacement near me, brake repair near me, oil change near me, car diagnostic near me, towing service near me';

// Core brand and service keywords
const CORE_KEYWORDS = 'call a mechanic, mechanic Nairobi, mobile mechanic Nairobi, nearest garage Nairobi, best garage Nairobi, roadside assistance Nairobi, car repair Nairobi, emergency mechanic Nairobi, auto repair Nairobi, vehicle breakdown Nairobi, 24/7 mechanic Nairobi, car service Nairobi, mechanic near me Nairobi, mobile auto repair Nairobi, emergency car repair Nairobi, best mechanic Nairobi, affordable mechanic Nairobi, trusted mechanics Nairobi, professional car repair Nairobi, on demand mechanic Nairobi, same day mechanic Nairobi';

// Nairobi neighborhoods and local targeting keywords
const CITY_KEYWORDS = 'mechanic Nairobi, roadside assistance Nairobi, mobile mechanic Nairobi, car repair Nairobi, garage Nairobi, mechanic Westlands, mechanic Kilimani, mechanic Karen, mechanic Lavington, mechanic Parklands, mechanic Eastleigh, mechanic Embakasi, mechanic Kasarani, mechanic Rongai, mechanic Kitengela, mechanic Thika';

// Service-specific keywords for intent targeting
const SERVICE_KEYWORDS = 'battery jumpstart Kenya, battery replacement Nairobi, tire change Kenya, puncture repair Nairobi, engine repair Kenya, brake repair Nairobi, oil change Kenya, car diagnostic Nairobi, engine overheating Kenya, car wont start Kenya, car won\'t start, flat tire Kenya, dead battery Kenya, car breakdown help, vehicle breakdown recovery, mobile car repair, home car service, doorstep car repair, car not starting, engine light on, brakes squeaking, car overheating';

// Emergency and urgency keywords
const EMERGENCY_KEYWORDS = 'emergency mechanic, emergency roadside assistance, 24/7 mechanic, 24 hour car repair, late night mechanic, weekend mechanic, Sunday mechanic, holiday mechanic, urgent car repair, immediate car help, stranded car help, breakdown rescue, car rescue service';

// Local language and colloquial keywords
const LOCAL_KEYWORDS = 'fundi wa gari Kenya, mitambo Kenya, dial a mechanic Kenya, on-site mechanic Nairobi, home mechanic service Kenya, mobile garage Kenya, car fix Kenya, fundi magari Nairobi, auto fundi Kenya, gari repair Kenya';

// Long-tail question keywords (voice search optimization)
const QUESTION_KEYWORDS = 'where can I find a mechanic near me, how to find a mechanic near me, who repairs cars near me, how much does a mobile mechanic cost, can a mechanic come to my house, is there a mechanic near me, what mechanic is open now, which garage is near me, how to get roadside assistance in Kenya, where to call when car breaks down';

const ALL_KEYWORDS = `${NEAR_ME_KEYWORDS}, ${CORE_KEYWORDS}, ${CITY_KEYWORDS}, ${SERVICE_KEYWORDS}, ${EMERGENCY_KEYWORDS}, ${LOCAL_KEYWORDS}, ${QUESTION_KEYWORDS}`;

const PUBLIC_SEO: Record<string, SEOConfig> = {
  '/': {
    title: `Mechanic Near Me | 24/7 Mobile Mechanic Nairobi, Kenya | ${site.name}`,
    description: `Need a mechanic near me? ${site.name} Nairobi, Kenya provides 24/7 mobile mechanics & roadside assistance in Nairobi. Fast 30-min response. Licensed mechanics come to you! Call ${site.phone}`,
    keywords: ALL_KEYWORDS,
    ogType: 'website',
  },
  '/request': {
    title: 'Request a Mechanic Near Me | 24/7 Mobile Auto Repair Nairobi, Kenya',
    description: `Get a mechanic near me in minutes! Request emergency roadside assistance or home car repairs in Nairobi. 30-min response time. Book online or call ${site.phone}.`,
    keywords: `request mechanic near me, book mechanic Nairobi, emergency mechanic request, mobile mechanic booking, car repair request Nairobi, roadside assistance request, mechanic callout Nairobi, get mechanic now, ${NEAR_ME_KEYWORDS}, ${CORE_KEYWORDS}`,
    canonicalPath: '/request',
    ogType: 'website',
  },
  '/login': {
    title: `Log in | ${site.name} Kenya`,
    description: `Log in to your ${site.name} account to request mechanics, track your orders and pay. Kenya's mobile mechanic service.`,
    keywords: 'login dial a mechanic, mechanic account Kenya, sign in auto repair',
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
