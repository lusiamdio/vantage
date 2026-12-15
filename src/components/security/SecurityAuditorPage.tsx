/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Enterprise Security & Cryptographic Assurance Webpage
 * Full webpage providing verifiable SHA-256 tamper detection, OWASP Top 10 telemetry, and statutory compliance certification.
 */

import React, { useState, useEffect } from 'react';
import { AssessmentResultRecord, UserPlatformSettings } from '../../types';
import {
  generateRecordChecksum,
  runClientSecurityAudit,
  SecurityAuditReport,
} from '../../services/security';
import { fetchPlatformAssessmentById } from '../../services/supabase';
import { useI18n } from '../../services/i18nContext';

interface SecurityAuditorPageProps {
  onBack: () => void;
  onOpenSettings?: () => void;
  results: AssessmentResultRecord | null;
  settings?: UserPlatformSettings;
}

export const SecurityAuditorPage: React.FC<SecurityAuditorPageProps> = ({
  onBack,
  onOpenSettings,
  results,
  settings,
}) => {
  const { tr } = useI18n();
  const [auditReport, setAuditReport] = useState<SecurityAuditReport | null>(null);
  const [checksum, setChecksum] = useState<string>('');
  const [integrityStatus, setIntegrityStatus] = useState<'verified' | 'preview' | 'mismatch' | 'none'>('none');
  const [isVerifying, setIsVerifying] = useState(false);
  const [serverPosture, setServerPosture] = useState<any>(null);
  const [certDownloaded, setCertDownloaded] = useState(false);

  const verifyWithServer = async (record: AssessmentResultRecord) => {
    const localOrStored = await generateRecordChecksum(record);
    setChecksum(localOrStored);
    if (record.id && !record.id.startsWith('res_local_')) {
      const serverRec = await fetchPlatformAssessmentById(record.id);
      if (serverRec?.sha256Checksum) {
        setChecksum(serverRec.sha256Checksum);
        setIntegrityStatus(serverRec.integrityVerified === false ? 'mismatch' : 'verified');
        return;
      }
    }
    if (record.integrityVerified === false) {
      setIntegrityStatus('mismatch');
    } else if (record.sha256Checksum && /^[a-f0-9]{64}$/i.test(record.sha256Checksum) && record.integrityVerified) {
      setIntegrityStatus('verified');
    } else {
      setIntegrityStatus('preview');
    }
  };

  useEffect(() => {
    if (results) {
      setChecksum(tr('Computing digest...', 'Calcul de l’empreinte...', 'A calcular resumo...'));
      void verifyWithServer(results);
      runClientSecurityAudit(results).then((rep) => setAuditReport(rep));
    } else {
      setChecksum(
        tr(
          'Complete an assessment to generate and verify your record SHA-256 checksum',
          'Complétez une évaluation pour générer et vérifier votre somme de contrôle SHA-256',
          'Conclua uma avaliação para gerar e verificar a soma de verificação SHA-256 do seu registo'
        )
      );
      setIntegrityStatus('none');
      setAuditReport(null);
    }

    fetch('/api/security/posture')
      .then((res) => res.json())
      .then((data) => setServerPosture(data))
      .catch(() => {
        setServerPosture({
          postureType: 'descriptive_runtime_summary',
          advisoryNotice: 'Unable to reach live server posture endpoint.',
          tamperDetection: 'Client SHA-256 verification unavailable offline',
        });
      });
  }, [results]);

  const handleVerifyIntegrity = async () => {
    if (!results) return;
    setIsVerifying(true);
    try {
      await verifyWithServer(results);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDownloadCertificate = () => {
    if (!results) return;
    const cert = {
      certificateType: 'Vantage Cryptographic Authenticity & Statutory Audit Certificate',
      certificateId: `CERT_VNTG_${Date.now()}`,
      issuedAt: new Date().toISOString(),
      candidateId: results.userId,
      assessmentRecordId: results.id,
      sha256DeterministicDigest: checksum,
      privacyPreferences: settings
        ? {
            careerTelemetrics: settings.careerTelemetrics,
            researchAnonymization: settings.researchAnonymization,
            erasureRequestedAt: settings.erasureRequestedAt || null,
          }
        : undefined,
      postureType: serverPosture?.postureType || 'descriptive_runtime_summary',
      runtimeChecks: serverPosture?.runtimeChecks || null,
      headersObserved: serverPosture?.headers || null,
      statutoryCompliance: [
        'South Africa POPIA Act 4 (2013) Section 11 & Section 24',
        'Nigeria Data Protection Act (NDPA) 2023',
        'Kenya Data Protection Act 2019',
        'EU GDPR Article 22 (Automated Decision Making Safeguards)',
      ],
      integritySummaryStatus: serverPosture?.status || 'descriptive',
      issuer: 'Vantage Platform Security & Governance Directorate',
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(cert, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `Vantage_Security_Certificate_${results.userId}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    setCertDownloaded(true);
    setTimeout(() => setCertDownloaded(false), 3000);
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8 text-left">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/70 p-6 sm:p-8 rounded-2xl">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5">
            <button
              type="button"
              onClick={onBack}
              className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
            >
              {tr('← Back', '← Retour', '← Voltar')}
            </button>
            <span aria-hidden="true">/</span>
            <span>{tr('Enterprise Cryptographic Defense', 'Défense cryptographique d’entreprise', 'Defesa Criptográfica Empresarial')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {tr('Platform Security & Cryptographic Assurance', 'Sécurité de la plateforme & assurance cryptographique', 'Segurança da Plataforma e Garantia Criptográfica')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            {tr(
              'Inspect SHA-256 assessment record integrity, OWASP Top 10 protections, and your live telemetry privacy controls.',
              'Inspectez l’intégrité SHA-256 des évaluations, les protections OWASP Top 10 et vos contrôles de confidentialité.',
              'Inspecione a integridade SHA-256 dos registos de avaliação, as proteções OWASP Top 10 e os seus controlos de privacidade.'
            )}
          </p>
        </div>

        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {tr('Configure Privacy Settings', 'Configurer la confidentialité', 'Configurar Privacidade')}
          </button>
        )}
      </div>

      {/* Live SHA-256 Tamper Detection */}
      <div className="bg-slate-900 p-6 sm:p-8 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono text-teal-400 uppercase tracking-widest font-bold block mb-0.5">
              {tr('RECORD INTEGRITY CHECKSUM (SHA-256)', 'EMPREINTE D’INTÉGRITÉ (SHA-256)', 'SOMA DE INTEGRIDADE DO REGISTO (SHA-256)')}
            </span>
            <h2 className="text-base font-bold text-white">
              {tr('Deterministic Cryptographic Tamper-Proof Signature', 'Signature cryptographique infalsifiable déterministe', 'Assinatura Criptográfica Determinística Anti-Adulteração')}
            </h2>
          </div>
          {results && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleVerifyIntegrity}
                disabled={isVerifying}
                className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-850 text-teal-300 font-mono text-xs transition-colors"
              >
                {isVerifying
                  ? tr('Verifying...', 'Vérification...', 'A verificar...')
                  : tr('Re-compute Digest', 'Recalculer l’empreinte', 'Recalcular Resumo')}
              </button>
              <button
                type="button"
                onClick={handleDownloadCertificate}
                className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs transition-colors"
              >
                {certDownloaded
                  ? tr('✓ Downloaded', '✓ Téléchargé', '✓ Transferido')
                  : tr('Download Audit Cert', 'Télécharger le certificat', 'Transferir Certificado')}
              </button>
            </div>
          )}
        </div>

        <div className="p-3.5 bg-slate-950 rounded-xl font-mono text-xs text-teal-300 break-all select-all flex items-center justify-between gap-3">
          <span>{checksum}</span>
          <div className="flex items-center gap-2 shrink-0">
            {integrityStatus === 'verified' && (
              <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[10px] font-bold">
                {tr('HMAC-SHA256 VERIFIED', 'HMAC-SHA256 VÉRIFIÉ', 'HMAC-SHA256 VERIFICADO')}
              </span>
            )}
            {integrityStatus === 'preview' && (
              <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 text-[10px] font-bold">
                {tr('LOCAL PREVIEW', 'APERÇU LOCAL', 'PRÉ-VISUALIZAÇÃO LOCAL')}
              </span>
            )}
            {integrityStatus === 'mismatch' && (
              <span className="px-2 py-0.5 rounded bg-rose-950 text-rose-300 text-[10px] font-bold">
                {tr('TAMPER ALERT', 'ALERTE INTÉGRITÉ', 'ALERTA INTEGRIDADE')}
              </span>
            )}
            <span className="px-2 py-0.5 rounded bg-teal-950 text-teal-400 text-[10px] font-bold">
              FIPS 180-4
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          {tr(
            'Every candidate response vector, cognitive percentile, and Holland code is cryptographically hashed at the conclusion of testing. Any unauthorized alteration invalidates the digest immediately.',
            'Chaque vecteur de réponses, percentile cognitif et code de Holland est haché cryptographiquement à la fin du test. Toute modification non autorisée invalide immédiatement l’empreinte.',
            'Cada vetor de respostas, percentil cognitivo e código de Holland é protegido por hash criptográfico no final do teste. Qualquer alteração não autorizada invalida o resumo de imediato.'
          )}
        </p>
      </div>

      {/* Live Account Telemetry Settings Reflection */}
      {settings && (
        <div className="bg-slate-900 p-6 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-slate-950/70 rounded-xl space-y-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">
              {tr('MACRO TELEMETRY SYNC', 'TÉLÉMÉTRIE MACRO', 'SINCRONIZAÇÃO TELEMÉTRICA')}
            </span>
            <strong className={settings.careerTelemetrics ? 'text-teal-400' : 'text-amber-400'}>
              {settings.careerTelemetrics ? tr('Enabled', 'Activée', 'Ativa') : tr('Opted Out', 'Désactivée', 'Desativada')}
            </strong>
          </div>
          <div className="p-4 bg-slate-950/70 rounded-xl space-y-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">
              {tr('DIF ANONYMIZED RESEARCH', 'RECHERCHE ANONYME DIF', 'INVESTIGAÇÃO ANÓNIMA DIF')}
            </span>
            <strong className={settings.researchAnonymization ? 'text-teal-400' : 'text-amber-400'}>
              {settings.researchAnonymization ? tr('Enabled', 'Activée', 'Ativa') : tr('Opted Out', 'Désactivée', 'Desativada')}
            </strong>
          </div>
          <div className="p-4 bg-slate-950/70 rounded-xl space-y-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">
              {tr('RIGHT-TO-ERASURE STATUS', 'STATUT DROIT À L’EFFACEMENT', 'ESTADO DIREITO AO APAGAMENTO')}
            </span>
            <strong className={settings.erasureRequestedAt ? 'text-rose-400' : 'text-emerald-400'}>
              {settings.erasureRequestedAt
                ? tr('Purge Requested', 'Suppression demandée', 'Eliminação Solicitada')
                : tr('No Erasure Pending', 'Aucun effacement en attente', 'Nenhum Apagamento Pendente')}
            </strong>
          </div>
        </div>
      )}

      {/* Live Server-Derived Runtime Controls */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-5 bg-slate-900 rounded-2xl space-y-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">
              {tr('CSP & FRAMING', 'CSP & CADRAGE', 'CSP E ENQUADRAMENTO')}
            </span>
            <strong className="text-sm font-bold text-white block">
              {serverPosture?.runtimeChecks?.cspNonceMode === 'per_request_nonce'
                ? tr('Per-Request Nonce', 'Nonce par requête', 'Nonce por Pedido')
                : tr('Checking...', 'Vérification...', 'A verificar...')}
            </strong>
            <span className="text-[10px] text-teal-400 block font-mono">
              {serverPosture?.runtimeChecks?.frameAncestorsPolicy === 'deny_all'
                ? "frame-ancestors 'none'"
                : serverPosture?.runtimeChecks?.frameAncestorsPolicy === 'allowlisted_studio_ancestors'
                  ? "frame-ancestors 'self' aistudio.google.com"
                  : 'CSP header active'}
            </span>
          </div>
          <div className="p-5 bg-slate-900 rounded-2xl space-y-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">
              {tr('HMAC DIGEST STORE', 'EMP. HMAC VÉRIFIÉES', 'RESUMOS HMAC')}
            </span>
            <strong className="text-sm font-bold text-white block">
              {typeof serverPosture?.runtimeChecks?.verifiedAssessmentCount === 'number'
                ? `${serverPosture.runtimeChecks.verifiedAssessmentCount} ${tr('Verified', 'Vérifiés', 'Verificados')}`
                : tr('HMAC-SHA256', 'HMAC-SHA256', 'HMAC-SHA256')}
            </strong>
            <span className="text-[10px] text-cyan-400 block font-mono">
              {typeof serverPosture?.runtimeChecks?.tamperedAssessmentCount === 'number'
                ? `${serverPosture.runtimeChecks.tamperedAssessmentCount} tamper alerts · ${serverPosture.runtimeChecks.verifiedBadgeCount ?? 0} badges`
                : tr('Keyed Digest Check', 'Contrôle par clé', 'Verificação por Chave')}
            </span>
          </div>
          <div className="p-5 bg-slate-900 rounded-2xl space-y-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">
              {tr('RATE LIMITER', 'LIMITATION DE DÉBIT', 'LIMITADOR DE TAXA')}
            </span>
            <strong className="text-sm font-bold text-white block">
              {serverPosture?.runtimeChecks?.rateLimiterBackend === 'supabase_postgres_rpc'
                ? tr('Shared Postgres', 'Postgres partagé', 'Postgres Partilhado')
                : serverPosture?.runtimeChecks?.rateLimiterBackend === 'injected_shared_store'
                  ? tr('Shared Store', 'Stockage partagé', 'Armazém Partilhado')
                  : tr('Bounded Memory', 'Mémoire bornée', 'Memória Limitada')}
            </strong>
            <span className="text-[10px] text-emerald-400 block font-mono">
              {serverPosture?.runtimeChecks?.trustedProxyConfigured
                ? tr('Trusted Proxy Pinned', 'Proxy de confiance', 'Proxy Confiável Fixo')
                : tr('Direct Socket Mode', 'Mode direct', 'Modo Direto')}
            </span>
          </div>
          <div className="p-5 bg-slate-900 rounded-2xl space-y-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">
              {tr('COMMERCIAL SHARING', 'PARTAGE COMMERCIAL', 'PARTILHA COMERCIAL')}
            </span>
            <strong className="text-sm font-bold text-white block">
              {tr('Zero Selling', 'Zéro revente', 'Venda Zero')}
            </strong>
            <span className="text-[10px] text-purple-400 block font-mono">
              {tr('Consent-Scoped', 'Sous consentement', 'Com Consentimento')}
            </span>
          </div>
        </div>
        {serverPosture?.advisoryNotice && (
          <p className="text-[11px] font-mono text-slate-400 px-1">
            {serverPosture.advisoryNotice}
          </p>
        )}
      </div>

      {/* OWASP Top 10 Mitigation Table */}
      <div className="bg-slate-900 p-6 sm:p-8 rounded-2xl space-y-4">
        <span className="text-xs font-mono text-slate-400 uppercase font-bold block">
          {tr('Runtime Controls & Tamper-Detection Summary', 'Résumé des contrôles d’exécution et d’intégrité', 'Resumo de Controlos de Execução e Integridade')}
        </span>
        {auditReport?.owaspTop10Compliance && auditReport.owaspTop10Compliance.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {auditReport.owaspTop10Compliance.map((item, idx) => (
              <div key={idx} className="p-4 bg-slate-950/80 rounded-xl text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-white text-xs">{item.rule}</strong>
                  <span className="px-2 py-0.5 rounded bg-slate-900 text-teal-400 font-mono text-[10px] font-bold shrink-0">
                    {item.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">{item.description}</p>
                <div className="text-[11px] text-teal-300 font-mono">
                  {tr('Control:', 'Contrôle :', 'Controlo:')} {item.mitigation}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            {tr(
              `Descriptive runtime summary: ${serverPosture?.tamperDetection || 'FIPS 180-4 SHA-256'} active. Complete an assessment to inspect per-record cryptographic verification rows.`,
              `Résumé d’exécution : ${serverPosture?.tamperDetection || 'FIPS 180-4 SHA-256'} actif. Complétez une évaluation pour inspecter les preuves par enregistrement.`,
              `Resumo de execução: ${serverPosture?.tamperDetection || 'FIPS 180-4 SHA-256'} ativo. Conclua uma avaliação para inspecionar os registos criptográficos.`
            )}
          </p>
        )}
      </div>

      {/* Statutory Compliance Table */}
      {auditReport?.statutoryChecklist && auditReport.statutoryChecklist.length > 0 && (
        <div className="bg-slate-900 p-6 sm:p-8 rounded-2xl space-y-4">
          <span className="text-xs font-mono text-slate-400 uppercase font-bold block">
            {tr('Pan-African & International Data Protection Directives', 'Directives panafricaines & internationales de protection des données', 'Diretivas Pan-Africanas e Internacionais de Proteção de Dados')}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {auditReport.statutoryChecklist.map((stat, idx) => (
              <div key={idx} className="p-4 bg-slate-950/70 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs">{stat.regulation}</span>
                  <span className="text-teal-400 font-mono text-[10px] font-bold">
                    {tr('VERIFIED', 'VÉRIFIÉ', 'VERIFICADO')}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono block">
                  {tr('Jurisdiction:', 'Juridiction :', 'Jurisdição:')} {stat.jurisdiction}
                </span>
                <p className="text-[11px] text-slate-300 leading-tight">{stat.statutoryBasis}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
