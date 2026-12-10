/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Public Verification Page for Vantage Success Badges (?verify=VTG-BADGE-...)
 */

import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { VantageSuccessBadge, verifyVantageSuccessBadge } from '../../services/badgeService';
import { useI18n } from '../../services/i18nContext';
import { VantageLogo } from '../common/VantageLogo';

interface BadgeVerificationPageProps {
  verificationId: string | null;
  onLookupId?: (id: string) => void;
  onBackHome: () => void;
  onStartAssessment: () => void;
}

export const BadgeVerificationPage: React.FC<BadgeVerificationPageProps> = ({
  verificationId,
  onLookupId,
  onBackHome,
  onStartAssessment,
}) => {
  const { tr } = useI18n();
  const [loading, setLoading] = useState(Boolean(verificationId));
  const [badge, setBadge] = useState<VantageSuccessBadge | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lookupInput, setLookupInput] = useState(verificationId || '');

  useEffect(() => {
    setLookupInput(verificationId || '');
    if (!verificationId) {
      setLoading(false);
      setBadge(null);
      setErrorMsg(null);
      return;
    }

    let active = true;
    setLoading(true);
    setBadge(null);
    setErrorMsg(null);
    verifyVantageSuccessBadge(verificationId)
      .then((res) => {
        if (!active) return;
        if (res.verified && res.badge) {
          setBadge(res.badge);
        } else {
          setErrorMsg(
            res.error ||
              tr(
                'This credential verification link could not be matched.',
                'Ce lien de vérification de certificat est introuvable.',
                'Este link de verificação de credencial não foi encontrado.'
              )
          );
        }
      })
      .catch(() => {
        if (!active) return;
        setErrorMsg(
          tr(
            'Unable to connect to the verification registry.',
            'Impossible de contacter le registre de vérification.',
            'Não foi possível contactar o registo de verificação.'
          )
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tr, verificationId]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim().toUpperCase();
    if (!cleaned) return;
    onLookupId?.(cleaned);
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-12 max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#2DD4BF]" />
          <span>{tr('Return to Vantage', 'Retour à Vantage', 'Voltar à Vantage')}</span>
        </button>

        {verificationId && <span className="text-xs font-mono text-slate-400">{verificationId}</span>}
      </div>

      {!verificationId ? (
        <div className="vantage-glass rounded-3xl p-8 sm:p-12 space-y-6 text-left">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#2DD4BF]/15 text-[#2DD4BF] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                {tr('Verify a Vantage Credential', 'Vérifier un certificat Vantage', 'Verificar uma Credencial Vantage')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                {tr(
                  'Enter a SHA-256 signed Vantage Success Badge identifier to verify candidate readiness and psychometric scores.',
                  'Saisissez un identifiant de certificat Vantage signé en SHA-256 pour vérifier son authenticité.',
                  'Introduza um identificador de credencial Vantage assinado em SHA-256 para verificar a sua autenticidade.'
                )}
              </p>
            </div>
          </div>

          <form onSubmit={handleLookupSubmit} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="VTG-BADGE-..."
              className="flex-1 px-4 py-3 rounded-xl bg-slate-950/90 text-slate-100 placeholder:text-slate-500 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-teal-400/50"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-[#2DD4BF] hover:bg-teal-300 text-[#0B1026] text-xs font-bold transition-colors whitespace-nowrap"
            >
              {tr('Verify Credential →', 'Vérifier →', 'Verificar Credencial →')}
            </button>
          </form>
        </div>
      ) : loading ? (
        <div className="vantage-glass rounded-3xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#2DD4BF]/15 text-[#2DD4BF] flex items-center justify-center mx-auto animate-pulse">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <p className="text-sm text-slate-300">
            {tr('Verifying credential signature...', 'Vérification de la signature...', 'A verificar assinatura da credencial...')}
          </p>
        </div>
      ) : badge ? (
        <div className="vantage-glass rounded-3xl p-8 sm:p-12 shadow-2xl space-y-8 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#2DD4BF]/12 blur-3xl"
          />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <VantageLogo size="lg" />
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-bold font-mono">
              <CheckCircle2 className="w-4 h-4" />
              <span>{tr('AUTHENTIC VERIFIED CREDENTIAL', 'CERTIFICAT AUTHENTIFIÉ', 'CREDENCIAL AUTENTICADA')}</span>
            </div>
          </div>

          <div className="relative z-10 space-y-2">
            <span className="font-serif italic text-lg text-[#F5B544] block">
              {badge.expressionArchetype}
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {badge.successTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-200 font-semibold">
              {tr('Awarded to:', 'Décerné à :', 'Atribuído a:')} {badge.candidateName}
              {badge.country ? ` · ${badge.country}` : ''}
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-[#0B1026]/80 rounded-2xl p-4">
              <span className="text-[11px] text-slate-400 block">
                {tr('Holland Code', 'Code Holland', 'Código Holland')}
              </span>
              <span className="text-xl font-extrabold font-mono text-[#2DD4BF]">
                {badge.hollandCode}
              </span>
            </div>
            <div className="bg-[#0B1026]/80 rounded-2xl p-4">
              <span className="text-[11px] text-slate-400 block">
                {tr('Cognitive %tile', 'Percentile Cog.', 'Percentil Cog.')}
              </span>
              <span className="text-xl font-extrabold font-mono text-[#F5B544] tabular-nums">
                {badge.cognitivePercentile}%
              </span>
            </div>
            <div className="bg-[#0B1026]/80 rounded-2xl p-4">
              <span className="text-[11px] text-slate-400 block">
                {tr('Potential IPQ', 'Potentiel IPQ', 'Potencial IPQ')}
              </span>
              <span className="text-xl font-extrabold font-mono text-cyan-300 tabular-nums">
                {badge.ipqScore}/100
              </span>
            </div>
            <div className="bg-[#0B1026]/80 rounded-2xl p-4">
              <span className="text-[11px] text-slate-400 block">
                {tr('Emotional Eq', 'Comp. Ém.', 'Comp. Emoc.')}
              </span>
              <span className="text-xl font-extrabold font-mono text-emerald-400 tabular-nums">
                {badge.emotionalPct}%
              </span>
            </div>
          </div>

          <div className="relative z-10 bg-[#0B1026]/70 rounded-2xl p-6 space-y-3">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400 block">
              {tr('Verified Assessment Executive Summary', 'Synthèse d’évaluation certifiée', 'Síntese Executiva Verificada')}
            </span>
            <p className="text-sm text-slate-200 leading-relaxed">{badge.successDescription}</p>
            {badge.competencyHighlights.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {badge.competencyHighlights.map((item) => (
                  <span
                    key={item}
                    className="px-3 py-1 rounded-lg bg-[#F5B544]/12 text-[#F5B544] text-xs font-semibold"
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 text-xs font-mono text-slate-400">
            <div>
              {tr('Verification Digest:', 'Empreinte :', 'Resumo Criptográfico:')} SHA-256 {badge.digest}
            </div>
            <div>
              {tr('Issued:', 'Délivré le :', 'Emitido em:')} {new Date(badge.issuedAt).toLocaleDateString()} ·{' '}
              {badge.completedModulesCount}/6 {tr('Modules Verified', 'Modules vérifiés', 'Módulos Verificados')}
            </div>
          </div>

          <div className="relative z-10 pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onStartAssessment}
              className="px-6 py-3 rounded-xl bg-[#2DD4BF] hover:bg-teal-300 text-[#0B1026] text-xs font-bold transition-colors"
            >
              {tr('Take the Vantage Assessment →', 'Passer l’évaluation Vantage →', 'Fazer a Avaliação Vantage →')}
            </button>
          </div>
        </div>
      ) : (
        <div className="vantage-glass rounded-3xl p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-[#F5B544] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-white">
              {tr('Credential Record Not Found', 'Certificat introuvable', 'Registo de Credencial Não Encontrado')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">{errorMsg}</p>
          </div>
          <button
            type="button"
            onClick={onBackHome}
            className="px-5 py-2.5 rounded-xl bg-[#2DD4BF] text-[#0B1026] text-xs font-bold"
          >
            {tr('Explore Vantage', 'Découvrir Vantage', 'Explorar Vantage')}
          </button>
        </div>
      )}
    </div>
  );
};
