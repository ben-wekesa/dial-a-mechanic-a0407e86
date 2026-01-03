import { useEffect } from 'react';

interface SEOConfig {
  title: string;
  description: string;
  keywords?: string;
  canonicalPath?: string;
  ogImage?: string;
  ogType?: string;
}

const BASE_URL = 'https://call-a-mechanic.ke';
const DEFAULT_OG_IMAGE = `${BASE_URL}/hero-roadside.png`;

const pageSEOConfigs: Record<string, SEOConfig> = {
  '/': {
    title: 'Call A Mechanic Kenya | 24/7 Mobile Mechanic & Roadside Assistance Nairobi',
    description: 'Kenya\'s #1 mobile mechanic service. 24/7 emergency roadside assistance, home car repairs & maintenance in Nairobi, Mombasa, Kisumu. Call +254729219485 now!',
    keywords: 'call a mechanic, mechanics in Kenya, mechanic Nairobi, mobile mechanic Kenya, nearest garage Kenya, best garage Nairobi, roadside assistance Kenya, car repair Kenya, emergency mechanic Nairobi, auto repair Kenya, vehicle breakdown Kenya, 24/7 mechanic Kenya, car service Nairobi, mechanic near me Kenya, mobile auto repair Nairobi, emergency car repair Kenya, best mechanic Nairobi, affordable mechanic Kenya, trusted mechanics Kenya, professional car repair Nairobi',
    ogType: 'website',
  },
  '/request': {
    title: 'Request a Mechanic | 24/7 Mobile Auto Repair Kenya | Call A Mechanic',
    description: 'Need a mechanic now? Request emergency roadside assistance or schedule home car repairs in Kenya. Fast response, licensed mechanics. Book online or call +254729219485.',
    keywords: 'request mechanic Kenya, book mechanic Nairobi, emergency mechanic request, mobile mechanic booking, car repair request Kenya, roadside assistance request, mechanic callout Kenya',
    canonicalPath: '/request',
    ogType: 'website',
  },
  '/orders': {
    title: 'Track Your Order | Service Request Status | Call A Mechanic Kenya',
    description: 'Track your mechanic service request in real-time. See mechanic location, ETA, and service updates. Call A Mechanic Kenya - transparent auto repair service.',
    keywords: 'track mechanic Kenya, order status, service request tracking, mechanic ETA Kenya',
    canonicalPath: '/orders',
    ogType: 'website',
  },
  '/login': {
    title: 'Login | Call A Mechanic Kenya - Access Your Account',
    description: 'Login to your Call A Mechanic account to manage service requests, track orders, and view service history. Kenya\'s trusted mobile mechanic platform.',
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
    
    if (ogTitle) ogTitle.setAttribute('content', config.title);
    if (ogDescription) ogDescription.setAttribute('content', config.description);
    if (ogType) ogType.setAttribute('content', config.ogType || 'website');
    
    // Update Twitter tags
    const twitterTitle = document.querySelector('meta[name="twitter:title"]');
    const twitterDescription = document.querySelector('meta[name="twitter:description"]');
    
    if (twitterTitle) twitterTitle.setAttribute('content', config.title);
    if (twitterDescription) twitterDescription.setAttribute('content', config.description);
    
  }, [path]);
}

export default useSEO;
