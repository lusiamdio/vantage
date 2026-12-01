/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Success Badge Studio
 * Unlocks after completing all 6 psychometric assessment modules.
 * Exports high-resolution PNG and executive PDF credentials and shares across
 * LinkedIn, WhatsApp, Facebook, X, Instagram, and Telegram with a live verification link.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { jsPDF } from 'jspdf';
import {
  Award,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  RefreshCw,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { AssessmentResultRecord, UserProfile } from '../../types';
import { SupportedLanguage } from '../../services/i18n';
import { useI18n } from '../../services/i18nContext';
import {
  VantageSuccessBadge,
  generateVantageSuccessBadge,
  loadCachedBadge,
} from '../../services/badgeService';
import { VantageLogo } from '../common/VantageLogo';

interface SuccessBadgeStudioProps {
  results: AssessmentResultRecord;
  userProfile?: UserProfile | null;
  language: SupportedLanguage;
  topCareerTitle?: string;
  onStartAssessment?: () => void;
  onOpenVerification: (verificationId: string) => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number = 5
): number {
  const words = text.split(/\s+/);
  let line = '';
  let cursorY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = words[i];
      cursorY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        const remainder = [line, ...words.slice(i + 1)].join(' ');
        let clipped = remainder;
        while (ctx.measureText(`${clipped}…`).width > maxWidth && clipped.length > 4) {
          clipped = clipped.slice(0, -1).trim();
        }
        ctx.fillText(clipped === remainder ? remainder : `${clipped}…`, x, cursorY);
        return cursorY + lineHeight;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, cursorY);
    cursorY += lineHeight;
  }
  return cursorY;
}

function renderBadgeCanvas(badge: VantageSuccessBadge, labels: {
  credentialTag: string;
  verifiedSeal: string;
  hollandLabel: string;
  cognitiveLabel: string;
  ipqLabel: string;
  emotionalLabel: string;
  verifyPrompt: string;
}): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Deep indigo backdrop
  ctx.fillStyle = '#0B1026';
  ctx.fillRect(0, 0, 1200, 1200);

  // Soft teal & warm amber radial ambient glows
  const tealGlow = ctx.createRadialGradient(220, 180, 20, 220, 180, 620);
  tealGlow.addColorStop(0, 'rgba(45, 212, 191, 0.22)');
  tealGlow.addColorStop(1, 'rgba(11, 16, 38, 0)');
  ctx.fillStyle = tealGlow;
  ctx.fillRect(0, 0, 1200, 1200);

  const amberGlow = ctx.createRadialGradient(980, 1020, 20, 980, 1020, 560);
  amberGlow.addColorStop(0, 'rgba(245, 181, 68, 0.16)');
  amberGlow.addColorStop(1, 'rgba(11, 16, 38, 0)');
  ctx.fillStyle = amberGlow;
  ctx.fillRect(0, 0, 1200, 1200);

  // Concentric psychometric geometry rings on right side
  ctx.save();
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.11)';
  ctx.lineWidth = 2;
  [180, 260, 340].forEach((r) => {
    ctx.beginPath();
    ctx.arc(930, 380, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  // Frosted main card panel
  ctx.fillStyle = 'rgba(15, 23, 52, 0.88)';
  ctx.beginPath();
  ctx.roundRect(64, 64, 1072, 1072, 42);
  ctx.fill();

  // Top Header Row: Vantage Icon Emblem (transparent background) + Brand + Verification ID
  ctx.save();
  ctx.shadowColor = 'rgba(255, 255, 255, 0.25)';
  ctx.shadowBlur = 10;
  ctx.lineCap = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1B2559';
  ctx.beginPath();
  ctx.moveTo(120, 134);
  ctx.lineTo(144, 171);
  ctx.stroke();

  ctx.strokeStyle = '#14A39A';
  ctx.beginPath();
  ctx.moveTo(144, 171);
  ctx.lineTo(168, 134);
  ctx.stroke();

  ctx.fillStyle = '#F2A03D';
  ctx.beginPath();
  ctx.arc(144, 124, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px sans-serif';
  ctx.fillText('VANTAGE', 208, 146);

  ctx.fillStyle = '#2DD4BF';
  ctx.font = '600 18px monospace';
  ctx.fillText(labels.credentialTag.toUpperCase(), 208, 178);

  // Top-right Verified Pill
  ctx.fillStyle = 'rgba(45, 212, 191, 0.14)';
  ctx.beginPath();
  ctx.roundRect(790, 116, 298, 66, 20);
  ctx.fill();

  ctx.fillStyle = '#2DD4BF';
  ctx.font = '700 18px monospace';
  ctx.fillText(labels.verifiedSeal, 818, 145);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 17px monospace';
  ctx.fillText(badge.verificationId, 818, 170);

  // Expression Archetype & Success Title
  ctx.fillStyle = '#F5B544';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText(badge.expressionArchetype, 112, 266);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px sans-serif';
  const nextY = wrapCanvasText(ctx, badge.successTitle, 112, 326, 970, 56, 2);

  // Candidate Name
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 30px sans-serif';
  ctx.fillText(badge.candidateName, 112, nextY + 24);

  // Four Metric Cards
  const metricY = nextY + 62;
  const cardW = 228;
  const gap = 22;
  const metrics = [
    { label: labels.hollandLabel, value: badge.hollandCode, accent: '#2DD4BF' },
    { label: labels.cognitiveLabel, value: `${badge.cognitivePercentile}%`, accent: '#F5B544' },
    { label: labels.ipqLabel, value: `${badge.ipqScore}/100`, accent: '#38BDF8' },
    { label: labels.emotionalLabel, value: `${badge.emotionalPct}%`, accent: '#34D399' },
  ];

  metrics.forEach((m, idx) => {
    const mx = 112 + idx * (cardW + gap);
    ctx.fillStyle = 'rgba(11, 16, 38, 0.78)';
    ctx.beginPath();
    ctx.roundRect(mx, metricY, cardW, 118, 22);
    ctx.fill();

    ctx.fillStyle = m.accent;
    ctx.font = '800 36px monospace';
    ctx.fillText(m.value, mx + 22, metricY + 58);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 17px sans-serif';
    ctx.fillText(m.label, mx + 22, metricY + 92);
  });

  // Competency Highlights Row
  const hlY = metricY + 160;
  let hlX = 112;
  ctx.font = '600 18px sans-serif';
  badge.competencyHighlights.slice(0, 3).forEach((item) => {
    const w = Math.min(315, ctx.measureText(item).width + 38);
    if (hlX + w <= 1088) {
      ctx.fillStyle = 'rgba(245, 181, 68, 0.14)';
      ctx.beginPath();
      ctx.roundRect(hlX, hlY, w, 44, 14);
      ctx.fill();
      ctx.fillStyle = '#F5B544';
      ctx.fillText(item, hlX + 18, hlY + 28);
      hlX += w + 14;
    }
  });

  // Professional Success Description Box
  const descBoxY = hlY + 72;
  ctx.fillStyle = 'rgba(11, 16, 38, 0.68)';
  ctx.beginPath();
  ctx.roundRect(112, descBoxY, 976, 220, 26);
  ctx.fill();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '400 24px sans-serif';
  wrapCanvasText(ctx, badge.successDescription, 144, descBoxY + 54, 912, 36, 5);

  // Bottom Verification Footer
  const footerY = 1004;
  ctx.fillStyle = 'rgba(45, 212, 191, 0.10)';
  ctx.beginPath();
  ctx.roundRect(112, footerY, 976, 92, 22);
  ctx.fill();

  ctx.fillStyle = '#2DD4BF';
  ctx.font = '700 17px monospace';
  ctx.fillText(labels.verifyPrompt, 140, footerY + 34);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '500 18px monospace';
  const shortUrl =
    badge.verificationUrl.length > 64
      ? `${badge.verificationUrl.slice(0, 61)}...`
      : badge.verificationUrl;
  ctx.fillText(shortUrl, 140, footerY + 66);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 16px monospace';
  ctx.fillText(`SHA-256 ${badge.digest.slice(0, 12)}`, 880, footerY + 66);

  return canvas;
}

export const SuccessBadgeStudio: React.FC<SuccessBadgeStudioProps> = ({
  results,
  userProfile,
  language,
  topCareerTitle,
  onStartAssessment,
  onOpenVerification,
}) => {
  const { tr } = useI18n();
  const prefersReduced = useReducedMotion();

  const completedCount = results.assessedCategories?.length || 0;
  const allAssessmentsCompleted = completedCount >= 6;

  const [badge, setBadge] = useState<VantageSuccessBadge | null>(() => loadCachedBadge(results.id));
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const showTempFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const handleGenerateBadge = useCallback(async () => {
    if (!allAssessmentsCompleted || isGenerating) return;
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const generated = await generateVantageSuccessBadge({
        results,
        userProfile,
        language,
        topCareerTitle,
      });
      setBadge(generated);
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          tr(
            'Unable to issue the Vantage Success Badge right now. Please try again.',
            'Impossible de générer le badge de réussite Vantage pour le moment.',
            'Não foi possível gerar o Distintivo de Sucesso Vantage neste momento.'
          )
      );
    } finally {
      setIsGenerating(false);
    }
  }, [allAssessmentsCompleted, isGenerating, language, results, topCareerTitle, tr, userProfile]);

  useEffect(() => {
    const cached = loadCachedBadge(results.id);
    if (cached) {
      setBadge(cached);
    } else if (allAssessmentsCompleted) {
      handleGenerateBadge();
    }
    // Only auto-trigger when result ID or completion changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results.id, allAssessmentsCompleted]);

  const buildBadgeCanvas = () => {
    if (!badge) return null;
    return renderBadgeCanvas(badge, {
      credentialTag: tr('Vantage Success Badge', 'Badge de Réussite Vantage', 'Distintivo de Sucesso Vantage'),
      verifiedSeal: tr('VERIFIED CREDENTIAL', 'CERTIFICAT VÉRIFIÉ', 'CREDENCIAL VERIFICADA'),
      hollandLabel: tr('Holland Code', 'Code Holland', 'Código Holland'),
      cognitiveLabel: tr('Cognitive %tile', 'Percentile Cognitif', 'Percentil Cognitivo'),
      ipqLabel: tr('Potential IPQ', 'Potentiel IPQ', 'Potencial IPQ'),
      emotionalLabel: tr('Emotional Eq', 'Compétence Ém.', 'Inteligência Em.'),
      verifyPrompt: tr('OFFICIAL VERIFICATION LINK', 'LIEN DE VÉRIFICATION OFFICIEL', 'LINK OFICIAL DE VERIFICAÇÃO'),
    });
  };

  const handleDownloadPng = () => {
    const canvas = buildBadgeCanvas();
    if (!canvas || !badge) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `vantage-success-badge-${badge.verificationId}.png`;
    a.click();
    showTempFeedback(
      tr('PNG badge downloaded.', 'Badge PNG téléchargé.', 'Distintivo PNG descarregado.')
    );
  };

  const handleDownloadPdf = () => {
    const canvas = buildBadgeCanvas();
    if (!canvas || !badge) return;
    const imgData = canvas.toDataURL('image/png');

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'a4',
    });

    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    // Deep indigo A4 backdrop
    doc.setFillColor(11, 16, 38);
    doc.rect(0, 0, pageW, pageH, 'F');

    // Embed crisp rendered badge artwork centered at top
    const imgSize = 370;
    doc.addImage(imgData, 'PNG', (pageW - imgSize) / 2, 36, imgSize, imgSize);

    // Executive Certificate Body below badge image
    let y = 434;
    doc.setTextColor(45, 212, 191);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(
      tr(
        'OFFICIAL VANTAGE SUCCESS CREDENTIAL DOSSIER',
        'DOSSIER OFFICIEL DE RÉUSSITE VANTAGE',
        'DOSSIÊ OFICIAL DE SUCESSO VANTAGE'
      ),
      54,
      y
    );

    y += 22;
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    const titleLines = doc.splitTextToSize(badge.successTitle, pageW - 108);
    doc.text(titleLines, 54, y);
    y += titleLines.length * 22 + 6;

    doc.setTextColor(245, 181, 68);
    doc.setFont('times', 'italic');
    doc.setFontSize(13);
    doc.text(`${badge.candidateName} · ${badge.expressionArchetype}`, 54, y);

    y += 24;
    doc.setTextColor(226, 232, 240);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const descLines = doc.splitTextToSize(badge.successDescription, pageW - 108);
    doc.text(descLines, 54, y);
    y += descLines.length * 16 + 18;

    // Competency Highlights
    if (badge.competencyHighlights.length > 0) {
      doc.setTextColor(45, 212, 191);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(
        tr('VERIFIED COMPETENCY HIGHLIGHTS:', 'POINTS FORTS CERTIFIÉS :', 'COMPETÊNCIAS VERIFICADAS:'),
        54,
        y
      );
      y += 16;
      doc.setTextColor(203, 213, 225);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.text(badge.competencyHighlights.join('   •   '), 54, y);
      y += 26;
    }

    // Verification Box at bottom
    doc.setFillColor(18, 28, 64);
    doc.roundedRect(54, y, pageW - 108, 78, 10, 10, 'F');

    doc.setTextColor(45, 212, 191);
    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.text(
      `${tr('VERIFICATION ID:', 'ID DE VÉRIFICATION :', 'ID DE VERIFICAÇÃO:')} ${badge.verificationId}   |   SHA-256: ${badge.digest}`,
      70,
      y + 26
    );

    doc.setTextColor(248, 250, 252);
    doc.setFont('courier', 'normal');
    doc.setFontSize(9.5);
    doc.textWithLink(badge.verificationUrl, 70, y + 48, { url: badge.verificationUrl });

    doc.setTextColor(148, 163, 184);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      `${tr('Issued on', 'Délivré le', 'Emitido em')} ${new Date(badge.issuedAt).toLocaleDateString()} · ${tr('All 6 Psychometric Modules Verified', 'Tous les 6 modules psychométriques validés', 'Todos os 6 Módulos Psicométricos Verificados')}`,
      70,
      y + 66
    );

    doc.save(`vantage-success-badge-${badge.verificationId}.pdf`);
    showTempFeedback(
      tr('PDF credential downloaded.', 'Certificat PDF téléchargé.', 'Certificado PDF descarregado.')
    );
  };

  const fullShareMessage = badge
    ? `${badge.socialPostCopy}\n\n${tr('Verify credential:', 'Vérifier le certificat :', 'Verificar credencial:')} ${badge.verificationUrl}`
    : '';

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showTempFeedback(label);
    } catch {
      showTempFeedback(
        tr('Ready — select and copy text manually.', 'Prêt — copiez le texte manuellement.', 'Pronto — copie o texto manualmente.')
      );
    }
  };

  const handleInstagramShare = async () => {
    if (!badge) return;
    const canvas = buildBadgeCanvas();
    if (!canvas) return;

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        const file = new File([blob], `vantage-success-badge-${badge.verificationId}.png`, {
          type: 'image/png',
        });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: badge.successTitle,
            text: fullShareMessage,
            url: badge.verificationUrl,
            files: [file],
          });
          showTempFeedback(
            tr('Shared badge card & verification caption.', 'Badge et texte partagés.', 'Distintivo e legenda partilhados.')
          );
          return;
        }
      }
    } catch {
      // Fall through to PNG download + caption copy
    }

    handleDownloadPng();
    await handleCopy(
      fullShareMessage,
      tr(
        'Instagram ready: 1200×1200 PNG downloaded & post caption with verification link copied.',
        'Prêt pour Instagram : PNG téléchargé et légende avec lien de vérification copiée.',
        'Pronto para Instagram: PNG descarregado e legenda com link de verificação copiada.'
      )
    );
  };

  const encodedUrl = badge ? encodeURIComponent(badge.verificationUrl) : '';
  const encodedText = encodeURIComponent(fullShareMessage);
  const encodedShortText = badge ? encodeURIComponent(badge.socialPostCopy) : '';

  const socialLinks = badge
    ? [
        {
          id: 'linkedin',
          label: 'LinkedIn',
          href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
          bg: 'bg-[#0A66C2]/20 hover:bg-[#0A66C2]/35 text-sky-300',
        },
        {
          id: 'whatsapp',
          label: 'WhatsApp',
          href: `https://wa.me/?text=${encodedText}`,
          bg: 'bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300',
        },
        {
          id: 'facebook',
          label: 'Facebook',
          href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedShortText}`,
          bg: 'bg-blue-500/20 hover:bg-blue-500/35 text-blue-300',
        },
        {
          id: 'x',
          label: 'X',
          href: `https://twitter.com/intent/tweet?text=${encodedShortText}&url=${encodedUrl}`,
          bg: 'bg-slate-800 hover:bg-slate-700 text-white',
        },
        {
          id: 'telegram',
          label: 'Telegram',
          href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedShortText}`,
          bg: 'bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-300',
        },
      ]
    : [];

  return (
    <motion.section
      id="vantage-success-badge-section"
      initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={prefersReduced ? { duration: 0 } : { duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="vantage-glass rounded-3xl p-6 sm:p-10 shadow-2xl space-y-8 relative overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#2DD4BF]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#F5B544]/10 blur-3xl"
      />

      {/* Section Header */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2.5 text-xs font-mono text-[#2DD4BF] uppercase tracking-wider font-semibold">
            <Award className="w-4 h-4 text-[#F5B544]" />
            <span>
              {tr('Vantage Success Badge', 'Badge de Réussite Vantage', 'Distintivo de Sucesso Vantage')}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {tr(
              'Verified Psychometric Completion Credential',
              'Certificat de Réussite Psychométrique Vérifié',
              'Credencial Verificada de Conclusão Psicométrica'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            {tr(
              'Export your official Vantage Success Badge as a high-resolution PNG or verified PDF dossier and share it with an authentic verification link.',
              'Exportez votre badge officiel Vantage en PNG haute résolution ou en dossier PDF vérifié, et partagez-le avec un lien de vérification authentique.',
              'Exporte o seu distintivo oficial Vantage em PNG de alta resolução ou dossiê PDF verificado e partilhe com um link oficial de verificação.'
            )}
          </p>
        </div>

        {allAssessmentsCompleted && (
          <button
            type="button"
            onClick={handleGenerateBadge}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-[#2DD4BF] transition-colors shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>
              {isGenerating
                ? tr('Generating Credential...', 'Génération du badge...', 'A gerar distintivo...')
                : badge
                  ? tr('Refresh Success Badge', 'Actualiser le badge', 'Atualizar Distintivo')
                  : tr('Generate Success Badge', 'Générer le badge', 'Gerar Distintivo')}
            </span>
          </button>
        )}
      </div>

      {/* Incomplete Assessment Gate */}
      {!allAssessmentsCompleted && (
        <div className="relative z-10 bg-[#0B1026]/70 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="text-xs font-mono text-[#F5B544] font-semibold">
              {tr('Modules Completed:', 'Modules complétés :', 'Módulos Concluídos:')} {completedCount} / 6
            </div>
            <p className="text-sm text-slate-200 leading-relaxed max-w-xl">
              {tr(
                'Complete all 6 psychometric assessment modules to unlock your official downloadable Vantage Success Badge and public verification link.',
                'Complétez les 6 modules d’évaluation psychométrique pour débloquer votre badge officiel téléchargeable et votre lien de vérification.',
                'Conclua todos os 6 módulos da avaliação psicométrica para desbloquear o seu Distintivo de Sucesso Vantage oficial e o link de verificação.'
              )}
            </p>
          </div>
          {onStartAssessment && (
            <button
              type="button"
              onClick={onStartAssessment}
              className="px-5 py-3 rounded-xl bg-[#2DD4BF] hover:bg-teal-300 text-[#0B1026] text-xs font-bold transition-colors shrink-0"
            >
              {tr('Complete All 6 Assessments →', 'Compléter les 6 évaluations →', 'Concluir as 6 Avaliações →')}
            </button>
          )}
        </div>
      )}

      {/* Loading State */}
      {allAssessmentsCompleted && isGenerating && !badge && (
        <div className="relative z-10 bg-[#0B1026]/65 rounded-2xl p-10 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#2DD4BF]/15 flex items-center justify-center">
            <RefreshCw className="w-5 h-5 text-[#2DD4BF] animate-spin" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">
              {tr(
                'Synthesizing Your Vantage Success Badge',
                'Création de votre Badge de Réussite Vantage',
                'A sintetizar o seu Distintivo de Sucesso Vantage'
              )}
            </h3>
            <p className="text-xs text-slate-400">
              {tr(
                'Compiling your psychometric highlights, executive summary, and cryptographic verification seal...',
                'Compilation de vos points forts psychométriques, synthèse exécutive et sceau de vérification...',
                'A compilar os seus destaques psicométricos, resumo executivo e selo de verificação criptográfica...'
              )}
            </p>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {errorMsg && (
        <div className="relative z-10 bg-amber-950/40 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-amber-200">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={handleGenerateBadge}
            className="px-4 py-2 rounded-xl bg-[#F5B544] text-[#0B1026] font-bold shrink-0"
          >
            {tr('Retry', 'Réessayer', 'Tentar novamente')}
          </button>
        </div>
      )}

      {/* Ready Badge Display + Export + Social Share */}
      {allAssessmentsCompleted && badge && (
        <div className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Left 7 Columns: Official Badge Visual Card */}
          <div className="xl:col-span-7 bg-[#0B1026] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 right-0 w-64 h-64 rounded-full bg-[#2DD4BF]/10 blur-3xl"
            />

            {/* Badge Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
              <VantageLogo size="md" />
              <div className="px-3.5 py-2 rounded-xl bg-[#2DD4BF]/12 text-right">
                <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#2DD4BF] uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{tr('Verified Credential', 'Certificat Vérifié', 'Credencial Verificada')}</span>
                </div>
                <div className="text-xs font-mono text-slate-200 mt-0.5">{badge.verificationId}</div>
              </div>
            </div>

            {/* Badge Archetype & Title */}
            <div className="space-y-2 relative z-10">
              <span className="font-serif italic text-base text-[#F5B544] block">
                {badge.expressionArchetype}
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                {badge.successTitle}
              </h3>
              <p className="text-sm font-semibold text-slate-200">
                {badge.candidateName}
                {badge.country ? ` · ${badge.country}` : ''}
              </p>
            </div>

            {/* 4 Psychometric Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 relative z-10">
              <div className="bg-slate-900/90 rounded-2xl p-3.5">
                <span className="text-[11px] text-slate-400 block">
                  {tr('Holland Code', 'Code Holland', 'Código Holland')}
                </span>
                <span className="text-lg font-extrabold font-mono text-[#2DD4BF]">
                  {badge.hollandCode}
                </span>
              </div>
              <div className="bg-slate-900/90 rounded-2xl p-3.5">
                <span className="text-[11px] text-slate-400 block">
                  {tr('Cognitive %tile', 'Percentile Cog.', 'Percentil Cog.')}
                </span>
                <span className="text-lg font-extrabold font-mono text-[#F5B544] tabular-nums">
                  {badge.cognitivePercentile}%
                </span>
              </div>
              <div className="bg-slate-900/90 rounded-2xl p-3.5">
                <span className="text-[11px] text-slate-400 block">
                  {tr('Potential IPQ', 'Potentiel IPQ', 'Potencial IPQ')}
                </span>
                <span className="text-lg font-extrabold font-mono text-cyan-300 tabular-nums">
                  {badge.ipqScore}/100
                </span>
              </div>
              <div className="bg-slate-900/90 rounded-2xl p-3.5">
                <span className="text-[11px] text-slate-400 block">
                  {tr('Emotional Eq', 'Comp. Ém.', 'Comp. Emoc.')}
                </span>
                <span className="text-lg font-extrabold font-mono text-emerald-400 tabular-nums">
                  {badge.emotionalPct}%
                </span>
              </div>
            </div>

            {/* Competency Highlights */}
            {badge.competencyHighlights.length > 0 && (
              <div className="flex flex-wrap gap-2 relative z-10">
                {badge.competencyHighlights.map((item) => (
                  <span
                    key={item}
                    className="px-3 py-1.5 rounded-xl bg-[#F5B544]/12 text-[#F5B544] text-xs font-semibold"
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}

            {/* Professional Success Description */}
            <div className="bg-slate-900/75 rounded-2xl p-5 space-y-2 relative z-10">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
                {tr('Professional Success Summary', 'Description professionnelle de réussite', 'Descrição Profissional de Sucesso')}
              </span>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {badge.successDescription}
              </p>
            </div>

            {/* Verification URL Bar */}
            <div className="bg-[#2DD4BF]/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
              <div className="min-w-0">
                <span className="text-[10px] font-mono text-[#2DD4BF] uppercase tracking-wider font-bold block">
                  {tr('Verification Link', 'Lien de vérification', 'Link de Verificação')}
                </span>
                <span className="text-xs font-mono text-slate-100 truncate block">
                  {badge.verificationUrl}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      badge.verificationUrl,
                      tr('Verification link copied.', 'Lien de vérification copié.', 'Link de verificação copiado.')
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white transition-colors"
                >
                  <Copy className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <span>{tr('Copy', 'Copier', 'Copiar')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenVerification(badge.verificationId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2DD4BF] hover:bg-teal-300 text-[#0B1026] text-xs font-bold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{tr('Verify Page', 'Page vérifiée', 'Verificar')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Downloads (PNG / PDF) + All 6 Social Media Share Targets */}
          <div className="xl:col-span-5 space-y-6">
            {/* Download Actions */}
            <div className="bg-[#0B1026]/80 rounded-2xl p-6 space-y-4">
              <h4 className="text-sm font-bold text-white">
                {tr('Download Official Badge', 'Télécharger le badge officiel', 'Descarregar Distintivo Oficial')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#2DD4BF] hover:bg-teal-300 text-[#0B1026] text-xs font-bold transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>{tr('Download PNG', 'Télécharger PNG', 'Descarregar PNG')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#F5B544] hover:bg-amber-300 text-[#0B1026] text-xs font-bold transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>{tr('Download PDF', 'Télécharger PDF', 'Descarregar PDF')}</span>
                </button>
              </div>
            </div>

            {/* Social Media Post Preview */}
            <div className="bg-[#0B1026]/80 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-[#2DD4BF]" />
                  <h4 className="text-sm font-bold text-white">
                    {tr('Share Success Post', 'Partager la réussite', 'Partilhar Conquista')}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      fullShareMessage,
                      tr(
                        'Success post & verification link copied.',
                        'Publication et lien de vérification copiés.',
                        'Publicação e link de verificação copiados.'
                      )
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2DD4BF] hover:text-white transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{tr('Copy Post', 'Copier le texte', 'Copiar Texto')}</span>
                </button>
              </div>

              <div className="bg-slate-900/90 rounded-xl p-4 text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                {fullShareMessage}
              </div>

              {/* 6 Requested Social Media Platforms */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                {socialLinks.map((platform) => (
                  <a
                    key={platform.id}
                    href={platform.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors ${platform.bg}`}
                  >
                    <span>{platform.label}</span>
                    <ExternalLink className="w-3 h-3 opacity-80" />
                  </a>
                ))}
                <button
                  type="button"
                  onClick={handleInstagramShare}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold bg-pink-500/20 hover:bg-pink-500/35 text-pink-300 transition-colors"
                >
                  <span>Instagram</span>
                  <Download className="w-3 h-3 opacity-80" />
                </button>
              </div>

              {feedbackMsg && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-medium">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{feedbackMsg}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
};
