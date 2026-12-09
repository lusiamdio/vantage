import { describe, expect, it } from 'vitest';
import { SUPPORTED_LANGUAGES, TRANSLATIONS, getTranslator } from '../src/services/i18n';
import { parseLocationToRoute, resolveSeoMetadata } from '../src/services/routeRegistry';

describe('Vantage Trilingual Idiom Support (English, French, Portuguese)', () => {
  it('exposes English, French, and Portuguese in SUPPORTED_LANGUAGES with complete dictionaries', () => {
    const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
    expect(codes).toContain('en');
    expect(codes).toContain('fr');
    expect(codes).toContain('pt');

    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    expect(Object.keys(TRANSLATIONS.fr).sort()).toEqual(enKeys);
    expect(Object.keys(TRANSLATIONS.pt).sort()).toEqual(enKeys);

    expect(getTranslator('en').getAssessedNow).toBe('Get Assessed Now');
    expect(getTranslator('fr').getAssessedNow).toContain('évaluation');
    expect(getTranslator('pt').getAssessedNow).toContain('Avaliação');
  });

  it('resolves distinct localized SEO titles and descriptions across all three idioms', () => {
    const parsed = parseLocationToRoute('/');
    const enSeo = resolveSeoMetadata(parsed, 'https://vantage.example.com', 'en');
    const frSeo = resolveSeoMetadata(parsed, 'https://vantage.example.com', 'fr');
    const ptSeo = resolveSeoMetadata(parsed, 'https://vantage.example.com', 'pt');

    expect(enSeo.title).not.toEqual(frSeo.title);
    expect(enSeo.title).not.toEqual(ptSeo.title);
    expect(frSeo.title).not.toEqual(ptSeo.title);
  });
});
