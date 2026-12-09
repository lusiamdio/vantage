/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Scientific Essay & Publication Reader Webpage
 * Full webpage view replacing the editorial article reader modal.
 */

import React from 'react';
import { BlogArticle, getLocalizedBlogArticles } from '../../data/blogArticles';
import { buildViewPath } from '../../services/routeRegistry';
import { useI18n } from '../../services/i18nContext';

interface ArticleReaderPageProps {
  article: BlogArticle | null;
  onBack: () => void;
  onNavigate: (view: string, opts?: { article?: BlogArticle }) => void;
}

export const ArticleReaderPage: React.FC<ArticleReaderPageProps> = ({
  article,
  onBack,
  onNavigate,
}) => {
  const { language, tr } = useI18n();
  const allLocalizedArticles = getLocalizedBlogArticles(language);
  const localizedArticle = article
    ? allLocalizedArticles.find((a) => a.id === article.id) || article
    : null;

  if (!localizedArticle) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
        <div className="max-w-5xl mx-auto space-y-8 text-left">
          <div className="bg-slate-900/70 rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-mono text-teal-400 uppercase tracking-widest block">
                {tr('Vantage Scientific Publications', 'Publications scientifiques Vantage', 'Publicações Científicas Vantage')}
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                {tr('Research & Psychometric Whitepapers', 'Recherche & Livres Blancs Psychométriques', 'Investigação e Artigos Psicométricos')}
              </h1>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 text-xs font-semibold text-slate-200 bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors"
            >
              {tr('← Back', '← Retour', '← Voltar')}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {allLocalizedArticles.map((item) => {
              const href = `/research/${item.slug}`;
              return (
                <a
                  key={item.id}
                  href={href}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      onNavigate('article', { article: item });
                    }
                  }}
                  className="bg-slate-900 hover:bg-slate-850 rounded-2xl p-6 space-y-3 transition-colors group block"
                >
                  <div className="flex items-center gap-2 text-xs text-teal-400 font-mono">
                    <span>{item.category}</span>
                    <span>·</span>
                    <span className="text-slate-400">{item.readTime}</span>
                  </div>
                  <h2 className="text-lg font-bold text-white group-hover:text-teal-300 transition-colors">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.summary}</p>
                  <span className="inline-block text-xs font-semibold text-teal-400 pt-1">
                    {tr('Read Paper →', 'Lire l’article →', 'Ler Artigo →')}
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <article className="w-full px-6 sm:px-10 lg:px-16 py-10">
      <div className="max-w-4xl mx-auto space-y-8 text-left">
        {/* Top Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/70 p-6 sm:p-8 rounded-2xl">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-teal-400 uppercase tracking-widest">
              <button
                type="button"
                onClick={onBack}
                className="text-teal-400 hover:text-teal-300 font-semibold transition-colors normal-case tracking-normal font-sans"
              >
                {tr('← Back', '← Retour', '← Voltar')}
              </button>
              <span aria-hidden="true">/</span>
              <a
                href="/research"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    onNavigate('article', { article: undefined });
                  }
                }}
                className="hover:underline"
              >
                {localizedArticle.category}
              </a>
              <span aria-hidden="true">·</span>
              <span>{localizedArticle.readTime}</span>
              <span aria-hidden="true">·</span>
              <span>{localizedArticle.publishedDate}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-snug">
              {localizedArticle.title}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">{localizedArticle.subtitle}</p>
          </div>
        </div>

        {/* Cover Image Banner */}
        <div className="w-full h-64 sm:h-96 rounded-2xl overflow-hidden bg-slate-900">
          <img
            src={localizedArticle.coverImage}
            alt={localizedArticle.title}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Author Credit Card */}
        <div className="flex items-center gap-4 p-5 bg-slate-900 rounded-2xl">
          <div className="w-11 h-11 rounded-full bg-slate-800 text-teal-400 font-mono text-sm font-bold flex items-center justify-center shrink-0">
            {localizedArticle.author.avatarInitials}
          </div>
          <div>
            <strong className="text-sm font-semibold text-white block">{localizedArticle.author.name}</strong>
            <span className="text-xs text-slate-400 block">{localizedArticle.author.role}</span>
          </div>
        </div>

        {/* Key Takeaways Box */}
        <div className="p-6 sm:p-8 bg-slate-900 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-teal-400 uppercase font-bold tracking-wider block">
            {tr('Executive Synthesis & Key Takeaways', 'Synthèse exécutive & points clés', 'Síntese Executiva e Pontos-Chave')}
          </span>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
            {localizedArticle.keyTakeaways.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-teal-400 font-bold shrink-0">✓</span>
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Main Content Sections */}
        <div className="bg-slate-900 rounded-2xl p-6 sm:p-10 space-y-8 text-xs sm:text-sm text-slate-300 leading-relaxed">
          {localizedArticle.contentSections.map((sec, idx) => (
            <div key={idx} className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-white pt-1">{sec.heading}</h2>
              {sec.body.map((para, pIdx) => (
                <p key={pIdx} className="text-slate-300 leading-relaxed">
                  {para}
                </p>
              ))}
              {sec.callout && (
                <div className="p-4 bg-slate-950/70 rounded-xl text-teal-200 text-xs italic pl-5">
                  "{sec.callout}"
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer Action Strip */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="text-xs text-slate-400 hover:text-white transition-colors order-2 sm:order-1"
          >
            {tr('← Return to Previous Page', '← Retour à la page précédente', '← Voltar à Página Anterior')}
          </button>

          <a
            href={buildViewPath(localizedArticle.relatedAction.targetView)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onNavigate(localizedArticle.relatedAction.targetView);
              }
            }}
            className="px-6 py-3 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm order-1 sm:order-2 inline-block"
          >
            {localizedArticle.relatedAction.label} →
          </a>
        </div>
      </div>
    </article>
  );
};

