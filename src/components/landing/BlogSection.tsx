/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Editorial Blog & Science Publications Section
 * 4 deep-dive articles with high-resolution visual covers explaining the platform, psychometrics, and governance.
 */

import React from 'react';
import { getLocalizedBlogArticles, BlogArticle } from '../../data/blogArticles';
import { useI18n } from '../../services/i18nContext';

interface BlogSectionProps {
  onNavigate: (view: string) => void;
  onSelectArticle?: (article: BlogArticle) => void;
}

export const BlogSection: React.FC<BlogSectionProps> = ({ onNavigate, onSelectArticle }) => {
  const { language, tr } = useI18n();
  const articles = getLocalizedBlogArticles(language);

  return (
    <section className="px-6 sm:px-10 w-full text-left space-y-10">
      <div className="max-w-6xl mx-auto space-y-10">
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          {tr(
            'How Vantage Works: Science, Telemetry & Governance',
            'Comment Fonctionne Vantage : Science, Télémétrie & Gouvernance',
            'Como Funciona a Vantage: Ciência, Telemetria e Governança'
          )}
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          {tr(
            'Explore in-depth technical analysis explaining our adaptive psychometric testing, econometric occupational matching, and governance safeguards.',
            'Consultez nos analyses techniques détaillant nos tests psychométriques adaptatifs, l’appariement économétrique des métiers et nos garanties de gouvernance.',
            'Explore análises técnicas aprofundadas sobre os nossos testes psicométricos adaptativos, alinhamento ocupacional econométrico e salvaguardas de governança.'
          )}
        </p>
      </div>

      {/* 4 Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
        {articles.map((article) => {
          const articleHref = `/research/${article.slug}`;
          return (
            <article
              key={article.id}
              className="bg-slate-900 rounded-2xl p-6 sm:p-7 flex flex-col justify-between hover:bg-slate-850 transition-all shadow-sm group text-left cursor-pointer"
              onClick={() => {
                if (onSelectArticle) {
                  onSelectArticle(article);
                } else {
                  onNavigate(article.relatedAction.targetView);
                }
              }}
            >
              <div className="space-y-4">
                {/* Cover Image Banner */}
                <div className="w-full h-48 sm:h-56 rounded-xl overflow-hidden bg-slate-950 relative">
                  <img
                    src={article.coverImage}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>

                {/* Unboxed Clean Metadata */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 pt-1">
                  <span className="text-teal-400 font-medium">{article.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.publishedDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.readTime}</span>
                </div>

                {/* Title & Subtitle */}
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-teal-300 transition-colors leading-snug">
                    <a
                      href={articleHref}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          e.stopPropagation();
                          if (onSelectArticle) {
                            onSelectArticle(article);
                          } else {
                            onNavigate(article.relatedAction.targetView);
                          }
                        }
                      }}
                      className="focus:outline-none"
                    >
                      {article.title}
                    </a>
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                    {article.subtitle}
                  </p>
                </div>

                {/* Summary snippet */}
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                  {article.summary}
                </p>

                {/* Author credit */}
                <div className="flex items-center gap-3 pt-2">
                  <div className="w-8 h-8 rounded-full bg-slate-800 text-teal-400 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {article.author.avatarInitials}
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-white block">{article.author.name}</span>
                    <span className="text-[11px] text-slate-400 block">{article.author.role}</span>
                  </div>
                </div>
              </div>

              {/* Read Link */}
              <div className="pt-5 mt-5 flex items-center justify-between">
                <a
                  href={articleHref}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      e.stopPropagation();
                      if (onSelectArticle) {
                        onSelectArticle(article);
                      } else {
                        onNavigate(article.relatedAction.targetView);
                      }
                    }
                  }}
                  className="text-xs font-semibold text-teal-400 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1"
                >
                  {tr('Read Full Scientific Essay →', 'Lire l’article scientifique complet →', 'Ler Ensaio Científico Completo →')}
                </a>
                <span className="text-[11px] text-slate-500 font-mono">
                  {article.keyTakeaways.length} {tr('Key Takeaways', 'Points clés', 'Pontos-Chave')}
                </span>
              </div>
            </article>
          );
        })}
      </div>
      </div>
    </section>
  );
};

