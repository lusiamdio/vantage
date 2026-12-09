/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Tremendous Payouts, Institutional Treasury & Reward Orders Console
 * Strictly borderless dark fintech design with EN / FR / PT localization.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../services/i18nContext';
import {
  TremendousEndpointGroup,
  TremendousGatewayStatus,
  TremendousApiCallResult,
  fetchTremendousStatus,
  fetchTremendousFundingSources,
  fetchTremendousInvoices,
  createTremendousInvoice,
  fetchTremendousProducts,
  fetchTremendousCampaigns,
  fetchTremendousOrders,
  createTremendousOrder,
  fetchTremendousRewards,
  generateTremendousRewardLink,
  resendTremendousReward,
  cancelTremendousReward,
} from '../../services/tremendousClient';
import {
  CreditCard,
  Wallet,
  Send,
  Gift,
  Building2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Link2,
  Mail,
  XCircle,
} from 'lucide-react';

interface TremendousPayoutsConsoleProps {
  defaultTab?: TremendousEndpointGroup;
}

export const TremendousPayoutsConsole: React.FC<TremendousPayoutsConsoleProps> = ({
  defaultTab = 'funding_invoices',
}) => {
  const { tr } = useI18n();
  const [activeGroup, setActiveGroup] = useState<TremendousEndpointGroup>(defaultTab);
  const [gatewayStatus, setGatewayStatus] = useState<TremendousGatewayStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [executingOp, setExecutingOp] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<{
    operation: string;
    result: TremendousApiCallResult;
  } | null>(null);

  // Funding & Invoices State
  const [fundingSources, setFundingSources] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [invoiceAmount, setInvoiceAmount] = useState('1500');
  const [invoicePoNumber, setInvoicePoNumber] = useState('');
  const [invoiceMemo, setInvoiceMemo] = useState('Vantage Institutional Cohort Treasury');

  // Orders State
  const [orders, setOrders] = useState<any[]>([]);
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('50');
  const [payoutCurrency, setPayoutCurrency] = useState('USD');
  const [deliveryMethod, setDeliveryMethod] = useState<'LINK' | 'EMAIL'>('LINK');
  const [selectedFundingSource, setSelectedFundingSource] = useState('');
  const [selectedCampaignId, setSelectedCampaignId] = useState('');

  // Catalog & Campaigns State
  const [products, setProducts] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [productCountry, setProductCountry] = useState('US');
  const [productCurrency, setProductCurrency] = useState('USD');

  // Rewards State
  const [rewards, setRewards] = useState<any[]>([]);
  const [rewardIdInput, setRewardIdInput] = useState('');

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    const res = await fetchTremendousStatus();
    if (res.ok && res.data) {
      setGatewayStatus(res.data);
      if (res.data.fundingSourceId && !selectedFundingSource) {
        setSelectedFundingSource(res.data.fundingSourceId);
      }
      if (res.data.campaignId && !selectedCampaignId) {
        setSelectedCampaignId(res.data.campaignId);
      }
    }
    setLoadingStatus(false);
  }, [selectedCampaignId, selectedFundingSource]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const runOp = async (
    operation: string,
    fn: () => Promise<TremendousApiCallResult>,
    onSuccess?: (data: any) => void
  ) => {
    setExecutingOp(operation);
    const result = await fn();
    setLastResult({ operation, result });
    if (result.ok && onSuccess) {
      onSuccess(result.data);
    }
    setExecutingOp(null);
    loadStatus();
  };

  const tabItems: {
    id: TremendousEndpointGroup;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'funding_invoices',
      label: tr('Funding & Invoices', 'Financement & Factures', 'Financiamento e Faturas'),
      icon: <Wallet className="w-4 h-4" />,
    },
    {
      id: 'orders',
      label: tr('Send Payout Order', 'Envoyer un Paiement', 'Enviar Pagamento'),
      icon: <Send className="w-4 h-4" />,
    },
    {
      id: 'catalog_campaigns',
      label: tr('Catalog & Campaigns', 'Catalogue & Campagnes', 'Catálogo e Campanhas'),
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      id: 'rewards',
      label: tr('Rewards & Audit', 'Récompenses & Audit', 'Recompensas e Auditoria'),
      icon: <Gift className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-6 text-slate-100 text-left">
      {/* Top Gateway Status Card */}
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
                    'Tremendous Payouts & Treasury Gateway (API v2)',
                    'Passerelle Paiements & Trésorerie Tremendous (API v2)',
                    'Gateway de Pagamentos e Tesouraria Tremendous (API v2)'
                  )}
                </h2>
                <p className="text-xs text-slate-400">
                  {tr(
                    'Server-side Bearer proxy for global payouts, candidate stipends, B2B invoices, and 2,000+ redemption catalogs.',
                    'Proxy serveur Bearer pour paiements mondiaux, bourses candidats, factures B2B et catalogue de récompenses.',
                    'Proxy de servidor Bearer para pagamentos globais, bolsas a candidatos, faturas B2B e catálogo de recompensas.'
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {loadingStatus ? (
              <span className="px-3 py-1 rounded-lg bg-slate-800 text-xs font-mono text-slate-300">
                {tr('Checking gateway...', 'Vérification...', 'A verificar...')}
              </span>
            ) : gatewayStatus?.configured ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-mono font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {gatewayStatus.environment === 'production'
                  ? tr('Tremendous Production Active', 'Tremendous Production Actif', 'Tremendous Produção Ativo')
                  : tr('Tremendous Sandbox Active', 'Tremendous Sandbox Actif', 'Tremendous Sandbox Ativo')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 text-xs font-mono font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {tr('Waiting for TREMENDOUS_API_KEY', 'En attente de TREMENDOUS_API_KEY', 'A aguardar TREMENDOUS_API_KEY')}
              </span>
            )}

            <button
              type="button"
              onClick={() =>
                runOp('GET /funding_sources', fetchTremendousFundingSources, (data) => {
                  if (Array.isArray(data?.funding_sources)) {
                    setFundingSources(data.funding_sources);
                  }
                })
              }
              disabled={executingOp !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-bold transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${executingOp ? 'animate-spin' : ''}`} />
              <span>{tr('Test Live Connection', 'Tester la Connexion', 'Testar Ligação em Direto')}</span>
            </button>
          </div>
        </div>

        {/* Metadata Metrics Strip */}
        {gatewayStatus && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-950/80 p-3.5 rounded-xl">
              <span className="text-slate-500 block mb-0.5">{tr('Endpoint Host', 'Hôte API', 'Servidor API')}</span>
              <span className="font-mono text-slate-200 break-all">{gatewayStatus.baseUrl}</span>
            </div>
            <div className="bg-slate-950/80 p-3.5 rounded-xl">
              <span className="text-slate-500 block mb-0.5">{tr('Key Fingerprint', 'Empreinte Clé', 'Impressão Digital')}</span>
              <span className="font-mono text-teal-300">
                {gatewayStatus.fingerprint || tr('Not configured', 'Non configurée', 'Não configurada')}
              </span>
            </div>
            <div className="bg-slate-950/80 p-3.5 rounded-xl">
              <span className="text-slate-500 block mb-0.5">{tr('Funding Source', 'Source de Fonds', 'Fonte de Financiamento')}</span>
              <span className="font-mono text-slate-200">{gatewayStatus.fundingSourceId || 'balance'}</span>
            </div>
            <div className="bg-slate-950/80 p-3.5 rounded-xl">
              <span className="text-slate-500 block mb-0.5">{tr('Environment Mode', 'Environnement', 'Ambiente')}</span>
              <span className="font-mono uppercase text-slate-200">{gatewayStatus.environment}</span>
            </div>
          </div>
        )}
      </div>

      {/* Live API Response Banner */}
      {lastResult && (
        <div
          className={`p-4 rounded-2xl text-xs space-y-2 ${
            lastResult.result.ok
              ? 'bg-emerald-950/40 text-emerald-100'
              : 'bg-amber-950/40 text-amber-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <strong className="font-mono">
              {lastResult.operation} · HTTP {lastResult.result.status}{' '}
              {lastResult.result.correlationId ? `(${lastResult.result.correlationId})` : ''}
            </strong>
            <button
              type="button"
              onClick={() => setLastResult(null)}
              className="text-slate-400 hover:text-white text-[11px]"
            >
              {tr('Dismiss', 'Fermer', 'Fechar')}
            </button>
          </div>
          {!lastResult.result.ok && (
            <div className="text-amber-300">{lastResult.result.message || lastResult.result.error}</div>
          )}
          {lastResult.result.data && (
            <pre className="bg-slate-950/80 p-3 rounded-xl font-mono text-[11px] overflow-x-auto max-h-56 text-slate-300">
              {JSON.stringify(lastResult.result.data, null, 2)}
            </pre>
          )}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-slate-900/70 p-1.5 rounded-2xl">
        {tabItems.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveGroup(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              activeGroup === tab.id
                ? 'bg-teal-400 text-slate-950'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Funding Sources & B2B Invoices */}
      {activeGroup === 'funding_invoices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {tr('Wallet & Funding Sources', 'Portefeuilles & Sources de Fonds', 'Carteiras e Fontes de Financiamento')}
              </h3>
              <button
                type="button"
                onClick={() =>
                  runOp('GET /funding_sources', fetchTremendousFundingSources, (d) => {
                    if (Array.isArray(d?.funding_sources)) setFundingSources(d.funding_sources);
                  })
                }
                disabled={executingOp !== null}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
              >
                {tr('Load Funding Sources', 'Charger les Sources', 'Carregar Fontes')}
              </button>
            </div>

            {fundingSources.length === 0 ? (
              <p className="text-xs text-slate-400">
                {tr(
                  'Click "Load Funding Sources" to retrieve live wallet balances and account IDs from Tremendous.',
                  'Cliquez sur « Charger les Sources » pour afficher les soldes et identifiants Tremendous.',
                  'Clique em "Carregar Fontes" para obter os saldos e IDs em direto da Tremendous.'
                )}
              </p>
            ) : (
              <div className="space-y-2.5">
                {fundingSources.map((fs: any) => (
                  <div
                    key={fs.id}
                    className="p-3.5 rounded-xl bg-slate-950 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white uppercase">{fs.method || fs.id}</div>
                      <div className="font-mono text-[11px] text-slate-400">ID: {fs.id}</div>
                    </div>
                    <div className="text-right font-mono">
                      {fs.meta?.available_cents !== undefined && (
                        <div className="text-emerald-300 font-bold">
                          ${(Number(fs.meta.available_cents) / 100).toLocaleString()}
                        </div>
                      )}
                      {fs.meta?.pending_cents !== undefined && (
                        <div className="text-[11px] text-slate-400">
                          {tr('Pending:', 'En attente :', 'Pendente:')} ${(Number(fs.meta.pending_cents) / 100).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {tr('B2B Pre-Funding Invoices', 'Factures de Financement B2B', 'Faturas de Pré-Financiamento B2B')}
              </h3>
              <button
                type="button"
                onClick={() =>
                  runOp('GET /invoices', fetchTremendousInvoices, (d) => {
                    if (Array.isArray(d?.invoices)) setInvoices(d.invoices);
                  })
                }
                disabled={executingOp !== null}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
              >
                {tr('Refresh Invoices', 'Actualiser Factures', 'Atualizar Faturas')}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">{tr('Amount (USD)', 'Montant (USD)', 'Valor (USD)')}</label>
                <input
                  type="number"
                  min="1"
                  value={invoiceAmount}
                  onChange={(e) => setInvoiceAmount(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">{tr('PO Reference', 'Référence BC', 'Referência PO')}</label>
                <input
                  type="text"
                  value={invoicePoNumber}
                  onChange={(e) => setInvoicePoNumber(e.target.value)}
                  placeholder="PO-VANTAGE-2026"
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-400 mb-1">{tr('Invoice Memo', 'Libellé Facture', 'Descrição')}</label>
                <input
                  type="text"
                  value={invoiceMemo}
                  onChange={(e) => setInvoiceMemo(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={executingOp !== null}
              onClick={() =>
                runOp('POST /invoices', () =>
                  createTremendousInvoice({
                    amount: Number(invoiceAmount),
                    po_number: invoicePoNumber || undefined,
                    memo: invoiceMemo || undefined,
                  })
                )
              }
              className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-bold transition-colors disabled:opacity-50"
            >
              {tr('Generate Tremendous Invoice', 'Générer Facture Tremendous', 'Gerar Fatura Tremendous')}
            </button>

            {invoices.length > 0 && (
              <div className="space-y-2 pt-2">
                {invoices.slice(0, 5).map((inv: any) => (
                  <div key={inv.id} className="p-3 bg-slate-950 rounded-xl flex justify-between text-xs font-mono">
                    <span className="text-slate-300">{inv.id}</span>
                    <span className="text-teal-300">${inv.amount} · {inv.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Create Payout / Reward Order */}
      {activeGroup === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-slate-900 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-white">
              {tr('Disburse Candidate / Partner Payout Order', 'Émettre un Paiement / Récompense', 'Emitir Pagamento / Recompensa')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">{tr('Recipient Name', 'Nom du bénéficiaire', 'Nome do Destinatário')}</label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Amara Okafor"
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">{tr('Recipient Email', 'E-mail du bénéficiaire', 'E-mail do Destinatário')}</label>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="candidate@university.edu"
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">{tr('Amount', 'Montant', 'Valor')}</label>
                <input
                  type="number"
                  min="1"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">{tr('Currency', 'Devise', 'Moeda')}</label>
                <select
                  value={payoutCurrency}
                  onChange={(e) => setPayoutCurrency(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                >
                  <option value="USD">USD</option>
                  <option value="ZAR">ZAR</option>
                  <option value="KES">KES</option>
                  <option value="NGN">NGN</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">{tr('Delivery Method', 'Mode de livraison', 'Método de Entrega')}</label>
                <select
                  value={deliveryMethod}
                  onChange={(e) => setDeliveryMethod(e.target.value as 'LINK' | 'EMAIL')}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                >
                  <option value="LINK">LINK (Instant Claim URL)</option>
                  <option value="EMAIL">EMAIL (Automated Tremendous Dispatch)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">{tr('Funding Source ID', 'ID Source de Fonds', 'ID Fonte')}</label>
                <input
                  type="text"
                  value={selectedFundingSource}
                  onChange={(e) => setSelectedFundingSource(e.target.value)}
                  placeholder="balance"
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-400 mb-1">{tr('Campaign ID (Optional)', 'ID Campagne (Optionnel)', 'ID Campanha (Opcional)')}</label>
                <input
                  type="text"
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  placeholder={tr('Uses configured campaign or full catalog', 'Campagne ou catalogue complet', 'Campanha ou catálogo completo')}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={executingOp !== null || !recipientName.trim()}
              onClick={() =>
                runOp('POST /orders', () =>
                  createTremendousOrder({
                    recipientName: recipientName.trim(),
                    recipientEmail: recipientEmail.trim() || undefined,
                    amount: Number(payoutAmount),
                    currencyCode: payoutCurrency,
                    deliveryMethod,
                    fundingSourceId: selectedFundingSource || 'balance',
                    campaignId: selectedCampaignId || undefined,
                  })
                )
              }
              className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-bold transition-colors disabled:opacity-50"
            >
              {tr('Create & Send Payout Order', 'Créer & Envoyer l’Ordre', 'Criar e Enviar Ordem')}
            </button>
          </div>

          <div className="lg:col-span-6 bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {tr('Recent Payout Orders', 'Ordres de Paiement Récents', 'Ordens de Pagamento Recentes')}
              </h3>
              <button
                type="button"
                onClick={() =>
                  runOp('GET /orders', fetchTremendousOrders, (d) => {
                    if (Array.isArray(d?.orders)) setOrders(d.orders);
                  })
                }
                disabled={executingOp !== null}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
              >
                {tr('Load Orders', 'Charger les Ordres', 'Carregar Ordens')}
              </button>
            </div>

            {orders.length === 0 ? (
              <p className="text-xs text-slate-400">
                {tr(
                  'Click "Load Orders" to view recent payout orders processed through Tremendous.',
                  'Cliquez sur « Charger les Ordres » pour voir les paiements récents.',
                  'Clique em "Carregar Ordens" para ver os pagamentos recentes.'
                )}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {orders.slice(0, 10).map((ord: any) => (
                  <div key={ord.id} className="p-3 bg-slate-950 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <div className="font-mono text-white font-semibold">{ord.id}</div>
                      <div className="text-[11px] text-slate-400">
                        {ord.external_id || ord.created_at}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <span className="text-teal-300 font-bold">
                        {ord.payment?.total !== undefined ? `$${ord.payment.total}` : ord.status}
                      </span>
                      <div className="text-[10px] text-slate-400 uppercase">{ord.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Catalog & Campaigns */}
      {activeGroup === 'catalog_campaigns' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white">
                {tr('Payout Product Catalog', 'Catalogue des Paiements', 'Catálogo de Produtos')}
              </h3>
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="text"
                  value={productCountry}
                  onChange={(e) => setProductCountry(e.target.value.toUpperCase())}
                  placeholder="US / ZA / KE"
                  className="w-20 bg-slate-950 rounded-lg px-2.5 py-1.5 text-white font-mono"
                />
                <input
                  type="text"
                  value={productCurrency}
                  onChange={(e) => setProductCurrency(e.target.value.toUpperCase())}
                  placeholder="USD"
                  className="w-20 bg-slate-950 rounded-lg px-2.5 py-1.5 text-white font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    runOp(
                      'GET /products',
                      () => fetchTremendousProducts({ country: productCountry, currency: productCurrency }),
                      (d) => {
                        if (Array.isArray(d?.products)) setProducts(d.products);
                      }
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-teal-400 text-slate-950 font-bold"
                >
                  {tr('Search Catalog', 'Rechercher', 'Pesquisar')}
                </button>
              </div>
            </div>

            {products.length === 0 ? (
              <p className="text-xs text-slate-400">
                {tr(
                  'Search live prepaid cards, bank transfers, mobile payouts, and gift cards by country and currency.',
                  'Recherchez cartes prépayées, virements et récompenses par pays et devise.',
                  'Pesquise cartões pré-pagos, transferências e recompensas por país e moeda.'
                )}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto">
                {products.slice(0, 20).map((prod: any) => (
                  <div key={prod.id} className="p-3 bg-slate-950 rounded-xl text-xs space-y-1">
                    <div className="font-bold text-white truncate">{prod.name}</div>
                    <div className="text-[11px] font-mono text-teal-400">{prod.category}</div>
                    <div className="text-[10px] font-mono text-slate-500">ID: {prod.id}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {tr('Configured Campaigns', 'Campagnes Configurées', 'Campanhas Configuradas')}
              </h3>
              <button
                type="button"
                onClick={() =>
                  runOp('GET /campaigns', fetchTremendousCampaigns, (d) => {
                    if (Array.isArray(d?.campaigns)) setCampaigns(d.campaigns);
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
              >
                {tr('Load Campaigns', 'Charger', 'Carregar')}
              </button>
            </div>
            {campaigns.length === 0 ? (
              <p className="text-xs text-slate-400">
                {tr(
                  'Load campaigns configured in your Tremendous organization.',
                  'Chargez les campagnes configurées dans votre compte Tremendous.',
                  'Carregue as campanhas configuradas na sua conta Tremendous.'
                )}
              </p>
            ) : (
              <div className="space-y-2.5">
                {campaigns.map((camp: any) => (
                  <div key={camp.id} className="p-3 bg-slate-950 rounded-xl text-xs space-y-1">
                    <div className="font-bold text-white">{camp.name}</div>
                    <div className="font-mono text-[11px] text-teal-300">ID: {camp.id}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Rewards Lifecycle & Audit Ledger */}
      {activeGroup === 'rewards' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {tr('Reward Lifecycle Controls', 'Gestion des Récompenses', 'Controlo de Recompensas')}
              </h3>
              <button
                type="button"
                onClick={() =>
                  runOp('GET /rewards', fetchTremendousRewards, (d) => {
                    if (Array.isArray(d?.rewards)) setRewards(d.rewards);
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
              >
                {tr('Load Rewards', 'Charger', 'Carregar')}
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">{tr('Reward ID', 'ID Récompense', 'ID da Recompensa')}</label>
                <input
                  type="text"
                  value={rewardIdInput}
                  onChange={(e) => setRewardIdInput(e.target.value)}
                  placeholder="TRM_REWARD_ID"
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!rewardIdInput.trim() || executingOp !== null}
                  onClick={() =>
                    runOp('POST /rewards/:id/generate-link', () =>
                      generateTremendousRewardLink(rewardIdInput)
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-400 text-slate-950 font-bold disabled:opacity-50"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{tr('Generate Claim Link', 'Générer Lien', 'Gerar Link')}</span>
                </button>
                <button
                  type="button"
                  disabled={!rewardIdInput.trim() || executingOp !== null}
                  onClick={() =>
                    runOp('POST /rewards/:id/resend', () => resendTremendousReward(rewardIdInput))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 text-white font-semibold disabled:opacity-50"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{tr('Resend Email', 'Renvoyer E-mail', 'Reenviar E-mail')}</span>
                </button>
                <button
                  type="button"
                  disabled={!rewardIdInput.trim() || executingOp !== null}
                  onClick={() =>
                    runOp('POST /rewards/:id/cancel', () => cancelTremendousReward(rewardIdInput))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-950/60 text-rose-300 font-semibold disabled:opacity-50"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{tr('Cancel Reward', 'Annuler', 'Cancelar')}</span>
                </button>
              </div>
            </div>

            {rewards.length > 0 && (
              <div className="space-y-2 max-h-56 overflow-y-auto pt-2">
                {rewards.slice(0, 10).map((rw: any) => (
                  <button
                    key={rw.id}
                    type="button"
                    onClick={() => setRewardIdInput(rw.id)}
                    className="w-full text-left p-2.5 bg-slate-950 hover:bg-slate-850 rounded-xl flex justify-between text-xs font-mono"
                  >
                    <span className="text-white">{rw.id}</span>
                    <span className="text-teal-300">
                      {rw.value?.denomination} {rw.value?.currency_code} · {rw.delivery?.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 bg-slate-900 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-white">
              {tr('Masked Tremendous Gateway Audit Ledger', 'Journal d’Audit Passerelle Tremendous', 'Registo de Auditoria Tremendous')}
            </h3>
            {!gatewayStatus?.recentLogs?.length ? (
              <p className="text-xs text-slate-400">
                {tr(
                  'No Tremendous API requests logged yet.',
                  'Aucune requête Tremendous enregistrée pour le moment.',
                  'Ainda não há pedidos Tremendous registados.'
                )}
              </p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {gatewayStatus.recentLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-slate-950 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between font-mono">
                      <span className="text-white font-semibold">
                        {log.method} {log.upstreamPath}
                      </span>
                      <span
                        className={
                          log.status === 'SUCCESS'
                            ? 'text-emerald-400 font-bold'
                            : log.status === 'UNCONFIGURED'
                              ? 'text-amber-400 font-bold'
                              : 'text-rose-400 font-bold'
                        }
                      >
                        {log.status} ({log.httpStatus})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex justify-between">
                      <span>{log.maskedSummary}</span>
                      <span className="font-mono">{log.correlationId}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
