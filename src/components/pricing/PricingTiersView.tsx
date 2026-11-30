/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Commercial Pricing & Licensing Engine
 * Multi-currency support across B2C, B2B Institutions, and B2G Government contracts.
 */

import React, { useState, useEffect } from 'react';
import { PreferredCurrency } from '../../types';
import { useI18n } from '../../services/i18nContext';

interface PricingTiersViewProps {
  onSelectPlan: (planName: string) => void;
  onNavigate?: (view: string) => void;
  preferredCurrency?: PreferredCurrency;
}

type CurrencyCode = 'USD' | 'ZAR' | 'KES' | 'NGN' | 'EUR' | 'GBP';

export const PricingTiersView: React.FC<PricingTiersViewProps> = ({
  onSelectPlan,
  onNavigate,
  preferredCurrency = 'USD',
}) => {
  const { tr } = useI18n();
  const [currency, setCurrency] = useState<CurrencyCode>(preferredCurrency);

  useEffect(() => {
    setCurrency(preferredCurrency);
  }, [preferredCurrency]);

  // Rates relative to USD base
  const priceMultipliers: Record<CurrencyCode, { symbol: string; rate: number }> = {
    USD: { symbol: '$', rate: 1 },
    ZAR: { symbol: 'R', rate: 18.5 },
    KES: { symbol: 'KSh ', rate: 130 },
    NGN: { symbol: '₦', rate: 1550 },
    EUR: { symbol: '€', rate: 0.92 },
    GBP: { symbol: '£', rate: 0.78 },
  };

  const formatPrice = (usdBase: number) => {
    if (usdBase === 0) return tr('Free', 'Gratuit', 'Gratuito');
    const { symbol, rate } = priceMultipliers[currency];
    const val = Math.round(usdBase * rate);
    return `${symbol}${val.toLocaleString()}`;
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-12 space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto">
        <span className="text-xs font-mono text-teal-400 uppercase tracking-widest block mb-2">
          {tr(
            'Enterprise Licensing & Commercial Models',
            'Licences Entreprise & Modèles Commerciaux',
            'Licenciamento Empresarial e Modelos Comerciais'
          )}
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          {tr(
            'Flexible Deployment for Learners, Universities & Governments',
            'Déploiement Flexible pour Apprenants, Universités & Gouvernements',
            'Implantação Flexível para Estudantes, Universidades e Governos'
          )}
        </h1>
        <p className="text-sm text-slate-400 mt-3 leading-relaxed">
          {tr(
            'Transparent multi-currency pricing designed for African institutions and international workforce development agencies.',
            'Tarification multidevise transparente conçue pour les institutions africaines et les agences internationales de développement des compétences.',
            'Preços transparentes multimoeda concebidos para instituições africanas e agências internacionais de desenvolvimento da força de trabalho.'
          )}
        </p>

        {/* Currency Switcher */}
        <div className="flex items-center justify-center gap-2 mt-6 p-1.5 bg-slate-900 rounded-xl inline-flex">
          {(['USD', 'ZAR', 'KES', 'NGN', 'EUR', 'GBP'] as CurrencyCode[]).map((c) => (
            <button
              key={c}
              onClick={() => setCurrency(c)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors font-mono ${
                currency === c
                  ? 'bg-teal-400 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* TIER 1: B2C INDIVIDUAL */}
        <div className="bg-slate-900 rounded-2xl p-8 flex flex-col justify-between hover:bg-slate-850 transition-colors">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                {tr('B2C Individual', 'B2C Individuel', 'B2C Individual')}
              </span>
              <span className="text-xs text-slate-500 font-mono">
                {tr('Personal License', 'Licence Personnelle', 'Licença Pessoal')}
              </span>
            </div>

            <h2 className="text-xl font-bold text-white mb-2">
              {tr('Professional Career Pass', 'Passe Carrière Professionnel', 'Passe de Carreira Profissional')}
            </h2>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              {tr(
                'For university students, graduates, and professionals seeking scientific career validation and roadmaps.',
                'Pour les étudiants universitaires, diplômés et professionnels recherchant une validation scientifique de carrière et des feuilles de route.',
                'Para estudantes universitários, graduados e profissionais que buscam validação científica de carreira e roteiros.'
              )}
            </p>

            <div className="mb-6 pb-6">
              <div className="text-3xl font-extrabold text-teal-400 font-mono tracking-tight mb-1">
                {tr('FREE', 'GRATUIT', 'GRATUITO')}
              </div>
              <span className="text-xs text-slate-400">
                {tr(
                  '100% Free Lifetime Access · No payment or credit card required',
                  'Accès à vie 100 % gratuit · Aucun paiement ni carte bancaire requis',
                  'Acesso Vitalício 100% Gratuito · Sem pagamento ou cartão de crédito'
                )}
              </span>
            </div>

            <ul className="space-y-3 text-xs text-slate-300 mb-8">
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Full Five-Factor (Big Five) Personality Battery', 'Batterie complète de personnalité à cinq facteurs (Big Five)', 'Bateria completa de personalidade dos Cinco Fatores (Big Five)')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Holland RIASEC Vocational Profile & 3-letter code', 'Profil professionnel RIASEC de Holland & code à 3 lettres', 'Perfil Vocacional Holland RIASEC e código de 3 letras')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Timed GCAT Cognitive Aptitude Battery', 'Batterie d’aptitudes cognitives GCAT chronométrée', 'Bateria cronometrada de aptidão cognitiva GCAT')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Top 10 High-Congruence African & Global Careers', 'Top 10 des carrières africaines et mondiales à haute congruence', 'Top 10 carreiras africanas e globais de alta congruência')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Downloadable Executive Assessment PDF Report', 'Rapport d’évaluation exécutif téléchargeable en PDF', 'Relatório Executivo de Avaliação em PDF para download')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Interactive Personal Career Development Roadmap', 'Feuille de route interactive de développement de carrière', 'Roteiro interativo de desenvolvimento pessoal de carreira')}</span>
              </li>
            </ul>
          </div>

          <button
            onClick={() => onSelectPlan('B2C Individual Career Pass')}
            className="w-full py-3 px-4 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors text-center shadow-md"
          >
            {tr('Start Personal Assessment', 'Démarrer l’évaluation personnelle', 'Iniciar Avaliação Pessoal')}
          </button>
        </div>

        {/* TIER 2: B2B INSTITUTIONAL */}
        <div className="bg-slate-900 rounded-2xl p-8 flex flex-col justify-between shadow-2xl relative">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-teal-400 text-slate-950 text-[11px] font-bold uppercase tracking-wider rounded-full">
            {tr('Most Popular for Universities', 'Le plus populaire pour les universités', 'Mais popular para universidades')}
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                {tr('B2B Enterprise', 'B2B Entreprise', 'B2B Empresarial')}
              </span>
              <span className="text-xs text-slate-500 font-mono">
                {tr('Academic & Corporate', 'Académique & Entreprise', 'Académico e Corporativo')}
              </span>
            </div>

            <h2 className="text-xl font-bold text-white mb-2">
              {tr('Institutional Talent Console', 'Console Institutionnelle des Talents', 'Consola Institucional de Talentos')}
            </h2>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              {tr(
                'For universities, colleges, corporate HR departments, and recruitment agencies managing large cohorts.',
                'Pour les universités, écoles supérieures, directions RH et cabinets de recrutement gérant de vastes cohortes.',
                'Para universidades, faculdades, departamentos de RH corporativos e agências de recrutamento que gerem grandes coortes.'
              )}
            </p>

            <div className="mb-6 pb-6">
              <div className="text-3xl font-extrabold text-white font-mono tabular-nums">
                {formatPrice(3500)}
              </div>
              <span className="text-xs text-slate-500">
                {tr('Per annum · Includes up to 1,000 candidates', 'Par an · Inclut jusqu’à 1 000 candidats', 'Por ano · Inclui até 1.000 candidatos')}
              </span>
            </div>

            <ul className="space-y-3 text-xs text-slate-300 mb-8">
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Everything in Individual Career Pass', 'Tout ce qui est inclus dans le Passe Carrière Individuel', 'Tudo incluído no Passe de Carreira Individual')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Institutional Analytics & Cohort Benchmarking', 'Analytique institutionnelle & étalonnage des cohortes', 'Análise institucional e benchmarking de coortes')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Faculty & Department Skills-Gap Deficit Heatmaps', 'Cartes thermiques des déficits de compétences par faculté et département', 'Mapas de calor de défice de competências por faculdade e departamento')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Bulk Assessment Dispatch & Custom Cut-off Rules', 'Envoi d’évaluations en masse & seuils de sélection personnalisés', 'Envio em massa de avaliações e regras de corte personalizadas')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Minimum group-size privacy threshold (POPIA/NDPA)', 'Seuil minimal d’anonymisation de groupe (POPIA/NDPA)', 'Limiar mínimo de privacidade por dimensão de grupo (POPIA/NDPA)')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('REST API & LMS (Moodle/Canvas) Integration Access', 'Accès API REST & intégration LMS (Moodle/Canvas)', 'Acesso à API REST e integração com LMS (Moodle/Canvas)')}</span>
              </li>
            </ul>
          </div>

          <button
            onClick={() => {
              if (onNavigate) {
                onNavigate('institutional_payment');
              } else {
                onSelectPlan('B2B Institutional Talent Console');
              }
            }}
            className="w-full py-3 px-4 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors text-center shadow-md"
          >
            {tr('Deploy Institutional License', 'Déployer la licence institutionnelle', 'Implementar Licença Institucional')}
          </button>
        </div>

        {/* TIER 3: B2G PUBLIC SECTOR */}
        <div className="bg-slate-900 rounded-2xl p-8 flex flex-col justify-between hover:bg-slate-850 transition-colors">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                {tr('B2G Public Sector', 'B2G Secteur Public', 'B2G Setor Público')}
              </span>
              <span className="text-xs text-slate-500 font-mono">
                {tr('Government & NGOs', 'Gouvernement & ONG', 'Governo e ONGs')}
              </span>
            </div>

            <h2 className="text-xl font-bold text-white mb-2">
              {tr('National Workforce Intelligence', 'Intelligence Nationale de la Main-d’Œuvre', 'Inteligência Nacional da Força de Trabalho')}
            </h2>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              {tr(
                'For Ministries of Labour, Ministries of Education, national youth funds, and international development agencies.',
                'Pour les ministères du Travail, de l’Éducation, les fonds nationaux pour la jeunesse et les agences internationales de développement.',
                'Para Ministérios do Trabalho, Ministérios da Educação, fundos nacionais da juventude e agências internacionais de desenvolvimento.'
              )}
            </p>

            <div className="mb-6 pb-6">
              <div className="text-2xl font-bold text-white font-mono">
                {tr('Custom Government Contract', 'Contrat Gouvernemental Sur Mesure', 'Contrato Governamental Personalizado')}
              </div>
              <span className="text-xs text-slate-500">
                {tr('National or provincial deployment scale', 'Échelle de déploiement nationale ou provinciale', 'Escala de implantação nacional ou provincial')}
              </span>
            </div>

            <ul className="space-y-3 text-xs text-slate-300 mb-8">
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('National Skills Intelligence & Geographic Mapping', 'Intelligence nationale des compétences & cartographie géographique', 'Inteligência nacional de competências e mapeamento geográfico')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Youth Career Aspiration vs Labor Demand Modeling', 'Modélisation aspirations des jeunes vs demande du marché du travail', 'Modelação das aspirações juvenis vs procura do mercado laboral')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Provincial & District TVET Retooling Advisories', 'Avis de réorientation EFTP aux niveaux provincial et de district', 'Pareceres provinciais e distritais de reconversão do EFTP')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('On-premise or Sovereign Cloud Multi-Tenant Hosting', 'Hébergement sur site ou cloud souverain multi-locataires', 'Alojamento local ou em nuvem soberana multi-inquilino')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400 font-bold">✓</span>
                <span>{tr('Dedicated Psychometrician & Data Science Support', 'Soutien dédié de psychométriciens & data scientists', 'Suporte dedicado de psicometristas e ciência de dados')}</span>
              </li>
            </ul>
          </div>

          <button
            onClick={() => {
              if (onNavigate) {
                onNavigate('government_consultation');
              } else {
                onSelectPlan('B2G National Workforce Intelligence');
              }
            }}
            className="w-full py-3 px-4 text-xs font-bold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-lg transition-colors text-center"
          >
            {tr('Request Government Consultation', 'Demander une consultation gouvernementale', 'Solicitar Consulta Governamental')}
          </button>
        </div>
      </div>

      {/* Payment Provider & Data Sovereignty Row */}
      <div className="pt-8 text-center text-xs text-slate-500 space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-6 text-slate-400 font-medium">
          <span>{tr('Supported Integrations:', 'Intégrations prises en charge :', 'Integrações Suportadas:')}</span>
          <span>M-Pesa</span>
          <span aria-hidden="true">·</span>
          <span>Paystack</span>
          <span aria-hidden="true">·</span>
          <span>Flutterwave</span>
          <span aria-hidden="true">·</span>
          <span>Ozow / EFT</span>
          <span aria-hidden="true">·</span>
          <span>Stripe</span>
        </div>
        <p>
          {tr(
            'All commercial transactions comply with local banking regulations and PCI-DSS Level 1 standards.',
            'Toutes les transactions commerciales respectent les réglementations bancaires locales et les normes PCI-DSS Niveau 1.',
            'Todas as transações comerciais cumprem os regulamentos bancários locais e as normas PCI-DSS Nível 1.'
          )}
        </p>
      </div>
    </div>
  );
};
