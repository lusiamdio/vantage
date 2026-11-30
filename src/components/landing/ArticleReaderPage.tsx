/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Scientific Essay & Publication Reader Webpage
 * Full webpage view replacing the editorial article reader modal.
 */

import React from 'react';
import { BlogArticle, getLocalizedBlogArticles } from '../../data/blogArticles';
import { useI18n } from '../../services/i18nContext';

interface ArticleReaderPageProps {
  article: BlogArticle | null;
  onBack: () => void;
  onNavigate: (view: string) => void;
}

export const ArticleReaderPage: React.FC<ArticleReaderPageProps> = ({
  article,
  onBack,
  onNavigate,
}) => {
  const { language, tr } = useI18n();
  const localizedArticle = article
    ? getLocalizedBlogArticles(language).find((a) => a.id === article.id) || article
    : null;

  if (!localizedArticle) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-16 flex items-center justify-center">
        <div className="w-full max-w-lg bg-slate-900 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
          <h1 className="text-xl font-bold text-white">
            {tr('No Publication Selected', 'Aucune publication sélectionnée', 'Nenhuma publicação selecionada')}
          </h1>
          <p className="text-xs text-slate-400">
            {tr(
              'Choose one of the scientific essays on the platform overview to read the complete paper.',
              'Choisissez l’un des essais scientifiques depuis l’accueil de la plateforme pour lire l’article complet.',
              'Escolha um dos ensaios científicos na visão geral da plataforma para ler o artigo completo.'
            )}
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
          >
            {tr('← Back to Overview', '← Retour à l’accueil', '← Voltar à Visão Geral')}
          </button>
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
              <span>{localizedArticle.category}</span>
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
            {tr('← Return to Scientific Publications', '← Retour aux publications scientifiques', '← Voltar às Publicações Científicas')}
          </button>

          <button
            type="button"
            onClick={() => onNavigate(localizedArticle.relatedAction.targetView)}
            className="px-6 py-3 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm order-1 sm:order-2"
          >
            {localizedArticle.relatedAction.label} →
          </button>
        </div>
      </div>
    </article>
  );
};

