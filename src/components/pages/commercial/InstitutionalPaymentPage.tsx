/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Institutional License Payment Checkout Page
 * Supports MPESA, EFT / Ozow, Bank Transfer / Wire, and Google Pay
 * with multi-currency conversion for African and international institutions.
 */

import React, { useState, useEffect } from 'react';
import { useI18n } from '../../../services/i18nContext';
import {
  fetchStripeBalance,
  createStripeInvoice,
} from '../../../services/stripeClient';
import { getAuthRequestHeaders } from '../../../services/supabase';

type PaymentMethodType = 'stripe' | 'mpesa' | 'eft' | 'bank_transfer' | 'google_pay';
type CurrencyType = 'USD' | 'ZAR' | 'KES' | 'NGN';

interface InstitutionalPaymentPageProps {
  onNavigate: (view: string) => void;
  onPaymentSuccess?: () => void;
}

export const InstitutionalPaymentPage: React.FC<InstitutionalPaymentPageProps> = ({
  onNavigate,
  onPaymentSuccess,
}) => {
  const { tr } = useI18n();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>('stripe');
  const [currency, setCurrency] = useState<CurrencyType>('USD');
  const [candidateScale, setCandidateScale] = useState<'1000' | '2500' | '5000'>('1000');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [transactionId, setTransactionId] = useState<string>('');
  const [stripeCheckoutUrl, setStripeCheckoutUrl] = useState<string | null>(null);
  const [serverAmount, setServerAmount] = useState<number | null>(null);
  const [invoiceRecord, setInvoiceRecord] = useState<any>(null);
  const [stripeInvoiceId, setStripeInvoiceId] = useState<string>('');
  const [verificationStatus, setVerificationStatus] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [authRequiredError, setAuthRequiredError] = useState(false);

  // Form details
  const [institutionName, setInstitutionName] = useState('');
  const [billingEmail, setBillingEmail] = useState('');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [bankReference, setBankReference] = useState('');
  const [stripePoNumber, setStripePoNumber] = useState('');
  const [stripeMemo, setStripeMemo] = useState('');
  const [stripeCheckLoading, setStripeCheckLoading] = useState(false);
  const [stripeCheckFeedback, setStripeCheckFeedback] = useState<{
    ok: boolean;
    message: string;
    detail?: string;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const returnedTx = params.get('stripe_tx');
    const returnedSession = params.get('stripe_session_id');
    if (returnedTx && returnedSession) {
      setTransactionId(returnedTx);
      setPaymentCompleted(true);
      setVerificationStatus('verifying');
      fetch('/api/commercial/payment-verify', {
        method: 'POST',
        headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify({ transactionId: returnedTx }),
      })
        .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
        .then(({ ok, d }) => {
          if (ok && d?.verified) {
            setVerificationStatus('settled');
            if (onPaymentSuccess) onPaymentSuccess();
          } else {
            setVerificationStatus(
              d?.message ||
                tr(
                  'Awaiting verified Stripe webhook confirmation.',
                  'En attente de confirmation du webhook Stripe.',
                  'A aguardar confirmação verificada do webhook Stripe.'
                )
            );
          }
        })
        .catch(() => setVerificationStatus('pending'));
    }
  }, [onPaymentSuccess, tr]);

  // Display estimate calculations (authoritative pricing is computed on the server)
  const basePriceUsd = candidateScale === '1000' ? 3500 : candidateScale === '2500' ? 7500 : 12000;
  const currencyRates: Record<CurrencyType, { rate: number; symbol: string; prefix: string }> = {
    USD: { rate: 1, symbol: '$', prefix: 'USD' },
    ZAR: { rate: 18.5, symbol: 'R', prefix: 'ZAR' },
    KES: { rate: 130, symbol: 'KSh', prefix: 'KES' },
    NGN: { rate: 1550, symbol: '₦', prefix: 'NGN' },
  };

  const calculatedAmount = Math.round(basePriceUsd * currencyRates[currency].rate);
  const displayedAmount = serverAmount !== null ? serverAmount : calculatedAmount;
  const formattedPrice = `${currencyRates[currency].symbol} ${displayedAmount.toLocaleString()}`;

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setPaymentError(null);
    setAuthRequiredError(false);

    try {
      const res = await fetch('/api/commercial/institutional-checkout', {
        method: 'POST',
        headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify({
          institutionName: institutionName.trim(),
          billingEmail: billingEmail.trim(),
          method: selectedMethod,
          currency,
          candidateScale: Number(candidateScale),
          ...(stripeInvoiceId ? { stripeInvoiceId } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setAuthRequiredError(true);
        }
        setPaymentError(
          data?.error ||
            tr(
              'Unable to initiate checkout verification. Please sign in and verify your billing details.',
              'Impossible d’initier le paiement. Veuillez vous connecter et vérifier vos coordonnées.',
              'Não foi possível iniciar o pagamento. Inicie sessão e verifique os dados de faturação.'
            )
        );
        return;
      }
      setTransactionId(data.transactionId || '');
      setStripeCheckoutUrl(data.checkoutUrl || null);
      setServerAmount(typeof data.amount === 'number' ? data.amount : null);
      setInvoiceRecord(data.invoice || null);
      setVerificationStatus(data.paymentStatus === 'verified' ? 'settled' : 'pending');
      setPaymentCompleted(true);
      if (data.paymentStatus === 'verified' && onPaymentSuccess) {
        onPaymentSuccess();
      }
    } catch {
      setPaymentError(
        tr(
          'Network error while connecting to payment settlement server.',
          'Erreur réseau lors de la connexion au serveur de règlement.',
          'Erro de rede ao ligar ao servidor de liquidação de pagamentos.'
        )
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRunStripeAction = async (mode: 'balance' | 'invoice') => {
    setStripeCheckLoading(true);
    setStripeCheckFeedback(null);
    try {
      const res =
        mode === 'balance'
          ? await fetchStripeBalance()
          : await createStripeInvoice({
              amount: calculatedAmount,
              currency,
              po_number: stripePoNumber.trim() || undefined,
              memo:
                stripeMemo.trim() ||
                `Vantage Institutional License (${institutionName || 'Enterprise'} · ${candidateScale} seats)`,
              customer_email: billingEmail.trim() || undefined,
            });

      if (res.status === 401) {
        setStripeCheckFeedback({
          ok: false,
          message: tr(
            'Sign in to your Vantage account to execute authenticated Stripe treasury calls.',
            'Connectez-vous à votre compte Vantage pour exécuter les appels Stripe authentifiés.',
            'Inicie sessão na sua conta Vantage para executar chamadas Stripe autenticadas.'
          ),
        });
      } else if (res.unconfigured) {
        setStripeCheckFeedback({
          ok: false,
          message: tr(
            'Stripe secret key is not configured on the server yet. Invoice provisioning can still proceed.',
            'La clé secrète Stripe n’est pas encore configurée côté serveur. La facturation peut continuer.',
            'A chave secreta Stripe ainda não está configurada no servidor. A faturação pode continuar.'
          ),
          detail: res.missingEnvVars?.join(', '),
        });
      } else if (res.ok) {
        const createdId = res.data?.id || res.data?.invoice?.id;
        if (mode === 'invoice' && createdId) {
          setStripeInvoiceId(String(createdId));
        }
        setStripeCheckFeedback({
          ok: true,
          message:
            mode === 'balance'
              ? tr(
                  'Stripe treasury connection verified.',
                  'Connexion trésorerie Stripe vérifiée.',
                  'Ligação de tesouraria Stripe verificada.'
                )
              : tr(
                  'Stripe B2B invoice created and finalized.',
                  'Facture B2B Stripe créée et finalisée.',
                  'Fatura B2B Stripe criada e finalizada.'
                ),
          detail: JSON.stringify(res.data || {}),
        });
      } else {
        setStripeCheckFeedback({
          ok: false,
          message: res.message || res.error || 'Stripe API returned an error.',
        });
      }
    } finally {
      setStripeCheckLoading(false);
    }
  };

  const handleVerifySettlement = async () => {
    if (!transactionId) return;
    setVerificationStatus('verifying');
    try {
      const res = await fetch('/api/commercial/payment-verify', {
        method: 'POST',
        headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify({ transactionId }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.verified) {
        setVerificationStatus('settled');
        setInvoiceRecord((prev: any) => ({ ...(prev || {}), paymentStatus: 'verified' }));
        if (onPaymentSuccess) {
          onPaymentSuccess();
        }
      } else if (res.ok) {
        setVerificationStatus(
          data?.message ||
            tr(
              'Awaiting verified payment gateway webhook confirmation.',
              'En attente de confirmation de la passerelle de paiement.',
              'A aguardar confirmação verificada do gateway de pagamento.'
            )
        );
      } else {
        setVerificationStatus(
          data?.error ||
            tr('Verification failed', 'Échec de la vérification', 'Falha na verificação')
        );
      }
    } catch {
      setVerificationStatus(
        tr(
          'Network error during verification',
          'Erreur réseau lors de la vérification',
          'Erro de rede durante a verificação'
        )
      );
    }
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-12 max-w-6xl mx-auto space-y-10 text-slate-100">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between print:hidden">
        <button
          onClick={() => onNavigate('commercial_b2b')}
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors"
        >
          <span>{tr('← Back to Institutional Licensing', '← Retour aux licences institutionnelles', '← Voltar ao Licenciamento Institucional')}</span>
        </button>
        <span className="px-3 py-1 rounded-full bg-teal-500/10 text-teal-400 text-xs font-mono font-semibold">
          {tr('SECURE ENTERPRISE CHECKOUT', 'PAIEMENT ENTREPRISE SÉCURISÉ', 'CHECKOUT EMPRESARIAL SEGURO')}
        </span>
      </div>

      {/* Page Title */}
      <div className="space-y-3 text-left print:hidden">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          {tr('Deploy Institutional License', 'Déployer la licence institutionnelle', 'Implementar Licença Institucional')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
          {tr(
            'Provision your university cohort or corporate talent console. Complete payment via MPESA, EFT, Bank Wire, or Google Pay with statutory tax invoicing.',
            'Provisionnez votre cohorte universitaire ou console RH. Réglez par M-PESA, EFT, virement bancaire ou Google Pay avec facturation fiscale réglementaire.',
            'Provisione a sua coorte universitária ou consola corporativa de talentos. Conclua o pagamento via M-PESA, EFT, Transferência Bancária ou Google Pay com faturação fiscal legal.'
          )}
        </p>
      </div>

      {paymentCompleted ? (
        <div className="bg-slate-900 rounded-3xl p-8 sm:p-12 shadow-2xl space-y-6 max-w-3xl mx-auto">
          <div className="text-center space-y-2">
            <div
              className={`w-16 h-16 rounded-full text-3xl font-bold flex items-center justify-center mx-auto ${
                verificationStatus === 'settled'
                  ? 'bg-emerald-400/20 text-emerald-300'
                  : 'bg-amber-400/20 text-amber-300'
              }`}
            >
              {verificationStatus === 'settled' ? '✓' : '◷'}
            </div>
            <h2 className="text-2xl font-bold text-white">
              {verificationStatus === 'settled'
                ? tr('License Activated & Payment Verified', 'Licence activée & paiement vérifié', 'Licença Ativada e Pagamento Verificado')
                : tr('Tax Invoice Issued — Awaiting Gateway Settlement', 'Facture émise — En attente du règlement', 'Fatura Emitida — A Aguardar Liquidação')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {tr(
                'Invoice recorded for ',
                'Facture enregistrée pour ',
                'Fatura registada para '
              )}
              <strong className="text-white">{institutionName}</strong>
              {tr(
                ' (billing contact: ',
                ' (contact de facturation : ',
                ' (contacto de faturação: '
              )}
              <strong className="text-white">{billingEmail}</strong>
              {verificationStatus === 'settled'
                ? tr(
                    '). Workspace seats and admin access are now active.',
                    '). Les places et l’accès administrateur sont désormais actifs.',
                    '). As vagas e o acesso de administrador estão agora ativos.'
                  )
                : tr(
                    '). Institutional seats and admin membership unlock automatically once the payment gateway confirms settlement.',
                    '). Les places et droits administrateur sont débloqués dès la confirmation de la passerelle de paiement.',
                    '). As vagas institucionais e o acesso de administrador são desbloqueados após confirmação do gateway de pagamento.'
                  )}
            </p>
          </div>

          <div className="p-5 bg-slate-950/90 rounded-2xl text-xs font-mono text-left text-slate-300 space-y-2">
            <div className="flex justify-between pb-2 mb-2 text-teal-400 font-bold">
              <span>{tr('OFFICIAL TAX INVOICE SUMMARY', 'RÉCAPITULATIF DE FACTURE FISCALE OFFICIELLE', 'RESUMO DA FATURA FISCAL OFICIAL')}</span>
              <span>{invoiceRecord?.invoiceNumber || `INV-${transactionId}`}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{tr('Institution:', 'Institution :', 'Instituição:')}</span>
              <span className="text-white">{institutionName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{tr('Candidate Pool:', 'Vivier de candidats :', 'Grupo de Candidatos:')}</span>
              <span className="text-teal-400">
                {candidateScale} {tr('Candidate Assessment Seats', 'places d’évaluation de candidats', 'vagas de avaliação de candidatos')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{tr('Authoritative Invoice Amount:', 'Montant officiel :', 'Valor Oficial da Fatura:')}</span>
              <span className="text-white font-bold">{formattedPrice} ({currency})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{tr('Payment Status:', 'Statut du paiement :', 'Estado do Pagamento:')}</span>
              <span className={verificationStatus === 'settled' ? 'text-emerald-400 font-bold uppercase' : 'text-amber-400 font-bold uppercase'}>
                {verificationStatus === 'settled'
                  ? tr('VERIFIED', 'VÉRIFIÉ', 'VERIFICADO')
                  : tr('PENDING GATEWAY', 'EN ATTENTE PASSERELLES', 'PENDENTE GATEWAY')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{tr('Payment Channel:', 'Canal de paiement :', 'Canal de Pagamento:')}</span>
              <span className="uppercase text-teal-300">{selectedMethod.replace('_', ' ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{tr('Transaction ID:', 'ID de transaction :', 'ID da Transação:')}</span>
              <span className="text-slate-400">{transactionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{tr('Issued At:', 'Émise le :', 'Emitida em:')}</span>
              <span className="text-slate-400">
                {invoiceRecord?.issuedAt ? new Date(invoiceRecord.issuedAt).toLocaleString() : new Date().toLocaleString()}
              </span>
            </div>
          </div>

          {/* Gateway Verification Box */}
          <div className="p-4 bg-slate-950/60 rounded-2xl space-y-3 text-left print:hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-white block">
                  {tr(
                    'Gateway Settlement Confirmation',
                    'Confirmation du règlement par la passerelle',
                    'Confirmação de Liquidação pelo Gateway'
                  )}
                </span>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {tr(
                    'Settlement is confirmed exclusively via signed server-to-server Stripe webhooks or verified Stripe Checkout session checks.',
                    'Le règlement est confirmé exclusivement via les webhooks signés Stripe ou la vérification de session Checkout.',
                    'A liquidação é confirmada exclusivamente através de webhooks assinados Stripe ou verificação da sessão Checkout.'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {stripeCheckoutUrl && verificationStatus !== 'settled' && (
                  <a
                    href={stripeCheckoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 text-xs font-bold text-white bg-indigo-500 hover:bg-indigo-400 rounded-xl transition-colors whitespace-nowrap"
                  >
                    {tr('Complete Payment on Stripe →', 'Payer sur Stripe →', 'Pagar no Stripe →')}
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleVerifySettlement}
                  disabled={verificationStatus === 'verifying' || verificationStatus === 'settled'}
                  className="px-4 py-2 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap"
                >
                  {verificationStatus === 'settled'
                    ? tr('✓ Settlement Verified', '✓ Règlement vérifié', '✓ Liquidação Verificada')
                    : verificationStatus === 'verifying'
                    ? tr('Checking Stripe...', 'Vérification...', 'A verificar...')
                    : tr('Check Stripe Payment Status', 'Vérifier le statut Stripe', 'Verificar Estado Stripe')}
                </button>
              </div>
            </div>
            {verificationStatus && verificationStatus !== 'settled' && verificationStatus !== 'pending' && verificationStatus !== 'verifying' && (
              <p className="text-xs text-amber-300">{verificationStatus}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-5 py-3 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 rounded-xl transition-colors"
            >
              {tr('Print Tax Invoice (PDF)', 'Imprimer la facture fiscale (PDF)', 'Imprimir Fatura Fiscal (PDF)')}
            </button>
            <button
              onClick={() => onNavigate('institutional')}
              disabled={verificationStatus !== 'settled'}
              className="px-7 py-3 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-md"
            >
              {verificationStatus === 'settled'
                ? tr('Enter Institutional Console Now →', 'Accéder à la console institutionnelle →', 'Aceder à Consola Institucional Agora →')
                : tr('Console Unlocks Upon Settlement', 'Console débloquée après règlement', 'Consola Desbloqueada Após Liquidação')}
            </button>
            <button
              onClick={() => onNavigate('landing')}
              className="px-5 py-3 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-xl transition-colors"
            >
              {tr('Back to Home', 'Retour à l’accueil', 'Voltar ao Início')}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start text-left">
          {/* Payment Methods and Form */}
          <div className="lg:col-span-7 bg-slate-900 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6">
            <div>
              <span className="text-xs font-mono text-teal-400 font-bold block mb-1">{tr('STEP 01', 'ÉTAPE 01', 'PASSO 01')}</span>
              <h2 className="text-lg font-bold text-white">
                {tr('Select Enterprise Payment Method', 'Sélectionner le mode de paiement entreprise', 'Selecionar Método de Pagamento Empresarial')}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {tr('Compliant with regional Central Bank settlement networks', 'Conforme aux réseaux régionaux de règlement des banques centrales', 'Conforme às redes regionais de liquidação dos Bancos Centrais')}
              </p>
            </div>

            {/* Payment Method Selector Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {/* MPESA */}
              <button
                type="button"
                onClick={() => setSelectedMethod('mpesa')}
                className={`p-3.5 rounded-2xl flex flex-col items-center justify-center text-center gap-2 transition-all ${
                  selectedMethod === 'mpesa'
                    ? 'bg-slate-900 ring-2 ring-emerald-400 text-white'
                    : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                <div className="h-6 flex items-center justify-center">
                  <img
                    src="/assets/aistudio/M-pesa-logo_a0e3823e.png"
                    alt="M-Pesa"
                    className="h-6 w-auto object-contain rounded-sm"
                  />
                </div>
                <span className="text-xs font-bold font-mono">M-PESA</span>
                <span className="text-[10px] text-slate-500">STK Push</span>
              </button>

              {/* EFT / Ozow */}
              <button
                type="button"
                onClick={() => setSelectedMethod('eft')}
                className={`p-3.5 rounded-2xl flex flex-col items-center justify-center text-center gap-2 transition-all ${
                  selectedMethod === 'eft'
                    ? 'bg-teal-950/60 ring-2 ring-teal-400 text-white'
                    : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                <span className="text-xl">⚡</span>
                <span className="text-xs font-bold font-mono">EFT / Ozow</span>
                <span className="text-[10px] text-slate-500">{tr('Instant Debit', 'Débit instantané', 'Débito Instantâneo')}</span>
              </button>

              {/* Bank Transfer / Wire */}
              <button
                type="button"
                onClick={() => setSelectedMethod('bank_transfer')}
                className={`p-3.5 rounded-2xl flex flex-col items-center justify-center text-center gap-2 transition-all ${
                  selectedMethod === 'bank_transfer'
                    ? 'bg-cyan-950/60 ring-2 ring-cyan-400 text-white'
                    : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                <span className="text-xl">🏛️</span>
                <span className="text-xs font-bold font-mono">{tr('Bank Wire', 'Virement', 'Transferência')}</span>
                <span className="text-[10px] text-slate-500">SWIFT / ACH</span>
              </button>

              {/* Google Pay */}
              <button
                type="button"
                onClick={() => setSelectedMethod('google_pay')}
                className={`p-3.5 rounded-2xl flex flex-col items-center justify-center text-center gap-2 transition-all ${
                  selectedMethod === 'google_pay'
                    ? 'bg-slate-900 ring-2 ring-teal-400 text-white'
                    : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                <div className="h-6 flex items-center justify-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 512 204"
                    className="h-5 w-auto"
                    aria-label="Google Pay"
                  >
                    <title>google-pay</title>
                    <path
                      fill="#5f6368"
                      d="M362.927 55.057c14.075 0 24.952 3.839 33.27 11.517c8.317 7.677 12.155 17.914 12.155 30.71v61.42h-17.914V144.63h-.64c-7.677 11.517-18.554 17.275-31.35 17.275c-10.877 0-20.474-3.2-28.151-9.597c-7.038-6.398-11.517-15.355-11.517-24.952q0-15.356 11.517-24.953c7.677-6.398 18.554-8.957 31.35-8.957c11.516 0 20.474 1.92 27.511 6.398v-4.478c0-5.972-2.229-11.943-6.688-15.834l-.99-.801c-5.118-4.479-11.516-7.038-18.553-7.038q-16.315 0-24.953 13.436L321.34 74.89c10.236-13.436 23.672-19.834 41.587-19.834M272.715 11.55c11.48 0 22.39 3.995 31.113 11.445l1.517 1.35c8.957 7.678 13.435 19.195 13.435 31.351s-4.478 23.033-13.435 31.35s-19.834 12.796-32.63 12.796l-30.71-.64v59.502H222.81V11.55zm92.77 97.25q-11.516 0-19.193 5.758q-7.678 4.798-7.678 13.435c0 5.119 2.56 9.597 6.398 12.157c4.479 3.199 9.597 5.118 14.716 5.118c7.165 0 14.331-2.787 19.936-7.84l1.177-1.117c6.398-5.758 9.597-12.796 9.597-20.474c-5.758-4.478-14.076-7.038-24.952-7.038m-91.49-79.336h-31.99V80.65h31.99c7.037 0 14.075-2.559 18.554-7.677c10.236-9.597 10.236-25.592.64-35.19l-.64-.64c-5.119-5.118-11.517-8.317-18.555-7.677M512 58.256l-63.34 145.235h-19.194l23.672-50.544l-41.587-94.051h20.474l30.07 72.297h.64l29.431-72.297H512z"
                    />
                    <path
                      fill="#4285f4"
                      d="M165.868 86.407c0-5.758-.64-11.516-1.28-17.274H84.615v32.63h45.425c-1.919 10.236-7.677 19.833-16.634 25.592v21.113h27.511c15.995-14.715 24.952-36.469 24.952-62.06"
                    />
                    <path
                      fill="#34a853"
                      d="M84.614 168.942c23.032 0 42.226-7.678 56.302-20.474l-27.511-21.113c-7.678 5.118-17.275 8.317-28.791 8.317c-21.754 0-40.948-14.715-47.346-35.189H9.118v21.753c14.715 28.791 43.506 46.706 75.496 46.706"
                    />
                    <path
                      fill="#fbbc04"
                      d="M37.268 100.483c-3.838-10.237-3.838-21.753 0-32.63V46.1H9.118c-12.157 23.673-12.157 51.824 0 76.136z"
                    />
                    <path
                      fill="#ea4335"
                      d="M84.614 33.304c12.156 0 23.672 4.479 32.63 12.796l24.312-24.312C126.2 7.712 105.727-.605 85.253.034c-31.99 0-61.42 17.915-75.496 46.706l28.151 21.753c5.758-20.474 24.952-35.189 46.706-35.189"
                    />
                  </svg>
                </div>
                <span className="text-xs font-bold font-mono">Google Pay</span>
                <span className="text-[10px] text-slate-500">{tr('1-Click Pay', 'Paiement 1 clic', 'Pagamento 1 Clique')}</span>
              </button>

              {/* Stripe Checkout & B2B Invoicing */}
              <button
                type="button"
                onClick={() => setSelectedMethod('stripe')}
                className={`p-3.5 rounded-2xl flex flex-col items-center justify-center text-center gap-2 transition-all ${
                  selectedMethod === 'stripe'
                    ? 'bg-indigo-950/60 ring-2 ring-teal-400 text-white'
                    : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                <span className="text-sm font-black font-mono tracking-wider text-indigo-300 h-6 flex items-center">
                  STRIPE
                </span>
                <span className="text-xs font-bold font-mono">{tr('Stripe', 'Stripe', 'Stripe')}</span>
                <span className="text-[10px] text-slate-500">Cards · Invoices</span>
              </button>
            </div>

            {/* Method-Specific Input Fields */}
            <form onSubmit={handlePay} className="space-y-4 pt-2">
              <div className="pt-4">
                <span className="text-xs font-mono text-teal-400 font-bold block mb-1">{tr('STEP 02', 'ÉTAPE 02', 'PASSO 02')}</span>
                <h3 className="text-sm font-bold text-white mb-3">
                  {tr('Institutional & Billing Details', 'Coordonnées institutionnelles & de facturation', 'Dados Institucionais e de Faturação')}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {tr('University / Enterprise Name', 'Nom de l’université / entreprise', 'Nome da Universidade / Empresa')}
                  </label>
                  <input
                    type="text"
                    required
                    value={institutionName}
                    onChange={(e) => setInstitutionName(e.target.value)}
                    placeholder={tr('Institution or Enterprise Name', 'Nom de l’institution ou entreprise', 'Nome da Instituição ou Empresa')}
                    className="w-full bg-slate-950 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {tr('Procurement Billing Email', 'E-mail de facturation', 'E-mail de Faturação')}
                  </label>
                  <input
                    type="email"
                    required
                    value={billingEmail}
                    onChange={(e) => setBillingEmail(e.target.value)}
                    placeholder="billing@institution.org"
                    className="w-full bg-slate-950 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                  />
                </div>
              </div>

              {/* Dynamic Method Details */}
              {selectedMethod === 'mpesa' && (
                <div className="p-4 bg-slate-950/80 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/aistudio/M-pesa-logo_a0e3823e.png"
                      alt="M-Pesa"
                      className="h-6 w-auto object-contain rounded-sm"
                    />
                    <span className="text-white font-bold text-xs">M-PESA Express STK Push</span>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      {tr('M-Pesa Registered Mobile Number (+254 / +255 / +256 / +27)', 'Numéro mobile M-Pesa enregistré (+254 / +255 / +256 / +27)', 'Número de telemóvel M-Pesa registado (+254 / +255 / +256 / +27)')}
                    </label>
                    <input
                      type="tel"
                      required
                      value={mpesaPhone}
                      onChange={(e) => setMpesaPhone(e.target.value)}
                      placeholder="+254 700 000 000"
                      className="w-full bg-slate-950 text-white font-mono rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      {tr(
                        `An STK PIN prompt for ${formattedPrice} will be pushed to your mobile device immediately.`,
                        `Une invite PIN STK de ${formattedPrice} sera envoyée immédiatement sur votre mobile.`,
                        `Um pedido PIN STK de ${formattedPrice} será enviado imediatamente para o seu telemóvel.`
                      )}
                    </p>
                  </div>
                </div>
              )}

              {selectedMethod === 'eft' && (
                <div className="p-4 bg-teal-950/20 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-teal-400 font-bold text-xs">
                      {tr('Ozow / South African Instant EFT', 'Ozow / EFT instantané Afrique du Sud', 'Ozow / EFT Instantâneo África do Sul')}
                    </span>
                    <span className="text-[10px] text-slate-400">{tr('SARB Regulated', 'Régulé SARB', 'Regulado pela SARB')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 bg-slate-950 rounded-xl">Standard Bank</div>
                    <div className="p-2.5 bg-slate-950 rounded-xl">First National Bank (FNB)</div>
                    <div className="p-2.5 bg-slate-950 rounded-xl">Absa Bank</div>
                    <div className="p-2.5 bg-slate-950 rounded-xl">Nedbank / Capitec</div>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {tr(
                      'You will authenticate directly with your institution’s corporate banking portal with zero card fees.',
                      'Vous vous authentifierez directement via le portail bancaire de votre institution sans frais de carte.',
                      'Irá autenticar-se diretamente no portal bancário da sua instituição sem taxas de cartão.'
                    )}
                  </p>
                </div>
              )}

              {selectedMethod === 'bank_transfer' && (
                <div className="p-4 bg-cyan-950/20 rounded-2xl space-y-2.5 text-xs">
                  <span className="text-cyan-400 font-bold block">
                    {tr('Institutional Wire & Electronic Funds Transfer', 'Virement bancaire & transfert électronique institutionnel', 'Transferência Bancária Institucional e Eletrónica')}
                  </span>
                  <div className="p-3 bg-slate-950 rounded-xl space-y-1 font-mono text-[11px] text-slate-300">
                    <div><span className="text-slate-500">{tr('Bank:', 'Banque :', 'Banco:')}</span> Standard Chartered Commercial Bank</div>
                    <div><span className="text-slate-500">{tr('Beneficiary:', 'Bénéficiaire :', 'Beneficiário:')}</span> Vantage Psychometric Systems Ltd</div>
                    <div><span className="text-slate-500">SWIFT / BIC:</span> SCBLKENX001</div>
                    <div><span className="text-slate-500">{tr('Account No (Multi-Currency):', 'N° de compte (Multidevise) :', 'N.º de Conta (Multimoeda):')}</span> 0108 5549 2001</div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      {tr('Purchase Order / Bank Transaction Reference', 'Bon de commande / Référence bancaire', 'Ordem de Compra / Referência Bancária')}
                    </label>
                    <input
                      type="text"
                      required
                      value={bankReference}
                      onChange={(e) => setBankReference(e.target.value)}
                      placeholder="PO-2026-VANTAGE-789"
                      className="w-full bg-slate-950 text-white font-mono rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-400"
                    />
                  </div>
                </div>
              )}

              {selectedMethod === 'google_pay' && (
                <div className="p-4 bg-slate-950/80 rounded-2xl space-y-3">
                  <div className="flex items-center gap-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 512 204"
                      className="h-6 w-auto"
                      aria-label="Google Pay"
                    >
                      <title>google-pay</title>
                      <path
                        fill="#5f6368"
                        d="M362.927 55.057c14.075 0 24.952 3.839 33.27 11.517c8.317 7.677 12.155 17.914 12.155 30.71v61.42h-17.914V144.63h-.64c-7.677 11.517-18.554 17.275-31.35 17.275c-10.877 0-20.474-3.2-28.151-9.597c-7.038-6.398-11.517-15.355-11.517-24.952q0-15.356 11.517-24.953c7.677-6.398 18.554-8.957 31.35-8.957c11.516 0 20.474 1.92 27.511 6.398v-4.478c0-5.972-2.229-11.943-6.688-15.834l-.99-.801c-5.118-4.479-11.516-7.038-18.553-7.038q-16.315 0-24.953 13.436L321.34 74.89c10.236-13.436 23.672-19.834 41.587-19.834M272.715 11.55c11.48 0 22.39 3.995 31.113 11.445l1.517 1.35c8.957 7.678 13.435 19.195 13.435 31.351s-4.478 23.033-13.435 31.35s-19.834 12.796-32.63 12.796l-30.71-.64v59.502H222.81V11.55zm92.77 97.25q-11.516 0-19.193 5.758q-7.678 4.798-7.678 13.435c0 5.119 2.56 9.597 6.398 12.157c4.479 3.199 9.597 5.118 14.716 5.118c7.165 0 14.331-2.787 19.936-7.84l1.177-1.117c6.398-5.758 9.597-12.796 9.597-20.474c-5.758-4.478-14.076-7.038-24.952-7.038m-91.49-79.336h-31.99V80.65h31.99c7.037 0 14.075-2.559 18.554-7.677c10.236-9.597 10.236-25.592.64-35.19l-.64-.64c-5.119-5.118-11.517-8.317-18.555-7.677M512 58.256l-63.34 145.235h-19.194l23.672-50.544l-41.587-94.051h20.474l30.07 72.297h.64l29.431-72.297H512z"
                      />
                      <path
                        fill="#4285f4"
                        d="M165.868 86.407c0-5.758-.64-11.516-1.28-17.274H84.615v32.63h45.425c-1.919 10.236-7.677 19.833-16.634 25.592v21.113h27.511c15.995-14.715 24.952-36.469 24.952-62.06"
                      />
                      <path
                        fill="#34a853"
                        d="M84.614 168.942c23.032 0 42.226-7.678 56.302-20.474l-27.511-21.113c-7.678 5.118-17.275 8.317-28.791 8.317c-21.754 0-40.948-14.715-47.346-35.189H9.118v21.753c14.715 28.791 43.506 46.706 75.496 46.706"
                      />
                      <path
                        fill="#fbbc04"
                        d="M37.268 100.483c-3.838-10.237-3.838-21.753 0-32.63V46.1H9.118c-12.157 23.673-12.157 51.824 0 76.136z"
                      />
                      <path
                        fill="#ea4335"
                        d="M84.614 33.304c12.156 0 23.672 4.479 32.63 12.796l24.312-24.312C126.2 7.712 105.727-.605 85.253.034c-31.99 0-61.42 17.915-75.496 46.706l28.151 21.753c5.758-20.474 24.952-35.189 46.706-35.189"
                      />
                    </svg>
                    <span className="text-white font-semibold text-xs">
                      {tr('Instant Biometric Authorization', 'Autorisation biométrique instantanée', 'Autorização Biométrica Instantânea')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    {tr(
                      'One-touch encrypted biometric payment using your Google Enterprise account or corporate card on file.',
                      'Paiement biométrique chiffré en un geste avec votre compte Google Entreprise ou carte professionnelle enregistrée.',
                      'Pagamento biométrico encriptado num toque usando a sua conta Google Enterprise ou cartão corporativo registado.'
                    )}
                  </p>
                </div>
              )}

              {selectedMethod === 'stripe' && (
                <div className="p-4 bg-slate-950/80 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-teal-300 font-bold text-xs">
                      {tr(
                        'Stripe Global Checkout & Institutional B2B Invoicing',
                        'Stripe Checkout Mondial & Facturation B2B',
                        'Stripe Checkout Global e Faturação B2B'
                      )}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Stripe API v1 · Checkout · Invoices
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {tr(
                      'Generate a hosted Stripe Checkout session for instant card, Apple Pay, or Google Pay settlement, or issue a finalized Stripe B2B invoice.',
                      'Générez une session Stripe Checkout sécurisée pour paiement par carte, Apple Pay ou Google Pay, ou émettez une facture B2B Stripe.',
                      'Gere uma sessão Stripe Checkout segura para pagamento imediato ou emita uma fatura B2B Stripe.'
                    )}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={stripePoNumber}
                      onChange={(e) => setStripePoNumber(e.target.value)}
                      placeholder={tr('Purchase Order / Reference (Optional)', 'N° Bon de Commande (Optionnel)', 'Ordem de Compra (Opcional)')}
                      className="bg-slate-900 text-white font-mono rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                    />
                    <input
                      type="text"
                      value={stripeMemo}
                      onChange={(e) => setStripeMemo(e.target.value)}
                      placeholder={tr('Invoice Memo (Optional)', 'Libellé Facture (Optionnel)', 'Nota da Fatura (Opcional)')}
                      className="bg-slate-900 text-white rounded-xl px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={stripeCheckLoading}
                      onClick={() => handleRunStripeAction('balance')}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300 disabled:opacity-50"
                    >
                      {tr('Verify Stripe Gateway', 'Vérifier Stripe', 'Verificar Stripe')}
                    </button>
                    <button
                      type="button"
                      disabled={stripeCheckLoading}
                      onClick={() => handleRunStripeAction('invoice')}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {tr('Create Stripe B2B Invoice', 'Créer Facture Stripe', 'Criar Fatura Stripe')}
                    </button>
                  </div>
                  {stripeCheckFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs space-y-1 ${
                        stripeCheckFeedback.ok
                          ? 'bg-emerald-950/40 text-emerald-200'
                          : 'bg-amber-950/40 text-amber-200'
                      }`}
                    >
                      <div>{stripeCheckFeedback.message}</div>
                      {stripeCheckFeedback.detail && (
                        <div className="font-mono text-[10px] text-slate-300 break-all max-h-32 overflow-y-auto">
                          {stripeCheckFeedback.detail}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {paymentError && (
                <div className="p-3 rounded-xl bg-rose-950/60 text-rose-200 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span>{paymentError}</span>
                  {authRequiredError && (
                    <button
                      type="button"
                      onClick={() => onNavigate('auth')}
                      className="px-3 py-1 rounded-lg bg-teal-400 text-slate-950 font-bold text-[11px] hover:bg-teal-300 transition-colors"
                    >
                      {tr('Sign In →', 'Se connecter →', 'Iniciar Sessão →')}
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-4 px-6 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-all shadow-lg active:scale-[0.99] text-center disabled:opacity-50"
              >
                {isProcessing
                  ? tr('Authorizing Payment Channel...', 'Autorisation du canal de paiement...', 'A autorizar canal de pagamento...')
                  : tr(
                      `Authorize & Deploy License (${formattedPrice})`,
                      `Autoriser & Déployer la licence (${formattedPrice})`,
                      `Autorizar e Implementar Licença (${formattedPrice})`
                    )}
              </button>
            </form>
          </div>

          {/* Order Summary Side Panel */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-slate-900 rounded-3xl p-8 space-y-5">
              <div className="flex items-center justify-between pb-2">
                <span className="text-xs font-mono text-teal-400 font-bold uppercase">
                  {tr('License Summary', 'Récapitulatif licence', 'Resumo da Licença')}
                </span>
                {/* Currency Switcher */}
                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg">
                  {(['USD', 'ZAR', 'KES', 'NGN'] as CurrencyType[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCurrency(c)}
                      className={`px-2 py-0.5 text-[10px] font-mono rounded font-bold transition-colors ${
                        currency === c ? 'bg-teal-400 text-slate-950' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      {tr('Campus & HR License', 'Licence Campus & RH', 'Licença Campus e RH')}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {tr('Annual recurring enterprise subscription', 'Abonnement entreprise annuel récurrent', 'Subscrição empresarial anual recorrente')}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-white font-mono">{formattedPrice}</span>
                    <span className="block text-[10px] text-slate-500">{tr('per annum', 'par an', 'por ano')}</span>
                  </div>
                </div>

                {/* Candidate Scale Option */}
                <div className="pt-2">
                  <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                    {tr('Candidate Pool Scale', 'Taille du vivier de candidats', 'Escala do Grupo de Candidatos')}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['1000', '2500', '5000'] as const).map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => setCandidateScale(scale)}
                        className={`p-2 rounded-xl text-center text-xs font-mono transition-all ${
                          candidateScale === scale
                            ? 'bg-teal-400 text-slate-950 font-bold shadow-sm'
                            : 'bg-slate-950 text-slate-300 hover:text-white'
                        }`}
                      >
                        {scale} {tr('Seats', 'Places', 'Vagas')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-3 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="text-teal-400">✓</span>
                  <span>{tr('Cohort Skills-Gap Analytics & Heatmaps', 'Analytique des écarts de compétences & cartes thermiques', 'Análise de Défices de Competências e Mapas de Calor')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-teal-400">✓</span>
                  <span>{tr('Automated Cut-Off Stens & Recruitment Dispatch', 'Seuils Sten automatisés & envoi de recrutement', 'Cortes Sten Automatizados e Envio de Recrutamento')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-teal-400">✓</span>
                  <span>{tr('Sub-Saharan Norm Group Comparisons', 'Comparaisons aux groupes normatifs subsahariens', 'Comparações com Grupos Normativos Subsaarianos')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-teal-400">✓</span>
                  <span>{tr('Canvas / Moodle / Blackboard LMS Connectors', 'Connecteurs LMS Canvas / Moodle / Blackboard', 'Conectores LMS Canvas / Moodle / Blackboard')}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-900/60 rounded-3xl p-6 text-xs text-slate-400 space-y-2">
              <strong className="text-white block">
                {tr('Payment Security & Statutory Protection', 'Sécurité des paiements & protection réglementaire', 'Segurança de Pagamentos e Proteção Legal')}
              </strong>
              <p className="leading-relaxed">
                {tr(
                  'All transactions are encrypted with 256-bit TLS and processed via PCI-DSS Level 1 compliant settlement gateways with automatic VAT / tax invoicing.',
                  'Toutes les transactions sont chiffrées en TLS 256 bits et traitées par des passerelles conformes PCI-DSS Niveau 1 avec facturation TVA / fiscale automatique.',
                  'Todas as transações são encriptadas com TLS de 256 bits e processadas por gateways conformes PCI-DSS Nível 1 com faturação fiscal automática.'
                )}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
