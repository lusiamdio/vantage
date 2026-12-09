/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Client-Side Dynamic SEO Head & Structured Data (JSON-LD) Synchronizer
 */

import {
  ARTICLE_SEO_META,
  ParsedRouteLocation,
  ROUTE_REGISTRY,
  RouteSeoEntry,
  resolveSeoMetadata,
} from './routeRegistry';

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, hreflang?: string) {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(id: string, data: Record<string, unknown>) {
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function syncDocumentSeo(
  parsed: ParsedRouteLocation,
  language: 'en' | 'fr' | 'pt' | 'sw' | 'ar' = 'en',
  customOverrides?: {
    articleTitle?: string;
    articleDescription?: string;
    articleAuthor?: string;
    articleCategory?: string;
    careerTitle?: string;
    careerDescription?: string;
    verifyBadgeId?: string;
  }
) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const origin = window.location.origin;
  const seo = resolveSeoMetadata(parsed, origin, language, customOverrides);
  const ogImageUrl = `${origin}/og-image.jpg`;

  document.title = seo.title;

  upsertMeta('name', 'description', seo.description);
  upsertMeta('name', 'keywords', seo.keywords);
  upsertMeta('name', 'robots', seo.robots);
  upsertMeta('name', 'googlebot', seo.robots);

  upsertLink('canonical', seo.canonicalUrl);
  upsertLink('alternate', seo.canonicalUrl, 'x-default');
  upsertLink('alternate', seo.canonicalUrl, 'en');
  upsertLink('alternate', seo.canonicalUrl, 'fr');
  upsertLink('alternate', seo.canonicalUrl, 'pt');

  // OpenGraph tags
  upsertMeta('property', 'og:type', seo.ogType);
  upsertMeta('property', 'og:site_name', 'Vantage');
  upsertMeta('property', 'og:title', seo.title);
  upsertMeta('property', 'og:description', seo.description);
  upsertMeta('property', 'og:url', seo.canonicalUrl);
  upsertMeta('property', 'og:image', ogImageUrl);
  upsertMeta('property', 'og:image:alt', 'Vantage Psychometric Career Intelligence & AI Workforce Platform');
  upsertMeta(
    'property',
    'og:locale',
    language === 'fr' ? 'fr_FR' : language === 'pt' ? 'pt_PT' : 'en_US'
  );

  // Twitter / X cards
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', seo.title);
  upsertMeta('name', 'twitter:description', seo.description);
  upsertMeta('name', 'twitter:image', ogImageUrl);

  // Build BreadcrumbList trail
  const breadcrumbItems: Array<{ '@type': 'ListItem'; position: number; name: string; item: string }> = [];
  const trailEntries: Array<{ name: string; url: string }> = [];
  let cursor: RouteSeoEntry | undefined = ROUTE_REGISTRY[parsed.view];
  const visited = new Set<string>();

  while (cursor && !visited.has(cursor.view)) {
    visited.add(cursor.view);
    const label =
      language === 'fr' && cursor.breadcrumbFr
        ? cursor.breadcrumbFr
        : language === 'pt' && cursor.breadcrumbPt
          ? cursor.breadcrumbPt
          : cursor.breadcrumb;
    const itemUrl =
      cursor.view === parsed.view ? seo.canonicalUrl : `${origin}${cursor.path}`;
    trailEntries.unshift({ name: label, url: itemUrl });
    cursor = cursor.parentView ? ROUTE_REGISTRY[cursor.parentView] : undefined;
  }

  if (trailEntries.length === 0 || trailEntries[0].url !== `${origin}/`) {
    trailEntries.unshift({ name: 'Home', url: `${origin}/` });
  }

  trailEntries.forEach((item, index) => {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    });
  });

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: 'Vantage Career Intelligence Platform',
      url: origin,
      logo: {
        '@type': 'ImageObject',
        url: `${origin}/vantage-icon.svg`,
      },
      sameAs: [
        'https://linkedin.com',
        'https://x.com',
        'https://github.com',
        'https://youtube.com',
      ],
      areaServed: ['Africa', 'Global'],
      knowsLanguage: ['en', 'fr', 'pt'],
    },
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      url: origin,
      name: 'Vantage',
      publisher: { '@id': `${origin}/#organization` },
      inLanguage: ['en', 'fr', 'pt'],
      potentialAction: {
        '@type': 'SearchAction',
        target: `${origin}/directory?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'WebPage',
      '@id': `${seo.canonicalUrl}#webpage`,
      url: seo.canonicalUrl,
      name: seo.title,
      description: seo.description,
      isPartOf: { '@id': `${origin}/#website` },
      breadcrumb: { '@id': `${seo.canonicalUrl}#breadcrumb` },
      inLanguage: language === 'fr' ? 'fr' : language === 'pt' ? 'pt' : 'en',
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${seo.canonicalUrl}#breadcrumb`,
      itemListElement: breadcrumbItems,
    },
  ];

  if (parsed.view === 'landing' || parsed.view === 'assessments') {
    graph.push({
      '@type': 'WebApplication',
      '@id': `${origin}/#webapp`,
      name: 'Vantage Psychometric Career Intelligence Platform',
      url: origin,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'All',
      description: seo.description,
      featureList: [
        '2PL Item Response Theory (2PL-IRT) 25-Minute Adaptive Psychometrics',
        'Costa & McCrae Five-Factor Sten Calibration',
        'Holland RIASEC Hexagonal Career Congruence Engine',
        'GCAT Fluid & Quantitative Cognitive Speed Testing',
        'ISCO-08 AI-Resilient Occupation & African Labor Telemetry',
        'POPIA, Nigeria NDPA 2023, Kenya DPA 2019 & GDPR Compliance',
      ],
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    });
  }

  if (parsed.view === 'landing') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${origin}/#faq`,
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How can a 25-minute psychometric assessment match the validity of 3-hour tests?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Vantage applies 2-Parameter Logistic (2PL) Item Response Theory (IRT) with calibrated item discrimination (a) and difficulty (b) parameters, achieving internal consistency reliability of Cronbach alpha 0.86 to 0.91 without candidate cognitive fatigue.',
          },
        },
        {
          '@type': 'Question',
          name: 'How does Vantage align career recommendations with Africa’s youth labor market and AI transformation?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Vantage pairs multi-attribute Holland RIASEC, Big Five, and GCAT cognitive scores with ISCO-08 occupational telemetry, AI augmentation resilience indexing, and localized salary benchmarks in USD, ZAR, KES, and NGN.',
          },
        },
        {
          '@type': 'Question',
          name: 'How is candidate psychometric data protected under POPIA, NDPA, and GDPR?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'All assessment data is encrypted with AES-256 at rest and TLS 1.3 in transit, processed strictly under explicit affirmative consent in compliance with South Africa POPIA, Nigeria NDPA 2023, Kenya DPA 2019, and EU GDPR Article 17/22.',
          },
        },
      ],
    });
  }

  if (parsed.view === 'article') {
    const fallbackMeta = ARTICLE_SEO_META.find((a) => a.slug === parsed.articleSlug);
    graph.push({
      '@type': 'ScholarlyArticle',
      headline: customOverrides?.articleTitle || fallbackMeta?.title || seo.title,
      description: customOverrides?.articleDescription || fallbackMeta?.description || seo.description,
      image: ogImageUrl,
      datePublished: fallbackMeta?.publishedIso || '2026-11-15',
      author: {
        '@type': 'Organization',
        name: customOverrides?.articleAuthor || fallbackMeta?.authorName || 'Vantage Research Desk',
      },
      publisher: { '@id': `${origin}/#organization` },
      mainEntityOfPage: seo.canonicalUrl,
      articleSection: customOverrides?.articleCategory || fallbackMeta?.category || 'Psychometric Science',
    });
  }

  if (parsed.view === 'pricing' || parsed.view.startsWith('commercial_')) {
    graph.push({
      '@type': 'Service',
      name: seo.title,
      provider: { '@id': `${origin}/#organization` },
      description: seo.description,
      areaServed: ['Africa', 'Global'],
      serviceType: 'Psychometric Assessment & Workforce Intelligence',
    });
  }

  upsertJsonLd('vantage-dynamic-jsonld', {
    '@context': 'https://schema.org',
    '@graph': graph,
  });
}
