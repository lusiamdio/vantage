/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Borderless Contextual Page Navigation Bar
 * Provides Back / Forward history traversal, semantic breadcrumbs, and 1-click Direct Page Link copying.
 */

import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, Home, Link2 } from 'lucide-react';
import { ROUTE_REGISTRY, RouteSeoEntry } from '../../services/routeRegistry';
import { useI18n } from '../../services/i18nContext';

interface PageNavigationBarProps {
  activeView: string;
  canonicalPath: string;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  onNavigate: (view: string) => void;
  customTitle?: string;
}

export const PageNavigationBar: React.FC<PageNavigationBarProps> = ({
  activeView,
  canonicalPath,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  onNavigate,
  customTitle,
}) => {
  const { language, tr } = useI18n();
  const [copied, setCopied] = useState(false);

  if (activeView === 'landing') return null;

  // Build ancestor breadcrumb chain
  const trail: Array<{ view: string; label: string; path: string }> = [];
  let cursor: RouteSeoEntry | undefined = ROUTE_REGISTRY[activeView];
  const seen = new Set<string>();

  while (cursor && !seen.has(cursor.view)) {
    seen.add(cursor.view);
    const label =
      cursor.view === activeView && customTitle
        ? customTitle
        : language === 'fr' && cursor.breadcrumbFr
          ? cursor.breadcrumbFr
          : language === 'pt' && cursor.breadcrumbPt
            ? cursor.breadcrumbPt
            : cursor.breadcrumb;
    trail.unshift({
      view: cursor.view,
      label,
      path: cursor.view === activeView ? canonicalPath : cursor.path,
    });
    cursor = cursor.parentView ? ROUTE_REGISTRY[cursor.parentView] : undefined;
  }

  if (trail.length === 0 || trail[0].view !== 'landing') {
    const homeEntry = ROUTE_REGISTRY.landing;
    trail.unshift({
      view: 'landing',
      label:
        language === 'fr' && homeEntry.breadcrumbFr
          ? homeEntry.breadcrumbFr
          : language === 'pt' && homeEntry.breadcrumbPt
            ? homeEntry.breadcrumbPt
            : homeEntry.breadcrumb,
      path: '/',
    });
  }

  const fullShareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${canonicalPath}` : canonicalPath;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullShareUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = fullShareUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <nav
      aria-label={tr('Page navigation and breadcrumb', 'Navigation et fil d’Ariane', 'Navegação e trilha da página')}
      className="bg-[#080C1D]/90 backdrop-blur-md px-6 sm:px-8 lg:px-12 py-2.5"
    >
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        {/* Left: Back / Forward History Controls + Breadcrumb Trail */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={onGoBack}
              disabled={!canGoBack}
              title={tr('Go Back', 'Page précédente', 'Voltar')}
              aria-label={tr('Go Back', 'Page précédente', 'Voltar')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                canGoBack
                  ? 'text-slate-200 hover:text-white hover:bg-slate-800 cursor-pointer'
                  : 'text-slate-600 cursor-not-allowed'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5 text-teal-400" />
              <span className="hidden sm:inline">{tr('Back', 'Retour', 'Voltar')}</span>
            </button>

            <button
              type="button"
              onClick={onGoForward}
              disabled={!canGoForward}
              title={tr('Go Forward', 'Page suivante', 'Avançar')}
              aria-label={tr('Go Forward', 'Page suivante', 'Avançar')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                canGoForward
                  ? 'text-slate-200 hover:text-white hover:bg-slate-800 cursor-pointer'
                  : 'text-slate-600 cursor-not-allowed'
              }`}
            >
              <span className="hidden sm:inline">{tr('Forward', 'Suivant', 'Avançar')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-teal-400" />
            </button>
          </div>

          {/* Semantic Breadcrumbs */}
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 min-w-0">
            {trail.map((crumb, index) => {
              const isLast = index === trail.length - 1;
              return (
                <li key={`${crumb.view}-${index}`} className="flex items-center gap-1.5 min-w-0">
                  {index > 0 && (
                    <span aria-hidden="true" className="text-slate-600">
                      /
                    </span>
                  )}
                  {isLast ? (
                    <span className="text-teal-300 font-semibold truncate max-w-[220px] sm:max-w-[340px]">
                      {crumb.label}
                    </span>
                  ) : (
                    <a
                      href={crumb.path}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          onNavigate(crumb.view);
                        }
                      }}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors whitespace-nowrap"
                    >
                      {crumb.view === 'landing' && <Home className="w-3 h-3 text-slate-400" />}
                      <span>{crumb.label}</span>
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {/* Right: Direct Redirect Link + Copy URL Button */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={canonicalPath}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                handleCopyLink();
              }
            }}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900/90 text-[11px] font-mono text-slate-300 hover:text-teal-300 transition-colors max-w-[280px] truncate"
            title={fullShareUrl}
          >
            <Link2 className="w-3 h-3 text-teal-400 shrink-0" />
            <span className="truncate">{canonicalPath}</span>
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
              copied
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>{tr('Link Copied', 'Lien copié', 'Link Copiado')}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-teal-400" />
                <span>{tr('Copy Page Link', 'Copier le lien', 'Copiar Link')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </nav>
  );
};
