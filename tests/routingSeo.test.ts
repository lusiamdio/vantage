import { describe, expect, it } from 'vitest';
import {
  ARTICLE_SEO_META,
  ROUTE_REGISTRY,
  buildViewPath,
  getPageRedirectPath,
  getPublicSitemapEntries,
  parseLocationToRoute,
  resolveSeoMetadata,
} from '../src/services/routeRegistry';

describe('Vantage Page Redirect Links & SEO Registry', () => {
  it('assigns a unique canonical path and SEO metadata to every registered view', () => {
    const seenPaths = new Set<string>();
    const entries = Object.values(ROUTE_REGISTRY);
    expect(entries.length).toBeGreaterThanOrEqual(28);

    for (const entry of entries) {
      expect(entry.path.startsWith('/')).toBe(true);
      expect(seenPaths.has(entry.path)).toBe(false);
      seenPaths.add(entry.path);
      expect(entry.title.length).toBeGreaterThan(20);
      expect(entry.description.length).toBeGreaterThan(50);
    }
  });

  it('provides a dedicated /go/<view> and /r/<view> redirect link for every registered view and auth_signup', () => {
    for (const entry of Object.values(ROUTE_REGISTRY)) {
      const redirectPath = getPageRedirectPath(entry.view);
      expect(redirectPath).toBe(`/go/${entry.view}`);

      const parsedGo = parseLocationToRoute(redirectPath);
      expect(parsedGo.view).toBe(entry.view);
      expect(parsedGo.canonicalPath).toBe(entry.path);
      expect(parsedGo.wasRedirectAlias).toBe(true);

      const parsedShort = parseLocationToRoute(`/r/${entry.view}`);
      expect(parsedShort.view).toBe(entry.view);
      expect(parsedShort.canonicalPath).toBe(entry.path);
      expect(parsedShort.wasRedirectAlias).toBe(true);
    }

    const signupRedirect = getPageRedirectPath('auth', { authMode: 'signup' });
    expect(signupRedirect).toBe('/go/auth_signup');
    expect(parseLocationToRoute(signupRedirect)).toMatchObject({
      view: 'auth',
      authMode: 'signup',
      canonicalPath: '/auth/signup',
      wasRedirectAlias: true,
    });
  });

  it('provides redirect links for dynamic article, verification badge, and career detail pages', () => {
    const articleRedirect = getPageRedirectPath('article', {
      articleSlug: 'science-of-25-minute-psychometric-precision',
    });
    expect(articleRedirect).toBe('/go/article/science-of-25-minute-psychometric-precision');
    expect(parseLocationToRoute(articleRedirect)).toMatchObject({
      view: 'article',
      articleSlug: 'science-of-25-minute-psychometric-precision',
      canonicalPath: '/research/science-of-25-minute-psychometric-precision',
      wasRedirectAlias: true,
    });

    const verifyRedirect = getPageRedirectPath('verify_badge', { verifyBadgeId: 'vtg-badge-42' });
    expect(verifyRedirect).toBe('/go/verify/VTG-BADGE-42');
    expect(parseLocationToRoute(verifyRedirect)).toMatchObject({
      view: 'verify_badge',
      verifyBadgeId: 'VTG-BADGE-42',
      canonicalPath: '/verify/VTG-BADGE-42',
      wasRedirectAlias: true,
    });

    const careerRedirect = getPageRedirectPath('career_detail', { careerId: 'occ_ai_engineer' });
    expect(careerRedirect).toBe('/go/career/occ_ai_engineer');
    expect(parseLocationToRoute(careerRedirect)).toMatchObject({
      view: 'career_detail',
      careerId: 'occ_ai_engineer',
      canonicalPath: '/careers/occ_ai_engineer',
      wasRedirectAlias: true,
    });
  });

  it('resolves legacy, shorthand, and query redirect links to canonical paths', () => {
    expect(parseLocationToRoute('/home')).toMatchObject({
      view: 'landing',
      canonicalPath: '/',
      wasRedirectAlias: true,
    });
    expect(parseLocationToRoute('/login')).toMatchObject({
      view: 'auth',
      authMode: 'signin',
      canonicalPath: '/auth',
      wasRedirectAlias: true,
    });
    expect(parseLocationToRoute('/signup')).toMatchObject({
      view: 'auth',
      authMode: 'signup',
      canonicalPath: '/auth/signup',
      wasRedirectAlias: true,
    });
    expect(parseLocationToRoute('/b2b')).toMatchObject({
      view: 'commercial_b2b',
      canonicalPath: '/plans/institutional-licensing',
      wasRedirectAlias: true,
    });
    expect(parseLocationToRoute('/articles/science-of-25-minute-psychometric-precision')).toMatchObject({
      view: 'article',
      articleSlug: 'science-of-25-minute-psychometric-precision',
      canonicalPath: '/research/science-of-25-minute-psychometric-precision',
      wasRedirectAlias: true,
    });
    expect(parseLocationToRoute('/', '?verify=vtg-badge-77')).toMatchObject({
      view: 'verify_badge',
      verifyBadgeId: 'VTG-BADGE-77',
      canonicalPath: '/verify/VTG-BADGE-77',
      wasRedirectAlias: true,
    });
    expect(parseLocationToRoute('/', '?view=assessments')).toMatchObject({
      view: 'assessments',
      canonicalPath: '/assessments',
      wasRedirectAlias: true,
    });
    expect(parseLocationToRoute('/interview-prep')).toMatchObject({
      view: 'interview_prep',
      canonicalPath: '/interview-prep',
      wasRedirectAlias: false,
    });
    expect(parseLocationToRoute('/mock-interview')).toMatchObject({
      view: 'interview_prep',
      canonicalPath: '/interview-prep',
      wasRedirectAlias: true,
    });
    expect(parseLocationToRoute('/go/interview_prep')).toMatchObject({
      view: 'interview_prep',
      canonicalPath: '/interview-prep',
      wasRedirectAlias: true,
    });
  });

  it('builds canonical paths for parameterized views', () => {
    expect(buildViewPath('auth_signup')).toBe('/auth/signup');
    expect(buildViewPath('article', { articleSlug: 'closing-african-talent-opportunity-mismatch' })).toBe(
      '/research/closing-african-talent-opportunity-mismatch'
    );
    expect(buildViewPath('verify_badge', { verifyBadgeId: 'vtg-badge-123' })).toBe('/verify/VTG-BADGE-123');
    expect(buildViewPath('career_detail', { careerId: 'occ_ai_engineer' })).toBe('/careers/occ_ai_engineer');
  });

  it('generates clean indexable sitemap entries and excludes private admin/settings routes', () => {
    const sitemapPaths = getPublicSitemapEntries().map((e) => e.path);
    expect(sitemapPaths).toContain('/');
    expect(sitemapPaths).toContain('/assessments');
    expect(sitemapPaths).toContain('/careers');
    expect(sitemapPaths).toContain('/interview-prep');
    expect(sitemapPaths).toContain('/pricing');
    expect(sitemapPaths).toContain('/governance/ethical-ai');
    for (const art of ARTICLE_SEO_META) {
      expect(sitemapPaths).toContain(`/research/${art.slug}`);
    }
    expect(sitemapPaths).not.toContain('/admin');
    expect(sitemapPaths).not.toContain('/settings');
    expect(sitemapPaths).not.toContain('/assessments/session');
  });

  it('computes proper canonical URLs and robots directives per route', () => {
    const publicSeo = resolveSeoMetadata(
      parseLocationToRoute('/assessments'),
      'https://vantage.example.com',
      'en'
    );
    expect(publicSeo.canonicalUrl).toBe('https://vantage.example.com/assessments');
    expect(publicSeo.robots).toContain('index, follow');

    const privateSeo = resolveSeoMetadata(
      parseLocationToRoute('/admin'),
      'https://vantage.example.com',
      'en'
    );
    expect(privateSeo.robots).toContain('noindex');
  });
});
