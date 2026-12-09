/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Visa Treasury, Payouts, Card Validation & B2B VPA Console
 * Strictly borderless dark fintech design with EN / FR / PT localization.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../services/i18nContext';
import { VisaEndpointGroup, VisaGatewayStatus } from '../../types';
import {
  fetchVisaGatewayStatus,
  requestVisaFxQuote,
  getVisaPayoutStatusV2,
  getVisaPayoutMetadataV3,
  createVisaPayoutV3,
  submitVisaAdjustment,
  cancelVisaFundsTransfer,
  reverseVisaFundsTransfer,
  getMvisaMerchantStatus,
  getMvisaCashInStatus,
  queryVisaTransaction,
  getVisaTransactionReport,
  inquireVisaAlias,
  validateVisaCardPav,
  manageVpaAccountStatus,
  createVpaBuyer,
  cancelVpaPayment,
  createVpaProxyPool,
  createVpaSupplier,
  checkPopCardEligibility,
  rotateVisaGatewayKeys,
  VisaApiCallResult,
} from '../../services/visaClient';
import {
  CreditCard,
  Globe,
  ShieldCheck,
  Building2,
  ArrowRightLeft,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  ChevronDown,
  ChevronUp,
  Send,
  Search,
} from 'lucide-react';

interface VisaTreasuryConsoleProps {
  defaultTab?: VisaEndpointGroup;
}

export const VisaTreasuryConsole: React.FC<VisaTreasuryConsoleProps> = ({
  defaultTab = 'account_wallet',
}) => {
  const { tr } = useI18n();
  const [activeGroup, setActiveGroup] = useState<VisaEndpointGroup>(defaultTab);
  const [gatewayStatus, setGatewayStatus] = useState<VisaGatewayStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [showCatalog, setShowCatalog] = useState(false);

  // Active execution feedback
  const [executingOp, setExecutingOp] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<{
    operation: string;
    result: VisaApiCallResult;
  } | null>(null);

  // ── Section 1: Account & Wallet State ──
  const [fxSourceCurrency, setFxSourceCurrency] = useState('USD');
  const [fxDestCurrency, setFxDestCurrency] = useState('KES');
  const [fxAmount, setFxAmount] = useState('1500.00');

  const [metaMethod, setMetaMethod] = useState('B');
  const [metaCountry, setMetaCountry] = useState('KEN');
  const [metaCurrency, setMetaCurrency] = useState('KES');

  const [payoutIdLookup, setPayoutIdLookup] = useState('');
  const [payoutRecipientName, setPayoutRecipientName] = useState('');
  const [payoutBankCode, setPayoutBankCode] = useState('');
  const [payoutAccountNo, setPayoutAccountNo] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('500.00');
  const [payoutCurrency, setPayoutCurrency] = useState('USD');
  const [payoutCountry, setPayoutCountry] = useState('USA');
  const [payoutMethod, setPayoutMethod] = useState('B');

  // ── Section 2: Visa Direct & Alias Directory State ──
  const [aliasValue, setAliasValue] = useState('');
  const [aliasType, setAliasType] = useState('01');
  const [queryStan, setQueryStan] = useState('');
  const [queryAcquiringBin, setQueryAcquiringBin] = useState('408999');
  const [queryRetrievalRef, setQueryRetrievalRef] = useState('');
  const [reportStartDate, setReportStartDate] = useState(
    new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)
  );
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [directOpType, setDirectOpType] = useState<'adjustment' | 'cancel' | 'reverse'>('adjustment');
  const [directTxId, setDirectTxId] = useState('');
  const [directAmount, setDirectAmount] = useState('100.00');
  const [mvisaMode, setMvisaMode] = useState<'merchant' | 'cashin'>('merchant');
  const [mvisaStatusId, setMvisaStatusId] = useState('');

  // ── Section 3: Card Validation (PAV) State ──
  const [pavPan, setPavPan] = useState('');
  const [pavExpiry, setPavExpiry] = useState('');
  const [pavCvv2, setPavCvv2] = useState('');
  const [pavAddress, setPavAddress] = useState('');
  const [pavPostalCode, setPavPostalCode] = useState('');

  // ── Section 4: B2B VPA & POP Eligibility State ──
  const [vpaBuyerId, setVpaBuyerId] = useState('');
  const [vpaBuyerName, setVpaBuyerName] = useState('');
  const [vpaBuyerCountry, setVpaBuyerCountry] = useState('ZAF');
  const [vpaSupplierName, setVpaSupplierName] = useState('');
  const [vpaSupplierEmail, setVpaSupplierEmail] = useState('');
  const [vpaProxyPoolName, setVpaProxyPoolName] = useState('');
  const [vpaAccountNumber, setVpaAccountNumber] = useState('');
  const [vpaAccountAction, setVpaAccountAction] = useState<'LOCK' | 'UNLOCK' | 'CLOSE'>('UNLOCK');
  const [vpaCancelPaymentId, setVpaCancelPaymentId] = useState('');
  const [popCardOrBin, setPopCardOrBin] = useState('');

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    const res = await fetchVisaGatewayStatus();
    if (res.ok && res.data) {
      setGatewayStatus(res.data);
    }
    setLoadingStatus(false);
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const runOp = async (operation: string, fn: () => Promise<VisaApiCallResult>) => {
    setExecutingOp(operation);
    const result = await fn();
    setLastResult({ operation, result });
    setExecutingOp(null);
    loadStatus();
  };

  const tabItems: { id: VisaEndpointGroup; label: string; badge: string; icon: React.ReactNode }[] = [
    {
      id: 'account_wallet',
      label: tr('Account & Wallet Payouts', 'Paiements Compte & Portefeuille', 'Pagamentos Conta e Carteira'),
      badge: '4 APIs',
      icon: <ArrowRightLeft className="w-4 h-4" />,
    },
    {
      id: 'visa_direct',
      label: tr('Visa Direct & Alias', 'Visa Direct & Alias', 'Visa Direct e Alias'),
      badge: '8 APIs',
      icon: <Globe className="w-4 h-4" />,
    },
    {
      id: 'card_validation',
      label: tr('Card Validation (PAV)', 'Validation Carte (PAV)', 'Validação de Cartão (PAV)'),
      badge: '1 API',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
    {
      id: 'b2b_vpa_pop',
      label: tr('B2B Payables & POP', 'B2B VPA & Éligibilité POP', 'B2B VPA e Elegibilidade POP'),
      badge: '6 APIs',
      icon: <Building2 className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-6 text-slate-100">
      {/* Top Gateway Posture Card */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-400/15 text-teal-300 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">
                  {tr(
                    'Visa Developer Sandbox & Treasury Gateway',
                    'Passerelle Trésorerie & Sandbox Développeur Visa',
                    'Gateway de Tesouraria e Sandbox Visa Developer'
                  )}
                </h2>
                <p className="text-xs text-slate-400">
                  {tr(
                    '19 integrated Visa Direct, Account & Wallet Payouts, Alias Directory, PAV Card Validation, and B2B VPA/POP endpoints.',
                    '19 points de terminaison intégrés : Visa Direct, Paiements Compte & Portefeuille, Annuaire Alias, Validation PAV et B2B VPA/POP.',
                    '19 endpoints integrados: Visa Direct, Pagamentos Conta e Carteira, Diretório Alias, Validação PAV e B2B VPA/POP.'
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1.5 rounded-lg bg-slate-950 text-xs font-mono text-cyan-300">
              {gatewayStatus?.baseUrl || 'https://sandbox.api.visa.com'}
            </span>
            <span
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                gatewayStatus?.configured
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              {gatewayStatus?.configured ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {tr('Sandbox Ready', 'Sandbox Prêt', 'Sandbox Pronto')}
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  {tr('Credentials Required', 'Identifiants Requis', 'Credenciais Necessárias')}
                </>
              )}
            </span>
            <button
              type="button"
              onClick={loadStatus}
              disabled={loadingStatus}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
              {tr('Refresh', 'Actualiser', 'Atualizar')}
            </button>
          </div>
        </div>

        {gatewayStatus && (
          <div className="bg-slate-950/75 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-white">
                {tr('Credential Rotation & Fingerprint Posture', 'Rotation des identifiants & empreinte', 'Rotação de Credenciais e Impressão Digital')}
              </h4>
              <div className="text-[11px] font-mono text-slate-400 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  {tr('Active Slot:', 'Emplacement actif :', 'Slot ativo:')}{' '}
                  <strong className="text-teal-300 uppercase">
                    {gatewayStatus.keyRotation?.effectiveSlot || 'primary'}
                  </strong>
                </span>
                <span>
                  {tr('Fingerprint:', 'Empreinte :', 'Impressão:')}{' '}
                  <strong className="text-slate-200">
                    {gatewayStatus.keyRotation?.activeFingerprint || 'none'}
                  </strong>
                </span>
                <span>
                  {tr('Rotations:', 'Rotations :', 'Rotações:')}{' '}
                  <strong className="text-slate-200">
                    {gatewayStatus.keyRotation?.rotationCount ?? 0}
                  </strong>
                </span>
                {gatewayStatus.keyRotation?.lastRotatedAt && (
                  <span>
                    {tr('Last Rotated:', 'Dernière rotation :', 'Última rotação:')}{' '}
                    {new Date(gatewayStatus.keyRotation.lastRotatedAt).toLocaleString()}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={executingOp !== null}
              onClick={() =>
                runOp('POST /api/visa/keys/rotate', () => rotateVisaGatewayKeys())
              }
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300 flex items-center gap-1.5 disabled:opacity-50 shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {gatewayStatus.keyRotation?.secondaryConfigured
                ? tr('Switch Active Key Slot', 'Basculer l’emplacement actif', 'Alternar Slot de Chave Ativo')
                : tr('Rotate & Re-Verify Keys', 'Rotation & revérification', 'Rodar e Reverificar Chaves')}
            </button>
          </div>
        )}

        {/* Auth Posture Diagnostics */}
        {gatewayStatus && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-slate-950/75 rounded-xl p-3.5 flex items-center justify-between">
                <span className="text-xs text-slate-400">mTLS Client Cert + Key</span>
                <span
                  className={`text-xs font-mono font-semibold ${
                    gatewayStatus.authModes.mtlsConfigured ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                >
                  {gatewayStatus.authModes.mtlsConfigured ? 'CONFIGURED' : 'NOT SET'}
                </span>
              </div>
              <div className="bg-slate-950/75 rounded-xl p-3.5 flex items-center justify-between">
                <span className="text-xs text-slate-400">Visa Basic Auth (UserID / Secret)</span>
                <span
                  className={`text-xs font-mono font-semibold ${
                    gatewayStatus.authModes.basicAuthConfigured ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                >
                  {gatewayStatus.authModes.basicAuthConfigured ? 'CONFIGURED' : 'NOT SET'}
                </span>
              </div>
              <div className="bg-slate-950/75 rounded-xl p-3.5 flex items-center justify-between">
                <span className="text-xs text-slate-400">X-Pay-Token HMAC (API Key)</span>
                <span
                  className={`text-xs font-mono font-semibold ${
                    gatewayStatus.authModes.xPayTokenConfigured ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                >
                  {gatewayStatus.authModes.xPayTokenConfigured ? 'CONFIGURED' : 'NOT SET'}
                </span>
              </div>
            </div>

            {gatewayStatus.detectedEnvFlags && (
              <div className="bg-slate-950/60 rounded-xl p-3.5 space-y-2">
                <div className="text-[11px] font-mono text-slate-400 uppercase">
                  {tr(
                    'Detected Server Environment Flags (Values Hidden)',
                    'Variables serveur détectées (valeurs masquées)',
                    'Variáveis de Servidor Detetadas (Valores Ocultos)'
                  )}
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                  {[
                    { name: 'VISA_USER_ID', set: gatewayStatus.detectedEnvFlags.hasUserId },
                    { name: 'VISA_PASSWORD', set: gatewayStatus.detectedEnvFlags.hasPassword },
                    { name: 'VISA_API_KEY', set: gatewayStatus.detectedEnvFlags.hasApiKey },
                    { name: 'VISA_SHARED_SECRET', set: gatewayStatus.detectedEnvFlags.hasSharedSecret },
                    { name: 'VISA_CLIENT_CERT_PEM', set: gatewayStatus.detectedEnvFlags.hasClientCertPem },
                    { name: 'VISA_CLIENT_KEY_PEM', set: gatewayStatus.detectedEnvFlags.hasClientKeyPem },
                  ].map((item) => (
                    <span
                      key={item.name}
                      className={`px-2.5 py-1 rounded-lg ${
                        item.set
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-slate-900 text-slate-500'
                      }`}
                    >
                      {item.name}: {item.set ? 'SET' : 'MISSING'}
                    </span>
                  ))}
                </div>
                {gatewayStatus.detectedEnvFlags.detectedKeyNames.length > 0 && (
                  <div className="text-[11px] font-mono text-teal-300">
                    {tr('Active Secret Keys:', 'Clés détectées :', 'Chaves Detetadas:')}{' '}
                    {gatewayStatus.detectedEnvFlags.detectedKeyNames.join(', ')}
                  </div>
                )}
                {gatewayStatus.detectedEnvFlags.containsUrlInsteadOfKey && (
                  <div className="p-3 rounded-lg bg-rose-950/50 text-rose-200 text-xs">
                    {tr(
                      'A secret contains a URL (such as a pwpush delivery link) rather than the actual Visa credential. Open that link in your browser, copy the revealed key/secret text, and paste the actual value into Settings → Secrets.',
                      'Un secret contient une URL (comme un lien pwpush) au lieu de l’identifiant Visa réel. Ouvrez ce lien dans votre navigateur, copiez la clé révélée et collez la valeur réelle dans Paramètres → Secrets.',
                      'Um segredo contém um URL (como uma ligação pwpush) em vez da credencial Visa real. Abra essa ligação no navegador, copie a chave revelada e cole o valor real em Definições → Segredos.'
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {gatewayStatus && !gatewayStatus.configured && (
          <div className="p-4 rounded-xl bg-amber-950/35 text-amber-200 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {tr(
                'Server-side Visa Developer Sandbox secrets are not configured yet.',
                'Les secrets Visa Developer Sandbox ne sont pas encore configurés côté serveur.',
                'Os segredos Visa Developer Sandbox ainda não estão configurados no servidor.'
              )}
            </div>
            <p className="text-slate-300 leading-relaxed">
              {tr(
                'Add your Visa Developer Sandbox credentials in Settings → Secrets (never in frontend code): ',
                'Ajoutez vos identifiants Visa Developer Sandbox dans Paramètres → Secrets (jamais côté client) : ',
                'Adicione as suas credenciais Visa Developer Sandbox em Definições → Segredos (nunca no código cliente): '
              )}
              <span className="font-mono text-amber-200">
                {gatewayStatus.missingEnvVars.join(', ')}
              </span>
            </p>
          </div>
        )}

        {/* Expandable 19-Endpoint Sandbox Catalog */}
        <div>
          <button
            type="button"
            onClick={() => setShowCatalog((prev) => !prev)}
            className="text-xs font-semibold text-teal-400 hover:text-teal-300 flex items-center gap-1.5"
          >
            {showCatalog ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {tr(
              `View Registered Visa Sandbox Endpoints (${gatewayStatus?.supportedEndpoints.length || 19})`,
              `Voir les points de terminaison Visa Sandbox enregistrés (${gatewayStatus?.supportedEndpoints.length || 19})`,
              `Ver Endpoints Visa Sandbox Registados (${gatewayStatus?.supportedEndpoints.length || 19})`
            )}
          </button>

          {showCatalog && gatewayStatus?.supportedEndpoints && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
              {gatewayStatus.supportedEndpoints.map((ep) => (
                <div
                  key={ep.id}
                  className="bg-slate-950/80 rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-teal-300 truncate">{ep.upstreamPath}</div>
                    <div className="text-[11px] text-slate-400 truncate">{ep.description}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-200 shrink-0">
                    {ep.method}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Group Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabItems.map((tab) => {
          const active = activeGroup === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveGroup(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
                active
                  ? 'bg-teal-400 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-950 text-teal-400'
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Group 1: Visa Direct Account & Wallet Payouts */}
      {activeGroup === 'account_wallet' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Managed Liquidity FX Quote & Metadata */}
          <div className="bg-slate-900 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-white">
                {tr('Managed Liquidity FX Quote', 'Devis FX Liquidité Gérée', 'Cotação FX Liquidez Gerida')}
              </h3>
              <p className="text-[11px] font-mono text-slate-400">
                POST /visapayouts/managedLiquidityFX/v1/quotes
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  {tr('Source CCY', 'Devise Source', 'Moeda Origem')}
                </label>
                <input
                  value={fxSourceCurrency}
                  onChange={(e) => setFxSourceCurrency(e.target.value.toUpperCase())}
                  maxLength={3}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  {tr('Target CCY', 'Devise Cible', 'Moeda Destino')}
                </label>
                <input
                  value={fxDestCurrency}
                  onChange={(e) => setFxDestCurrency(e.target.value.toUpperCase())}
                  maxLength={3}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  {tr('Amount', 'Montant', 'Montante')}
                </label>
                <input
                  value={fxAmount}
                  onChange={(e) => setFxAmount(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={executingOp !== null}
              onClick={() =>
                runOp('POST /visapayouts/managedLiquidityFX/v1/quotes', () =>
                  requestVisaFxQuote({
                    quoteId: `QTE-${Date.now()}`,
                    sourceCurrencyCode: fxSourceCurrency,
                    destinationCurrencyCode: fxDestCurrency,
                    sourceAmount: fxAmount,
                  })
                )
              }
              className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {tr('Request FX Quote', 'Demander Devis FX', 'Solicitar Cotação FX')}
            </button>

            <div className="pt-4 space-y-3 bg-slate-950/40 rounded-xl p-4">
              <div>
                <h4 className="text-xs font-bold text-white">
                  {tr('Payouts v3 Metadata & Corridor Rules', 'Métadonnées Payouts v3 & Corridors', 'Metadados Payouts v3 e Corredores')}
                </h4>
                <p className="text-[11px] font-mono text-slate-400">
                  GET /visapayouts/v3/payouts/metadata
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={metaMethod}
                  onChange={(e) => setMetaMethod(e.target.value)}
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="B">Bank (B)</option>
                  <option value="W">Wallet (W)</option>
                </select>
                <input
                  value={metaCountry}
                  onChange={(e) => setMetaCountry(e.target.value.toUpperCase())}
                  placeholder="KEN"
                  maxLength={3}
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <input
                  value={metaCurrency}
                  onChange={(e) => setMetaCurrency(e.target.value.toUpperCase())}
                  placeholder="KES"
                  maxLength={3}
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs font-mono text-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={executingOp !== null}
                onClick={() =>
                  runOp('GET /visapayouts/v3/payouts/metadata', () =>
                    getVisaPayoutMetadataV3({
                      payoutMethod: metaMethod,
                      countryCode: metaCountry,
                      currencyCode: metaCurrency,
                    })
                  )
                }
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
              >
                {tr('Fetch Payout Metadata', 'Charger Métadonnées', 'Obter Metadados')}
              </button>
            </div>
          </div>

          {/* Payout v3 Submit & Payout v2 Status */}
          <div className="bg-slate-900 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-white">
                {tr('Account / Wallet Disbursement (v3)', 'Décaissement Compte / Portefeuille (v3)', 'Desembolso Conta / Carteira (v3)')}
              </h3>
              <p className="text-[11px] font-mono text-slate-400">POST /visapayouts/v3/payouts</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={payoutRecipientName}
                onChange={(e) => setPayoutRecipientName(e.target.value)}
                placeholder={tr('Beneficiary Name', 'Nom du bénéficiaire', 'Nome do Beneficiário')}
                className="bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
              <select
                value={payoutMethod}
                onChange={(e) => setPayoutMethod(e.target.value)}
                className="bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="B">Bank Account (B)</option>
                <option value="W">Digital Wallet (W)</option>
              </select>
              <input
                value={payoutAccountNo}
                onChange={(e) => setPayoutAccountNo(e.target.value)}
                placeholder={tr('Account / Wallet ID', 'N° Compte / Portefeuille', 'N.º Conta / Carteira')}
                className="bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
              />
              <input
                value={payoutBankCode}
                onChange={(e) => setPayoutBankCode(e.target.value)}
                placeholder={tr('Bank / Routing Code', 'Code Banque / Routage', 'Código Banco / Routing')}
                className="bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                <input
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  placeholder="Amount"
                  className="bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <input
                  value={payoutCurrency}
                  onChange={(e) => setPayoutCurrency(e.target.value.toUpperCase())}
                  maxLength={3}
                  placeholder="USD"
                  className="bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <input
                  value={payoutCountry}
                  onChange={(e) => setPayoutCountry(e.target.value.toUpperCase())}
                  maxLength={3}
                  placeholder="USA"
                  className="bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={executingOp !== null || !payoutRecipientName.trim()}
              onClick={() =>
                runOp('POST /visapayouts/v3/payouts', () =>
                  createVisaPayoutV3({
                    payoutMethod,
                    transactionDetail: {
                      clientReferenceId: `VTG-PAY-${Date.now()}`,
                      initiatingPartyId: 1001,
                      transactionAmount: payoutAmount,
                      transactionCurrencyCode: payoutCurrency,
                      businessApplicationId: 'PP',
                    },
                    beneficiaryDetail: {
                      type: 'I',
                      name: payoutRecipientName.trim(),
                      bank: {
                        accountNumber: payoutAccountNo.trim(),
                        bankCode: payoutBankCode.trim(),
                        countryCode: payoutCountry,
                        currencyCode: payoutCurrency,
                      },
                    },
                  })
                )
              }
              className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs disabled:opacity-50"
            >
              {tr('Execute Payout v3', 'Exécuter Paiement v3', 'Executar Pagamento v3')}
            </button>

            <div className="pt-4 bg-slate-950/40 rounded-xl p-4 space-y-2.5">
              <div>
                <h4 className="text-xs font-bold text-white">
                  {tr('Check Payout Status (v2)', 'Vérifier Statut Paiement (v2)', 'Consultar Estado do Pagamento (v2)')}
                </h4>
                <p className="text-[11px] font-mono text-slate-400">
                  GET /visapayouts/v2/payouts/{'{payoutId}'}
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  value={payoutIdLookup}
                  onChange={(e) => setPayoutIdLookup(e.target.value)}
                  placeholder="payoutId"
                  className="flex-1 bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={executingOp !== null || !payoutIdLookup.trim()}
                  onClick={() =>
                    runOp(`GET /visapayouts/v2/payouts/${payoutIdLookup.trim()}`, () =>
                      getVisaPayoutStatusV2(payoutIdLookup)
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {tr('Lookup', 'Consulter', 'Consultar')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Group 2: Visa Direct & Alias Directory */}
      {activeGroup === 'visa_direct' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Alias Inquiry & Transaction Query */}
          <div className="bg-slate-900 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-white">
                {tr('Visa Alias Directory Inquiry', 'Recherche Annuaire Alias Visa', 'Consulta Diretório Alias Visa')}
              </h3>
              <p className="text-[11px] font-mono text-slate-400">
                POST /visaaliasdirectory/v1/aliasinquiry
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                value={aliasValue}
                onChange={(e) => setAliasValue(e.target.value)}
                placeholder="+254700000000 / email"
                className="col-span-2 bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
              />
              <select
                value={aliasType}
                onChange={(e) => setAliasType(e.target.value)}
                className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
              >
                <option value="01">Mobile (01)</option>
                <option value="02">Email (02)</option>
                <option value="03">National ID (03)</option>
              </select>
            </div>
            <button
              type="button"
              disabled={executingOp !== null || !aliasValue.trim()}
              onClick={() =>
                runOp('POST /visaaliasdirectory/v1/aliasinquiry', () =>
                  inquireVisaAlias({
                    alias: aliasValue.trim(),
                    aliasType,
                    businessApplicationId: 'PP',
                  })
                )
              }
              className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              {tr('Resolve Alias', 'Résoudre Alias', 'Resolver Alias')}
            </button>

            <div className="pt-4 bg-slate-950/40 rounded-xl p-4 space-y-3">
              <div>
                <h4 className="text-xs font-bold text-white">
                  {tr('Transaction Query & Reporting', 'Requête & Rapports Transactions', 'Consulta e Relatórios de Transações')}
                </h4>
                <p className="text-[11px] font-mono text-slate-400">
                  POST /visadirect/v1/transactionquery · GET /visadirect/reports/v1/transactiondata
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={queryAcquiringBin}
                  onChange={(e) => setQueryAcquiringBin(e.target.value)}
                  placeholder="Acquiring BIN"
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <input
                  value={queryStan}
                  onChange={(e) => setQueryStan(e.target.value)}
                  placeholder="STAN"
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <input
                  value={queryRetrievalRef}
                  onChange={(e) => setQueryRetrievalRef(e.target.value)}
                  placeholder="RRN"
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs font-mono text-white focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={executingOp !== null}
                  onClick={() =>
                    runOp('POST /visadirect/v1/transactionquery', () =>
                      queryVisaTransaction({
                        acquiringBin: queryAcquiringBin,
                        systemsTraceAuditNumber: queryStan || '451000',
                        retrievalReferenceNumber: queryRetrievalRef || '412770451000',
                      })
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
                >
                  {tr('Query Transaction', 'Rechercher Transaction', 'Consultar Transação')}
                </button>
                <button
                  type="button"
                  disabled={executingOp !== null}
                  onClick={() =>
                    runOp('GET /visadirect/reports/v1/transactiondata', () =>
                      getVisaTransactionReport({
                        startDate: reportStartDate,
                        endDate: reportEndDate,
                        acquiringBin: queryAcquiringBin,
                      })
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
                >
                  {tr('Pull Transaction Report', 'Charger Rapport', 'Carregar Relatório')}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={reportStartDate}
                  onChange={(e) => setReportStartDate(e.target.value)}
                  className="bg-slate-950 rounded-xl px-2.5 py-1.5 text-[11px] font-mono text-slate-300"
                />
                <input
                  type="date"
                  value={reportEndDate}
                  onChange={(e) => setReportEndDate(e.target.value)}
                  className="bg-slate-950 rounded-xl px-2.5 py-1.5 text-[11px] font-mono text-slate-300"
                />
              </div>
            </div>
          </div>

          {/* Adjustments, Cancel, Reverse & mVisa Status */}
          <div className="bg-slate-900 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-white">
                {tr('Lifecycle Controls (Adjust / Cancel / Reverse)', 'Contrôles Cycle de Vie (Ajuster / Annuler / Extourner)', 'Controlos de Ciclo de Vida (Ajustar / Cancelar / Reverter)')}
              </h3>
              <p className="text-[11px] font-mono text-slate-400">
                /visadirect/v1/adjustment · /fundstransfer/cancel · /v1/reversefundstransactions
              </p>
            </div>
            <div className="flex gap-2">
              {(['adjustment', 'cancel', 'reverse'] as const).map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => setDirectOpType(op)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                    directOpType === op
                      ? 'bg-teal-400 text-slate-950'
                      : 'bg-slate-950 text-slate-300'
                  }`}
                >
                  {op}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                value={directTxId}
                onChange={(e) => setDirectTxId(e.target.value)}
                placeholder={tr('Transaction Identifier', 'Identifiant Transaction', 'Identificador da Transação')}
                className="bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
              />
              <input
                value={directAmount}
                onChange={(e) => setDirectAmount(e.target.value)}
                placeholder="Amount"
                className="bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={executingOp !== null || !directTxId.trim()}
              onClick={() => {
                const payload = {
                  transactionIdentifier: directTxId.trim(),
                  amount: directAmount,
                  acquiringBin: queryAcquiringBin,
                };
                if (directOpType === 'adjustment') {
                  runOp('POST /visadirect/v1/adjustment', () => submitVisaAdjustment(payload));
                } else if (directOpType === 'cancel') {
                  runOp('POST /visadirect/fundstransfer/cancel', () =>
                    cancelVisaFundsTransfer(payload)
                  );
                } else {
                  runOp('POST /visadirect/fundstransfer/v1/reversefundstransactions', () =>
                    reverseVisaFundsTransfer(payload)
                  );
                }
              }}
              className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs disabled:opacity-50"
            >
              {tr('Dispatch Lifecycle Command', 'Exécuter Commande', 'Executar Comando')}
            </button>

            <div className="pt-4 bg-slate-950/40 rounded-xl p-4 space-y-3">
              <div>
                <h4 className="text-xs font-bold text-white">
                  {tr('mVisa Merchant & Cash-In Push Status', 'Statut Marchand mVisa & Cash-In', 'Estado Comerciante mVisa e Cash-In')}
                </h4>
                <p className="text-[11px] font-mono text-slate-400">
                  GET /visadirect/mvisa/v1/mr/{'{id}'} · /cashinpushpayments/{'{id}'}
                </p>
              </div>
              <div className="flex gap-2">
                <select
                  value={mvisaMode}
                  onChange={(e) => setMvisaMode(e.target.value as 'merchant' | 'cashin')}
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="merchant">Merchant (mr)</option>
                  <option value="cashin">Cash-In Push</option>
                </select>
                <input
                  value={mvisaStatusId}
                  onChange={(e) => setMvisaStatusId(e.target.value)}
                  placeholder="statusIdentifier"
                  className="flex-1 bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={executingOp !== null || !mvisaStatusId.trim()}
                  onClick={() =>
                    mvisaMode === 'merchant'
                      ? runOp(`GET /visadirect/mvisa/v1/mr/${mvisaStatusId.trim()}`, () =>
                          getMvisaMerchantStatus(mvisaStatusId)
                        )
                      : runOp(
                          `GET /visadirect/mvisa/v1/cashinpushpayments/${mvisaStatusId.trim()}`,
                          () => getMvisaCashInStatus(mvisaStatusId)
                        )
                  }
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {tr('Check', 'Vérifier', 'Verificar')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Group 3: Payment Account Validation (PAV) */}
      {activeGroup === 'card_validation' && (
        <div className="bg-slate-900 rounded-2xl p-6 space-y-5 max-w-3xl">
          <div>
            <h3 className="text-sm font-bold text-white">
              {tr('Visa Payment Account Validation (PAV)', 'Validation de Compte de Paiement Visa (PAV)', 'Validação de Conta de Pagamento Visa (PAV)')}
            </h3>
            <p className="text-[11px] font-mono text-slate-400">
              POST /pav/v1/cardvalidation ·{' '}
              {tr(
                'PAN & CVV2 are redacted before any audit persistence.',
                'Le PAN et le CVV2 sont masqués avant toute journalisation.',
                'PAN e CVV2 são mascarados antes de qualquer registo de auditoria.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              autoComplete="off"
              value={pavPan}
              onChange={(e) => setPavPan(e.target.value.replace(/[^\d]/g, ''))}
              placeholder={tr('Sandbox Test PAN (digits only)', 'PAN Test Sandbox (chiffres)', 'PAN Teste Sandbox (dígitos)')}
              className="sm:col-span-2 bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
            />
            <input
              value={pavExpiry}
              onChange={(e) => setPavExpiry(e.target.value)}
              placeholder="YYYY-MM"
              className="bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none"
            />
            <input
              type="password"
              autoComplete="off"
              maxLength={4}
              value={pavCvv2}
              onChange={(e) => setPavCvv2(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="CVV2"
              className="bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none"
            />
            <input
              value={pavAddress}
              onChange={(e) => setPavAddress(e.target.value)}
              placeholder={tr('Street Address (AVS)', 'Adresse (AVS)', 'Morada (AVS)')}
              className="bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
            />
            <input
              value={pavPostalCode}
              onChange={(e) => setPavPostalCode(e.target.value)}
              placeholder={tr('Postal Code', 'Code Postal', 'Código Postal')}
              className="bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={executingOp !== null || pavPan.length < 13}
            onClick={() =>
              runOp('POST /pav/v1/cardvalidation', () =>
                validateVisaCardPav({
                  primaryAccountNumber: pavPan,
                  cardExpiryDate: pavExpiry || '2028-12',
                  cardCvv2Value: pavCvv2 || undefined,
                  addressVerificationResults: pavAddress
                    ? { street: pavAddress, postalCode: pavPostalCode }
                    : undefined,
                  systemsTraceAuditNumber: String(Math.floor(100000 + Math.random() * 899999)),
                  retrievalReferenceNumber: `${Date.now().toString().slice(-12)}`,
                })
              )
            }
            className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs disabled:opacity-50"
          >
            {tr('Run PAV Card Validation', 'Valider Carte (PAV)', 'Executar Validação PAV')}
          </button>
        </div>
      )}

      {/* Group 4: B2B VPA & POP Eligibility */}
      {activeGroup === 'b2b_vpa_pop' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-white">
                {tr('VPA Buyer, Supplier & Proxy Pool Onboarding', 'Intégration Acheteur, Fournisseur & Pool Proxy VPA', 'Integração Comprador, Fornecedor e Pool Proxy VPA')}
              </h3>
              <p className="text-[11px] font-mono text-slate-400">
                /vpa/v1/buyerManagement/buyer/create · /supplier/CreateSupplier · /proxy/CreateProxyPool
              </p>
            </div>

            <div className="space-y-3 bg-slate-950/40 rounded-xl p-4">
              <span className="text-xs font-semibold text-teal-300 block">1. Create VPA Buyer</span>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={vpaBuyerId}
                  onChange={(e) => setVpaBuyerId(e.target.value)}
                  placeholder="buyerId"
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <input
                  value={vpaBuyerName}
                  onChange={(e) => setVpaBuyerName(e.target.value)}
                  placeholder="Buyer Name"
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                />
                <input
                  value={vpaBuyerCountry}
                  onChange={(e) => setVpaBuyerCountry(e.target.value.toUpperCase())}
                  maxLength={3}
                  placeholder="ZAF"
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs font-mono text-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={executingOp !== null || !vpaBuyerName.trim()}
                onClick={() =>
                  runOp('POST /vpa/v1/buyerManagement/buyer/create', () =>
                    createVpaBuyer({
                      buyerId: vpaBuyerId.trim() || `BYR-${Date.now()}`,
                      name: vpaBuyerName.trim(),
                      countryCode: vpaBuyerCountry,
                    })
                  )
                }
                className="px-3.5 py-1.5 rounded-lg bg-teal-400 text-slate-950 font-bold text-xs disabled:opacity-50"
              >
                Create Buyer
              </button>
            </div>

            <div className="space-y-3 bg-slate-950/40 rounded-xl p-4">
              <span className="text-xs font-semibold text-cyan-300 block">2. Create VPA Supplier</span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={vpaSupplierName}
                  onChange={(e) => setVpaSupplierName(e.target.value)}
                  placeholder="Supplier Legal Name"
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                />
                <input
                  value={vpaSupplierEmail}
                  onChange={(e) => setVpaSupplierEmail(e.target.value)}
                  placeholder="ap@supplier.org"
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={executingOp !== null || !vpaSupplierName.trim()}
                onClick={() =>
                  runOp('POST /vpa/v1/supplier/CreateSupplier', () =>
                    createVpaSupplier({
                      buyerId: vpaBuyerId.trim() || 'BYR-DEFAULT',
                      supplierName: vpaSupplierName.trim(),
                      supplierEmail: vpaSupplierEmail.trim(),
                    })
                  )
                }
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs disabled:opacity-50"
              >
                Create Supplier
              </button>
            </div>

            <div className="space-y-3 bg-slate-950/40 rounded-xl p-4">
              <span className="text-xs font-semibold text-slate-200 block">3. Create Proxy Account Pool</span>
              <div className="flex gap-2">
                <input
                  value={vpaProxyPoolName}
                  onChange={(e) => setVpaProxyPoolName(e.target.value)}
                  placeholder="Proxy Pool Name"
                  className="flex-1 bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={executingOp !== null || !vpaProxyPoolName.trim()}
                  onClick={() =>
                    runOp('POST /vpa/v1/proxy/CreateProxyPool', () =>
                      createVpaProxyPool({
                        buyerId: vpaBuyerId.trim() || 'BYR-DEFAULT',
                        proxyPoolName: vpaProxyPoolName.trim(),
                      })
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs disabled:opacity-50"
                >
                  Create Pool
                </button>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-white">
                {tr('VPA Controls & POP Card Eligibility', 'Contrôles VPA & Éligibilité Carte POP', 'Controlos VPA e Elegibilidade POP')}
              </h3>
              <p className="text-[11px] font-mono text-slate-400">
                /vpa/v1/accountStatusManagement · /payment/CancelPayment · /pop/v1/eligibility/card
              </p>
            </div>

            <div className="space-y-3 bg-slate-950/40 rounded-xl p-4">
              <span className="text-xs font-semibold text-white block">4. Account Status Management</span>
              <div className="flex gap-2">
                <input
                  value={vpaAccountNumber}
                  onChange={(e) => setVpaAccountNumber(e.target.value)}
                  placeholder="Virtual Account / Proxy Reference"
                  className="flex-1 bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <select
                  value={vpaAccountAction}
                  onChange={(e) => setVpaAccountAction(e.target.value as 'LOCK' | 'UNLOCK' | 'CLOSE')}
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="UNLOCK">UNLOCK</option>
                  <option value="LOCK">LOCK</option>
                  <option value="CLOSE">CLOSE</option>
                </select>
                <button
                  type="button"
                  disabled={executingOp !== null || !vpaAccountNumber.trim()}
                  onClick={() =>
                    runOp('POST /vpa/v1/accountStatusManagement', () =>
                      manageVpaAccountStatus({
                        buyerId: vpaBuyerId.trim() || 'BYR-DEFAULT',
                        accountNumber: vpaAccountNumber.trim(),
                        action: vpaAccountAction,
                      })
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
            </div>

            <div className="space-y-3 bg-slate-950/40 rounded-xl p-4">
              <span className="text-xs font-semibold text-white block">5. Cancel B2B Payment</span>
              <div className="flex gap-2">
                <input
                  value={vpaCancelPaymentId}
                  onChange={(e) => setVpaCancelPaymentId(e.target.value)}
                  placeholder="VPA Payment Reference / Instruction ID"
                  className="flex-1 bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={executingOp !== null || !vpaCancelPaymentId.trim()}
                  onClick={() =>
                    runOp('POST /vpa/v1/payment/CancelPayment', () =>
                      cancelVpaPayment({
                        buyerId: vpaBuyerId.trim() || 'BYR-DEFAULT',
                        paymentReferenceId: vpaCancelPaymentId.trim(),
                      })
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold disabled:opacity-50"
                >
                  Cancel Payment
                </button>
              </div>
            </div>

            <div className="space-y-3 bg-slate-950/40 rounded-xl p-4">
              <span className="text-xs font-semibold text-teal-300 block">
                6. Visa POP Card Eligibility Check
              </span>
              <div className="flex gap-2">
                <input
                  value={popCardOrBin}
                  onChange={(e) => setPopCardOrBin(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Card BIN (6-8 digits) or Test PAN"
                  className="flex-1 bg-slate-950 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={executingOp !== null || popCardOrBin.length < 6}
                  onClick={() =>
                    runOp('POST /pop/v1/eligibility/card', () =>
                      checkPopCardEligibility(
                        popCardOrBin.length <= 8
                          ? { bin: popCardOrBin }
                          : { primaryAccountNumber: popCardOrBin }
                      )
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs disabled:opacity-50"
                >
                  Check POP
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Response Inspector */}
      {lastResult && (
        <div className="bg-slate-900 rounded-2xl p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-teal-400 font-bold">{lastResult.operation}</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                  lastResult.result.ok
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                HTTP {lastResult.result.status || 'ERR'}
              </span>
            </div>
            {lastResult.result.correlationId && (
              <span className="text-[11px] font-mono text-slate-400">
                Correlation: {lastResult.result.correlationId}
              </span>
            )}
          </div>
          {lastResult.result.message && !lastResult.result.ok && (
            <p className="text-xs text-amber-200">{lastResult.result.message}</p>
          )}
          <pre className="bg-slate-950 rounded-xl p-4 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-64">
            {JSON.stringify(
              lastResult.result.data ?? {
                error: lastResult.result.error,
                missingEnvVars: lastResult.result.missingEnvVars,
                targetUrl: lastResult.result.targetUrl,
              },
              null,
              2
            )}
          </pre>
        </div>
      )}

      {/* Masked Gateway Audit Ledger */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">
              {tr(
                'Masked Visa Gateway Audit Ledger',
                'Journal d’audit masqué de la passerelle Visa',
                'Registo de Auditoria Mascarado do Gateway Visa'
              )}
            </h3>
            <p className="text-xs text-slate-400">
              {tr(
                'All sensitive PAN, CVV2, and account identifiers are scrubbed prior to storage.',
                'Tous les identifiants sensibles (PAN, CVV2, compte) sont masqués avant enregistrement.',
                'Todos os identificadores sensíveis (PAN, CVV2, conta) são mascarados antes do armazenamento.'
              )}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {gatewayStatus?.recentLogs?.length || 0} {tr('events', 'événements', 'eventos')}
          </span>
        </div>

        {!gatewayStatus?.recentLogs || gatewayStatus.recentLogs.length === 0 ? (
          <div className="bg-slate-950/60 rounded-xl p-6 text-center text-xs text-slate-500">
            {tr(
              'No Visa Sandbox API requests logged yet.',
              'Aucune requête Visa Sandbox enregistrée pour le moment.',
              'Ainda não há pedidos Visa Sandbox registados.'
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 text-[11px] uppercase">
                  <th className="py-2 pr-4">{tr('Operation', 'Opération', 'Operação')}</th>
                  <th className="py-2 pr-4">{tr('Endpoint', 'Point d’accès', 'Endpoint')}</th>
                  <th className="py-2 pr-4">{tr('Status', 'Statut', 'Estado')}</th>
                  <th className="py-2 pr-4">{tr('Actor', 'Acteur', 'Ator')}</th>
                  <th className="py-2">{tr('Timestamp', 'Horodatage', 'Data')}</th>
                </tr>
              </thead>
              <tbody className="text-slate-300">
                {gatewayStatus.recentLogs.map((log) => (
                  <tr key={log.id} className="bg-slate-950/35">
                    <td className="py-2.5 pr-4 font-mono text-teal-300">{log.operationId}</td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-400">
                      {log.method} {log.upstreamPath}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                          log.status === 'SUCCESS'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {log.status} ({log.httpStatus})
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-300">{log.actorEmail}</td>
                    <td className="py-2.5 font-mono text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
