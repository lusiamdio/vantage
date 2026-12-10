/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Borderless Contextual Page Navigation Bar
 * Provides Back / Forward history traversal, semantic breadcrumbs, and 1-click Direct Page Link copying.
 */

import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, Home, Link2 } from 'lucide-react';
import { getPageRedirectPath, ROUTE_REGISTRY, RouteSeoEntry } from '../../services/routeRegistry';
import { useI18n } from '../../services/i18nContext';

interface PageNavigationBarProps {
  activeView: string;
  canonicalPath: string;
  redirectPath?: string;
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
  redirectPath,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  onNavigate,
  customTitle,
}) => {
  const { language, tr } = useI18n();
  const [copiedMode, setCopiedMode] = useState<'canonical' | 'redirect' | null>(null);

  if (activeView === 'landing') return null;

  const resolvedRedirectPath = redirectPath || getPageRedirectPath(activeView);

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

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const fullShareUrl = `${origin}${canonicalPath}`;
  const fullRedirectUrl = `${origin}${resolvedRedirectPath}`;

  const copyText = async (text: string, mode: 'canonical' | 'redirect') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 2200);
    } catch {
      setCopiedMode(null);
    }
  };

  return (
    <nav
      aria-label={tr('Page navigation and breadcrumb', 'Navigation et fil d’Ariane', 'Navegação e trilha da página')}
      className="bg-[#080C1D]/90 backdrop-blur-md px-6 sm:px-8 lg:px-12 py-2.5 border-b border-slate-800/60"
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
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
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
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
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
                    <span className="text-teal-300 font-semibold truncate max-w-[200px] sm:max-w-[300px]">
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

        {/* Right: Canonical Path, Page Redirect Link (/go/<view>), and 1-Click Copy */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={resolvedRedirectPath}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                copyText(fullRedirectUrl, 'redirect');
              }
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 text-[11px] font-mono text-teal-300 hover:text-white transition-colors max-w-[230px] truncate"
            title={`${tr('Redirect Link', 'Lien de redirection', 'Link de redirecionamento')}: ${fullRedirectUrl}`}
          >
            <Link2 className="w-3 h-3 text-teal-400 shrink-0" />
            <span className="truncate">{resolvedRedirectPath}</span>
          </a>

          <span className="hidden xl:inline text-[11px] font-mono text-slate-500 max-w-[220px] truncate" title={fullShareUrl}>
            → {canonicalPath}
          </span>

          <button
            type="button"
            onClick={() => copyText(fullRedirectUrl, 'redirect')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              copiedMode === 'redirect'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white'
            }`}
          >
            {copiedMode === 'redirect' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>{tr('Redirect Copied', 'Redirection copiée', 'Redirecionamento copiado')}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-teal-400" />
                <span>{tr('Copy Redirect Link', 'Copier redirection', 'Copiar Redirecionamento')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </nav>
  );
};
