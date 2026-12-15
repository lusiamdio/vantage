/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Stripe Treasury, Checkout, B2B Invoicing & Institutional Stipends Console
 * Strictly borderless dark fintech design with EN / FR / PT localization.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../services/i18nContext';
import {
  StripeEndpointGroup,
  StripeGatewayStatus,
  StripeApiCallResult,
  fetchStripeStatus,
  fetchStripeBalance,
  fetchStripeInvoices,
  createStripeInvoice,
  fetchStripeCheckoutSessions,
  fetchStripePaymentIntents,
  fetchStripeProducts,
  fetchStripeTransfers,
  createStripeTransfer,
} from '../../services/stripeClient';
import {
  CreditCard,
  Wallet,
  Send,
  Layers,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Receipt,
} from 'lucide-react';

interface StripeTreasuryConsoleProps {
  defaultTab?: StripeEndpointGroup;
}

export const StripeTreasuryConsole: React.FC<StripeTreasuryConsoleProps> = ({
  defaultTab = 'balance_invoices',
}) => {
  const { tr } = useI18n();
  const [activeGroup, setActiveGroup] = useState<StripeEndpointGroup>(defaultTab);
  const [gatewayStatus, setGatewayStatus] = useState<StripeGatewayStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [executingOp, setExecutingOp] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<{
    operation: string;
    result: StripeApiCallResult;
  } | null>(null);

  // Balance & Invoices State
  const [balanceData, setBalanceData] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [invoiceAmount, setInvoiceAmount] = useState('3500');
  const [invoiceCurrency, setInvoiceCurrency] = useState('USD');
  const [invoicePoNumber, setInvoicePoNumber] = useState('');
  const [invoiceMemo, setInvoiceMemo] = useState('Vantage Institutional Cohort License');

  // Checkout & PaymentIntents State
  const [checkoutSessions, setCheckoutSessions] = useState<any[]>([]);
  const [paymentIntents, setPaymentIntents] = useState<any[]>([]);

  // Connect Transfers / Stipends State
  const [transfers, setTransfers] = useState<any[]>([]);
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [destinationAccount, setDestinationAccount] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('50');
  const [payoutCurrency, setPayoutCurrency] = useState('USD');
  const [transferMemo, setTransferMemo] = useState('');

  // Catalog Products
  const [products, setProducts] = useState<any[]>([]);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    const res = await fetchStripeStatus();
    if (res.ok && res.data) {
      setGatewayStatus(res.data);
    }
    setLoadingStatus(false);
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const runOp = async (
    operation: string,
    fn: () => Promise<StripeApiCallResult>,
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
    id: StripeEndpointGroup;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'balance_invoices',
      label: tr('Balance & Invoices', 'Solde & Factures', 'Saldo e Faturas'),
      icon: <Wallet className="w-4 h-4" />,
    },
    {
      id: 'checkout_payments',
      label: tr('Checkout & Intents', 'Checkout & Paiements', 'Checkout e Pagamentos'),
      icon: <Receipt className="w-4 h-4" />,
    },
    {
      id: 'transfers_payouts',
      label: tr('Stipend Transfers', 'Transferts Bourses', 'Transferências'),
      icon: <Send className="w-4 h-4" />,
    },
    {
      id: 'catalog',
      label: tr('Stripe Products', 'Catalogue Stripe', 'Produtos Stripe'),
      icon: <Layers className="w-4 h-4" />,
    },
  ];

  const formatMinor = (minor: number | undefined, curr: string | undefined) => {
    if (typeof minor !== 'number') return '—';
    const c = (curr || 'usd').toUpperCase();
    return `${(minor / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${c}`;
  };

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
                    'Stripe Payments, Checkout & Treasury Gateway (API v1)',
                    'Passerelle Paiements, Checkout & Trésorerie Stripe (API v1)',
                    'Gateway de Pagamentos, Checkout e Tesouraria Stripe (API v1)'
                  )}
                </h2>
                <p className="text-xs text-slate-400">
                  {tr(
                    'Server-side Stripe proxy for global card/Apple Pay/Google Pay Checkout, B2B invoices, webhook settlement, and Connect transfers.',
                    'Proxy serveur Stripe pour Checkout mondial, factures B2B, règlement par webhook et transferts Connect.',
                    'Proxy de servidor Stripe para Checkout global, faturas B2B, liquidação por webhook e transferências Connect.'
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
                {gatewayStatus.environment === 'live'
                  ? tr('Stripe Live Active', 'Stripe Production Actif', 'Stripe Produção Ativo')
                  : tr('Stripe Test Mode Active', 'Stripe Mode Test Actif', 'Stripe Modo Teste Ativo')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 text-xs font-mono font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {tr('Waiting for STRIPE_SECRET_KEY', 'En attente de STRIPE_SECRET_KEY', 'A aguardar STRIPE_SECRET_KEY')}
              </span>
            )}

            <button
              type="button"
              onClick={() =>
                runOp('GET /v1/balance', fetchStripeBalance, (data) => {
                  setBalanceData(data);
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

        {gatewayStatus && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-950/80 p-3.5 rounded-xl">
              <span className="text-slate-500 block mb-0.5">{tr('Endpoint Host', 'Hôte API', 'Servidor API')}</span>
              <span className="font-mono text-slate-200 break-all">{gatewayStatus.baseUrl}</span>
            </div>
            <div className="bg-slate-950/80 p-3.5 rounded-xl">
              <span className="text-slate-500 block mb-0.5">{tr('Key Fingerprint', 'Empreinte Clé', 'Impressão Digital')}</span>
              <span className="font-mono text-teal-300">
                {gatewayStatus.fingerprint || tr('Scoped / Configured', 'Configurée', 'Configurada')}
              </span>
            </div>
            <div className="bg-slate-950/80 p-3.5 rounded-xl">
              <span className="text-slate-500 block mb-0.5">{tr('Webhook Signing', 'Signature Webhook', 'Assinatura Webhook')}</span>
              <span className={`font-mono ${gatewayStatus.webhookConfigured ? 'text-emerald-300' : 'text-amber-300'}`}>
                {gatewayStatus.webhookConfigured ? 'STRIPE_WEBHOOK_SECRET ✓' : 'Optional / Pending'}
              </span>
            </div>
            <div className="bg-slate-950/80 p-3.5 rounded-xl">
              <span className="text-slate-500 block mb-0.5">{tr('Environment Mode', 'Environnement', 'Ambiente')}</span>
              <span className="font-mono uppercase text-slate-200">{gatewayStatus.environment}</span>
            </div>
          </div>
        )}

        {gatewayStatus?.orgBudget && (
          <div className="bg-slate-950/70 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="text-slate-400 block">
                {tr('Verified Institutional Stipend Budget', 'Budget Bourses Institutionnel Vérifié', 'Orçamento de Bolsas Verificado')}
              </span>
              <span className="font-mono text-teal-300 font-bold">
                ${gatewayStatus.orgBudget.remainingBudgetUsd.toLocaleString()} USD remaining · $
                {gatewayStatus.orgBudget.remainingPeriodUsd.toLocaleString()} USD 30-day cap
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              Total Settled Licenses: ${gatewayStatus.orgBudget.totalSettledUsd.toLocaleString()} USD
            </span>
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
              className="text-[11px] text-slate-300 hover:text-white"
            >
              {tr('Dismiss', 'Fermer', 'Fechar')}
            </button>
          </div>
          {lastResult.result.message && <p>{lastResult.result.message}</p>}
          {lastResult.result.data && (
            <pre className="bg-slate-950/90 p-3 rounded-xl overflow-x-auto text-[11px] font-mono text-slate-200 max-h-56">
              {JSON.stringify(lastResult.result.data, null, 2)}
            </pre>
          )}
        </div>
      )}

      {/* Group Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveGroup(item.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              activeGroup === item.id
                ? 'bg-teal-400 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:text-white'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: BALANCE & B2B INVOICES */}
      {activeGroup === 'balance_invoices' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {tr('Stripe Treasury Balance', 'Solde de Trésorerie Stripe', 'Saldo de Tesouraria Stripe')}
              </h3>
              <button
                type="button"
                disabled={executingOp !== null}
                onClick={() =>
                  runOp('GET /v1/balance', fetchStripeBalance, (d) => setBalanceData(d))
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
              >
                {tr('Load Balance', 'Charger le Solde', 'Carregar Saldo')}
              </button>
            </div>
            {balanceData ? (
              <div className="space-y-2 text-xs">
                {(balanceData.available || []).map((b: any, i: number) => (
                  <div key={i} className="p-3 bg-slate-950 rounded-xl flex justify-between items-center">
                    <span className="font-mono uppercase text-slate-300">
                      Available ({b.currency || 'USD'})
                    </span>
                    <span className="font-mono font-bold text-emerald-300">
                      {typeof b.amount === 'number' ? formatMinor(b.amount, b.currency) : b.status || 'Active'}
                    </span>
                  </div>
                ))}
                {(balanceData.pending || []).map((b: any, i: number) => (
                  <div key={`p-${i}`} className="p-3 bg-slate-950 rounded-xl flex justify-between items-center">
                    <span className="font-mono uppercase text-slate-400">
                      Pending ({b.currency || 'USD'})
                    </span>
                    <span className="font-mono text-amber-300">
                      {typeof b.amount === 'number' ? formatMinor(b.amount, b.currency) : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                {tr(
                  'Click "Load Balance" to retrieve live available and pending settlement balances from Stripe.',
                  'Cliquez sur « Charger le Solde » pour afficher les soldes disponibles et en attente sur Stripe.',
                  'Clique em "Carregar Saldo" para obter os saldos disponíveis e pendentes no Stripe.'
                )}
              </p>
            )}
          </div>

          <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {tr('Create & List Stripe B2B Invoices', 'Factures B2B Stripe', 'Faturas B2B Stripe')}
              </h3>
              <button
                type="button"
                disabled={executingOp !== null}
                onClick={() =>
                  runOp('GET /v1/invoices', fetchStripeInvoices, (d) => {
                    if (Array.isArray(d?.data)) setInvoices(d.data);
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
              >
                {tr('List Invoices', 'Lister Factures', 'Listar Faturas')}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <input
                type="number"
                min="1"
                value={invoiceAmount}
                onChange={(e) => setInvoiceAmount(e.target.value)}
                placeholder="Amount"
                className="bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
              <select
                value={invoiceCurrency}
                onChange={(e) => setInvoiceCurrency(e.target.value)}
                className="bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
              >
                <option value="USD">USD</option>
                <option value="ZAR">ZAR</option>
                <option value="KES">KES</option>
                <option value="NGN">NGN</option>
              </select>
              <input
                type="text"
                value={invoicePoNumber}
                onChange={(e) => setInvoicePoNumber(e.target.value)}
                placeholder="PO Number (Optional)"
                className="bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
              />
            </div>
            <input
              type="text"
              value={invoiceMemo}
              onChange={(e) => setInvoiceMemo(e.target.value)}
              placeholder="Invoice Memo"
              className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
            <button
              type="button"
              disabled={executingOp !== null}
              onClick={() =>
                runOp('POST /v1/invoices', () =>
                  createStripeInvoice({
                    amount: Number(invoiceAmount) || 3500,
                    currency: invoiceCurrency,
                    po_number: invoicePoNumber || undefined,
                    memo: invoiceMemo || undefined,
                  })
                )
              }
              className="w-full py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-bold transition-colors disabled:opacity-50"
            >
              {tr('Create & Finalize Stripe Invoice', 'Créer & Finaliser Facture Stripe', 'Criar e Finalizar Fatura Stripe')}
            </button>

            {invoices.length > 0 && (
              <div className="space-y-2 max-h-48 overflow-y-auto text-xs pt-2">
                {invoices.map((inv: any) => (
                  <div key={inv.id} className="p-2.5 bg-slate-950 rounded-xl flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono text-white">{inv.id}</div>
                      <div className="text-[11px] text-slate-400">
                        {formatMinor(inv.amount_due ?? inv.total, inv.currency)} · {inv.status}
                      </div>
                    </div>
                    {inv.hosted_invoice_url && (
                      <a
                        href={inv.hosted_invoice_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-teal-300 hover:text-teal-200 font-semibold"
                      >
                        <span>Pay</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CHECKOUT SESSIONS & PAYMENT INTENTS */}
      {activeGroup === 'checkout_payments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {tr('Stripe Checkout Sessions', 'Sessions Stripe Checkout', 'Sessões Stripe Checkout')}
              </h3>
              <button
                type="button"
                disabled={executingOp !== null}
                onClick={() =>
                  runOp('GET /v1/checkout/sessions', fetchStripeCheckoutSessions, (d) => {
                    if (Array.isArray(d?.data)) setCheckoutSessions(d.data);
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
              >
                {tr('Load Sessions', 'Charger Sessions', 'Carregar Sessões')}
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
              {checkoutSessions.length === 0 ? (
                <p className="text-slate-400">
                  {tr('Click "Load Sessions" to inspect hosted Stripe Checkout Sessions.', 'Cliquez sur « Charger Sessions ».', 'Clique em "Carregar Sessões".')}
                </p>
              ) : (
                checkoutSessions.map((cs: any) => (
                  <div key={cs.id} className="p-3 bg-slate-950 rounded-xl flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono text-white">{cs.id}</div>
                      <div className="text-[11px] text-slate-400">
                        {formatMinor(cs.amount_total, cs.currency)} · {cs.payment_status} · {cs.customer_email || cs.client_reference_id || ''}
                      </div>
                    </div>
                    {cs.url && cs.payment_status !== 'paid' && (
                      <a
                        href={cs.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-teal-300 font-semibold"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {tr('Stripe PaymentIntents', 'PaymentIntents Stripe', 'PaymentIntents Stripe')}
              </h3>
              <button
                type="button"
                disabled={executingOp !== null}
                onClick={() =>
                  runOp('GET /v1/payment_intents', fetchStripePaymentIntents, (d) => {
                    if (Array.isArray(d?.data)) setPaymentIntents(d.data);
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
              >
                {tr('Load Intents', 'Charger Paiements', 'Carregar Pagamentos')}
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
              {paymentIntents.length === 0 ? (
                <p className="text-slate-400">
                  {tr('Click "Load Intents" to retrieve settled card and wallet payment intents.', 'Cliquez sur « Charger Paiements ».', 'Clique em "Carregar Pagamentos".')}
                </p>
              ) : (
                paymentIntents.map((pi: any) => (
                  <div key={pi.id} className="p-3 bg-slate-950 rounded-xl flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono text-white">{pi.id}</div>
                      <div className="text-[11px] text-slate-400">
                        {formatMinor(pi.amount, pi.currency)} · {pi.status}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CONNECT TRANSFERS / STIPENDS */}
      {activeGroup === 'transfers_payouts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-white">
              {tr('Disburse Candidate Stipend (Stripe Connect)', 'Verser une Bourse (Stripe Connect)', 'Enviar Bolsa (Stripe Connect)')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Recipient Full Name"
                className="bg-slate-950 rounded-xl px-3 py-2 text-white focus:outline-none"
              />
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="Cohort Member Email"
                className="bg-slate-950 rounded-xl px-3 py-2 text-white focus:outline-none"
              />
              <input
                type="text"
                value={destinationAccount}
                onChange={(e) => setDestinationAccount(e.target.value)}
                placeholder="Connect Account (acct_...)"
                className="bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                />
                <select
                  value={payoutCurrency}
                  onChange={(e) => setPayoutCurrency(e.target.value)}
                  className="bg-slate-950 rounded-xl px-2.5 py-2 text-white font-mono focus:outline-none"
                >
                  <option value="USD">USD</option>
                  <option value="ZAR">ZAR</option>
                  <option value="KES">KES</option>
                  <option value="NGN">NGN</option>
                </select>
              </div>
            </div>
            <input
              type="text"
              value={transferMemo}
              onChange={(e) => setTransferMemo(e.target.value)}
              placeholder="Stipend description (Optional)"
              className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
            <button
              type="button"
              disabled={executingOp !== null}
              onClick={() =>
                runOp('POST /v1/transfers', () =>
                  createStripeTransfer({
                    recipientName,
                    recipientEmail,
                    destination: destinationAccount,
                    amount: Number(payoutAmount) || 50,
                    currency: payoutCurrency,
                    description: transferMemo || undefined,
                  })
                )
              }
              className="w-full py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-bold transition-colors disabled:opacity-50"
            >
              {tr('Execute Cap-Verified Transfer', 'Exécuter Transfert Vérifié', 'Executar Transferência Verificada')}
            </button>
          </div>

          <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {tr('Recent Stripe Transfers', 'Transferts Stripe Récents', 'Transferências Stripe Recentes')}
              </h3>
              <button
                type="button"
                disabled={executingOp !== null}
                onClick={() =>
                  runOp('GET /v1/transfers', fetchStripeTransfers, (d) => {
                    if (Array.isArray(d?.data)) setTransfers(d.data);
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
              >
                {tr('Load Transfers', 'Charger Transferts', 'Carregar Transferências')}
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
              {transfers.length === 0 ? (
                <p className="text-slate-400">
                  {tr('Click "Load Transfers" to inspect organization-scoped Stripe transfers.', 'Cliquez sur « Charger Transferts ».', 'Clique em "Carregar Transferências".')}
                </p>
              ) : (
                transfers.map((t: any) => (
                  <div key={t.id} className="p-3 bg-slate-950 rounded-xl flex justify-between items-center">
                    <span className="font-mono text-white">{t.id}</span>
                    <span className="font-mono text-teal-300">{formatMinor(t.amount, t.currency)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STRIPE PRODUCT CATALOG */}
      {activeGroup === 'catalog' && (
        <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              {tr('Active Stripe Products & License SKUs', 'Produits & Licences Stripe Actifs', 'Produtos e Licenças Stripe Ativos')}
            </h3>
            <button
              type="button"
              disabled={executingOp !== null}
              onClick={() =>
                runOp('GET /v1/products', fetchStripeProducts, (d) => {
                  if (Array.isArray(d?.data)) setProducts(d.data);
                })
              }
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300"
            >
              {tr('Load Catalog', 'Charger Catalogue', 'Carregar Catálogo')}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {products.length === 0 ? (
              <p className="text-slate-400 col-span-full">
                {tr('Click "Load Catalog" to view active Stripe products.', 'Cliquez sur « Charger Catalogue ».', 'Clique em "Carregar Catálogo".')}
              </p>
            ) : (
              products.map((prod: any) => (
                <div key={prod.id} className="p-4 bg-slate-950 rounded-xl space-y-1">
                  <div className="font-bold text-white">{prod.name}</div>
                  <div className="font-mono text-[11px] text-teal-300">{prod.id}</div>
                  {prod.description && <p className="text-slate-400">{prod.description}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Audit Telemetry Ledger */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-3">
        <h3 className="text-sm font-bold text-white">
          {tr('Masked Stripe Gateway Audit Ledger', 'Journal d’Audit Passerelle Stripe', 'Registo de Auditoria Stripe')}
        </h3>
        {!gatewayStatus?.recentLogs?.length ? (
          <p className="text-xs text-slate-400">
            {tr('No Stripe API requests logged yet.', 'Aucune requête Stripe enregistrée.', 'Ainda não há pedidos Stripe registados.')}
          </p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto text-xs">
            {gatewayStatus.recentLogs.map((log) => (
              <div key={log.id} className="p-3 bg-slate-950 rounded-xl flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-teal-300">{log.operationId}</span>
                  <span className="text-slate-400 ml-2">{log.maskedSummary}</span>
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  HTTP {log.httpStatus} · {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
