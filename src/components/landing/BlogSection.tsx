/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Editorial Blog & Science Publications Section
 * 4 deep-dive articles with high-resolution visual covers explaining the platform, psychometrics, and governance.
 */

import React from 'react';
import { PLATFORM_BLOG_ARTICLES, BlogArticle } from '../../data/blogArticles';

interface BlogSectionProps {
  onNavigate: (view: string) => void;
  onSelectArticle?: (article: BlogArticle) => void;
}

export const BlogSection: React.FC<BlogSectionProps> = ({ onNavigate, onSelectArticle }) => {
  return (
    <section className="px-6 sm:px-10 lg:px-16 w-full text-left space-y-10">
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="text-xs font-mono text-teal-400 uppercase tracking-widest block">
          Editorial &amp; Scientific Architecture
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          How Vantage Works: Science, Telemetry &amp; Governance
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Explore in-depth technical analysis explaining our adaptive psychometric testing, econometric occupational matching, and ethical AI safeguards.
        </p>
      </div>

      {/* 4 Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
        {PLATFORM_BLOG_ARTICLES.map((article, index) => (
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
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/80 backdrop-blur-sm text-[10px] font-mono text-teal-400 font-bold uppercase">
                  {article.category}
                </div>
                <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-slate-950/80 backdrop-blur-sm text-[10px] font-mono text-slate-300">
                  {article.readTime}
                </div>
              </div>

              {/* Category, Date & Read Time */}
              <div className="flex items-center justify-between text-xs text-slate-400 font-mono pt-1">
                <span className="text-[11px] text-slate-400">
                  ESSAY 0{index + 1}
                </span>
                <span className="text-slate-500 text-[11px]">{article.publishedDate}</span>
              </div>

              {/* Title & Subtitle */}
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-teal-300 transition-colors leading-snug">
                  {article.title}
                </h3>
                <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                  {article.subtitle}
                </p>
              </div>

              {/* Summary snippet */}
              <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                {article.summary}
              </p>

              {/* Author pill */}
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

            {/* Read Button */}
            <div className="pt-5 mt-5 flex items-center justify-between">
              <span className="text-xs font-semibold text-teal-400 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                Read Full Scientific Essay →
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                {article.keyTakeaways.length} Key Takeaways
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
