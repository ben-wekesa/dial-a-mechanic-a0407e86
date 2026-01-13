import { useEffect } from 'react';

interface SEOConfig {
  title: string;
  description: string;
  keywords?: string;
  canonicalPath?: string;
  ogImage?: string;
  ogType?: string;
}

const BASE_URL = 'https://www.call-a-mechanic.co.ke';
const DEFAULT_OG_IMAGE = `${BASE_URL}/hero-roadside.png`;

// "Near me" focused keywords - these are CRITICAL for local search
const NEAR_ME_KEYWORDS = 'mechanic near me, mobile mechanic near me, car mechanic near me, auto mechanic near me, mechanic near me open now, 24 hour mechanic near me, emergency mechanic near me, roadside assistance near me, car repair near me, auto repair near me, garage near me, car service near me, tire repair near me, battery replacement near me, brake repair near me, oil change near me, car diagnostic near me, towing service near me';

// Core brand and service keywords
const CORE_KEYWORDS = 'call a mechanic, mechanics in Kenya, mechanic Nairobi, mobile mechanic Kenya, nearest garage Kenya, best garage Nairobi, roadside assistance Kenya, car repair Kenya, emergency mechanic Nairobi, auto repair Kenya, vehicle breakdown Kenya, 24/7 mechanic Kenya, car service Nairobi, mechanic near me Kenya, mobile auto repair Nairobi, emergency car repair Kenya, best mechanic Nairobi, affordable mechanic Kenya, trusted mechanics Kenya, professional car repair Nairobi, on demand mechanic Kenya, same day mechanic Kenya';

// Kenyan cities and neighborhoods for hyper-local targeting
const CITY_KEYWORDS = 'mechanic Mombasa, mechanic Kisumu, mechanic Nakuru, mechanic Eldoret, mechanic Thika, mechanic Machakos, mechanic Nyeri, mechanic Kiambu, mechanic Ruiru, mechanic Juja, mechanic Rongai, mechanic Kitengela, mechanic Karen, mechanic Lavington, mechanic Westlands, mechanic Kilimani, mechanic Parklands, mechanic Eastleigh, mechanic South B, mechanic South C, mechanic Embakasi, mechanic Kasarani, roadside assistance Nairobi, roadside assistance Mombasa, mobile mechanic Nairobi, mobile mechanic Mombasa, car repair Mombasa, car repair Kisumu, garage Nairobi, garage Mombasa, garage Nakuru';

// Service-specific keywords for intent targeting
const SERVICE_KEYWORDS = 'battery jumpstart Kenya, battery replacement Nairobi, tire change Kenya, puncture repair Nairobi, engine repair Kenya, brake repair Nairobi, oil change Kenya, car diagnostic Nairobi, engine overheating Kenya, car wont start Kenya, car won\'t start, flat tire Kenya, dead battery Kenya, car breakdown help, vehicle breakdown recovery, mobile car repair, home car service, doorstep car repair, car not starting, engine light on, brakes squeaking, car overheating';

// Emergency and urgency keywords
const EMERGENCY_KEYWORDS = 'emergency mechanic, emergency roadside assistance, 24/7 mechanic, 24 hour car repair, late night mechanic, weekend mechanic, Sunday mechanic, holiday mechanic, urgent car repair, immediate car help, stranded car help, breakdown rescue, car rescue service';

// Local language and colloquial keywords
const LOCAL_KEYWORDS = 'fundi wa gari Kenya, mitambo Kenya, dial a mechanic Kenya, on-site mechanic Nairobi, home mechanic service Kenya, mobile garage Kenya, car fix Kenya, fundi magari Nairobi, auto fundi Kenya, gari repair Kenya';

// Long-tail question keywords (voice search optimization)
const QUESTION_KEYWORDS = 'where can I find a mechanic near me, how to find a mechanic near me, who repairs cars near me, how much does a mobile mechanic cost, can a mechanic come to my house, is there a mechanic near me, what mechanic is open now, which garage is near me, how to get roadside assistance in Kenya, where to call when car breaks down';

const ALL_KEYWORDS = `${NEAR_ME_KEYWORDS}, ${CORE_KEYWORDS}, ${CITY_KEYWORDS}, ${SERVICE_KEYWORDS}, ${EMERGENCY_KEYWORDS}, ${LOCAL_KEYWORDS}, ${QUESTION_KEYWORDS}`;

const pageSEOConfigs: Record<string, SEOConfig> = {
  '/': {
    title: 'Mechanic Near Me | 24/7 Mobile Mechanic Kenya | Call A Mechanic',
    description: 'Need a mechanic near me? Call A Mechanic Kenya provides 24/7 mobile mechanics & roadside assistance in Nairobi, Mombasa, Kisumu. Fast 30-min response. Licensed mechanics come to you! Call +254729219485',
    keywords: ALL_KEYWORDS,
    ogType: 'website',
  },
  '/request': {
    title: 'Request a Mechanic Near Me | 24/7 Mobile Auto Repair Kenya',
    description: 'Get a mechanic near me in minutes! Request emergency roadside assistance or home car repairs anywhere in Kenya. 30-min response time. Book online or call +254729219485.',
    keywords: `request mechanic near me, book mechanic Nairobi, emergency mechanic request, mobile mechanic booking, car repair request Kenya, roadside assistance request, mechanic callout Kenya, get mechanic now, ${NEAR_ME_KEYWORDS}, ${CORE_KEYWORDS}`,
    canonicalPath: '/request',
    ogType: 'website',
  },
  '/orders': {
    title: 'Track Your Mechanic | Live Service Updates | Call A Mechanic Kenya',
    description: 'Track your mobile mechanic in real-time. See mechanic location, ETA, and live service updates. Call A Mechanic Kenya - transparent auto repair service.',
    keywords: 'track mechanic Kenya, order status, service request tracking, mechanic ETA Kenya, live mechanic tracking',
    canonicalPath: '/orders',
    ogType: 'website',
  },
  '/login': {
    title: 'Login | Call A Mechanic Kenya - Your Mobile Mechanic Account',
    description: 'Login to your Call A Mechanic account to manage service requests, track mechanics, and view service history. Kenya\'s trusted mobile mechanic platform.',
    keywords: 'login call a mechanic, mechanic account Kenya, sign in auto repair',
    canonicalPath: '/login',
    ogType: 'website',
  },
};

export function useSEO(path: string) {
  useEffect(() => {
    const config = pageSEOConfigs[path] || pageSEOConfigs['/'];
    
    // Update title
    document.title = config.title;
    
    // Update meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', config.description);
    }
    
    // Update meta keywords
    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (config.keywords) {
      if (metaKeywords) {
        metaKeywords.setAttribute('content', config.keywords);
      }
    }
    
    // Update canonical URL
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.setAttribute('href', `${BASE_URL}${config.canonicalPath || path}`);
    }
    
    // Update Open Graph tags
    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDescription = document.querySelector('meta[property="og:description"]');
    const ogType = document.querySelector('meta[property="og:type"]');
    const ogUrl = document.querySelector('meta[property="og:url"]');
    
    if (ogTitle) ogTitle.setAttribute('content', config.title);
    if (ogDescription) ogDescription.setAttribute('content', config.description);
    if (ogType) ogType.setAttribute('content', config.ogType || 'website');
    if (ogUrl) ogUrl.setAttribute('content', `${BASE_URL}${config.canonicalPath || path}`);
    
    // Update Twitter tags
    const twitterTitle = document.querySelector('meta[name="twitter:title"]');
    const twitterDescription = document.querySelector('meta[name="twitter:description"]');
    const twitterUrl = document.querySelector('meta[name="twitter:url"]');
    
    if (twitterTitle) twitterTitle.setAttribute('content', config.title);
    if (twitterDescription) twitterDescription.setAttribute('content', config.description);
    if (twitterUrl) twitterUrl.setAttribute('content', `${BASE_URL}${config.canonicalPath || path}`);
    
  }, [path]);
}

export default useSEO;
