/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage B2G National Deployment Agreements Commercial Page
 * Full dedicated commercial webpage for ministries of labour, education, and public sector agencies.
 */

import React, { useState } from 'react';
import { useI18n } from '../../../services/i18nContext';

interface B2GNationalDeploymentPageProps {
  onNavigate: (view: string) => void;
  onOpenGovernmentConsole: () => void;
}

export const B2GNationalDeploymentPage: React.FC<B2GNationalDeploymentPageProps> = ({
  onNavigate,
  onOpenGovernmentConsole,
}) => {
  const { tr } = useI18n();
  const [govMinistry, setGovMinistry] = useState('');
  const [govCountry, setGovCountry] = useState('Kenya');
  const [govContactName, setGovContactName] = useState('');
  const [govEmail, setGovEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleGovSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-12 space-y-12">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <button onClick={() => onNavigate('landing')} className="hover:text-white transition-colors">
          {tr('Home', 'Accueil', 'Início')}
        </button>
        <span aria-hidden="true">/</span>
        <button onClick={() => onNavigate('pricing')} className="hover:text-white transition-colors">
          {tr('Commercial Models', 'Modèles Commerciaux', 'Modelos Comerciais')}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-teal-400 font-medium">
          {tr('B2G National Deployment Agreements', 'Accords Nationaux de Déploiement B2G', 'Acordos Nacionais de Implantação B2G')}
        </span>
      </div>

      {/* Header Banner */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-mono text-teal-400 uppercase tracking-widest">
          <span>{tr('Public Sector Infrastructure', 'Infrastructure Secteur Public', 'Infraestrutura do Setor Público')}</span>
          <span aria-hidden="true">·</span>
          <span>{tr('Sovereign Labor Market Intelligence', 'Intelligence Souveraine du Marché du Travail', 'Inteligência Soberana do Mercado de Trabalho')}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          {tr(
            'National Workforce Deployment & Public Sector Frameworks',
            'Déploiement National de la Main-d’Œuvre & Cadres Publics',
            'Implantação Nacional da Força de Trabalho e Quadros Públicos'
          )}
        </h1>
        <p className="text-base sm:text-lg text-slate-300 max-w-4xl leading-relaxed">
          {tr(
            'National governments face unprecedented youth demographic expansion and rapid structural shifts in technology, green energy, and industrialization. Vantage provides sovereign, enterprise-grade digital infrastructure for Ministries of Labour, Ministries of Education, and TVET Authorities to assess millions of citizens and direct public resources where economies need them most.',
            'Les gouvernements nationaux font face à une croissance démographique juvénile sans précédent et à des mutations rapides dans la technologie, les énergies vertes et l’industrialisation. Vantage fournit une infrastructure numérique souveraine permettant aux ministères du Travail, de l’Éducation et de l’EFTP d’évaluer des millions de citoyens et d’orienter les ressources publiques.',
            'Os governos nacionais enfrentam uma expansão demográfica juvenil sem precedentes e rápidas transformações na tecnologia, energia verde e industrialização. O Vantage fornece infraestrutura digital soberana de nível empresarial para Ministérios do Trabalho, Educação e Autoridades de EFTP avaliarem milhões de cidadãos e direcionarem recursos públicos.'
          )}
        </p>
      </div>

      {/* Three Pillars of Public Sector Intelligence */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-teal-400 font-bold block">{tr('PILLAR 01', 'PILIER 01', 'PILAR 01')}</span>
          <h2 className="text-lg font-bold text-white">
            {tr('Youth Demographic Profiling at Scale', 'Profilage Démographique des Jeunes à Grande Échelle', 'Perfilagem Demográfica da Juventude em Escala')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'Scalable assessment capacity capable of handling tens of thousands of concurrent youth evaluations across secondary schools, vocational colleges, and national employment service centers.',
              'Capacité d’évaluation évolutive permettant de gérer des dizaines de milliers d’évaluations simultanées dans les lycées, instituts professionnels et agences nationales pour l’emploi.',
              'Capacidade de avaliação escalável capaz de processar dezenas de milhares de avaliações simultâneas em escolas secundárias, institutos profissionais e centros nacionais de emprego.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-cyan-400 font-bold block">{tr('PILLAR 02', 'PILIER 02', 'PILAR 02')}</span>
          <h2 className="text-lg font-bold text-white">
            {tr('Labor Demand vs. Aspiration Modeling', 'Modélisation Demande de Travail vs Aspirations', 'Modelação Procura Laboral vs. Aspirações')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'Real-time econometric matching comparing youth vocational aspirations against actual economic labor openings to prevent systemic graduate unemployment and severe STEM/vocational shortfalls.',
              'Appariement économétrique en temps réel comparant les aspirations des jeunes aux besoins réels de l’économie afin de prévenir le chômage des diplômés et les pénuries STEM/EFTP.',
              'Correspondência econométrica em tempo real comparando as aspirações vocacionais juvenis com as vagas reais da economia para prevenir o desemprego de graduados e défices em STEM/EFTP.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-emerald-400 font-bold block">{tr('PILLAR 03', 'PILIER 03', 'PILAR 03')}</span>
          <h2 className="text-lg font-bold text-white">
            {tr('Evidence-Based TVET Retooling', 'Réorientation EFTP Fondée sur les Preuves', 'Reconversão do EFTP Baseada em Evidências')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'Transform macro labor survey data into actionable curriculum modernization mandates for national vocational training authorities and university accreditation boards.',
              'Transformez les données macroéconomiques de l’emploi en plans concrets de modernisation des programmes pour les autorités EFTP et conseils d’accréditation.',
              'Transforme macrodados laborais em mandatos concretos de modernização curricular para autoridades nacionais de formação profissional e conselhos de acreditação.'
            )}
          </p>
        </div>
      </div>

      {/* Deployment & Sovereign Cloud Options */}
      <div className="bg-slate-900 rounded-2xl p-8 sm:p-10 space-y-8">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            {tr(
              'Public Sector Architecture & Sovereign Hosting Models',
              'Architecture Secteur Public & Modèles d’Hébergement Souverain',
              'Arquitetura do Setor Público e Modelos de Alojamento Soberano'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {tr(
              'Built to satisfy the highest state security standards, data localization mandates, and procurement regulations.',
              'Conçu pour satisfaire les normes de sécurité nationale les plus strictes, les exigences de localisation des données et les codes des marchés publics.',
              'Construído para cumprir os mais elevados padrões de segurança estatal, requisitos de localização de dados e regulamentos de contratação pública.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs sm:text-sm text-slate-300">
          <div className="space-y-4">
            <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
              <strong className="text-white text-sm block">
                {tr('In-Country Sovereign Cloud Hosting', 'Hébergement Cloud Souverain National', 'Alojamento em Nuvem Soberana Nacional')}
              </strong>
              <p className="text-slate-400 leading-relaxed">
                {tr(
                  'Deployed within accredited national cloud datacenters and sovereign government cloud regions ensuring citizen data never leaves territorial borders.',
                  'Déployé au sein de centres de données nationaux accrédités garantissant que les données citoyennes ne quittent jamais le territoire national.',
                  'Implantado em datacenters nacionais acreditados e regiões de nuvem soberana governamental, garantindo que os dados nunca saiam das fronteiras territoriais.'
                )}
              </p>
            </div>

            <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
              <strong className="text-white text-sm block">
                {tr('On-Premise Air-Gapped Options', 'Options Sur Site Isolées (Air-Gapped)', 'Opções Locais Isoladas (Air-Gapped)')}
              </strong>
              <p className="text-slate-400 leading-relaxed">
                {tr(
                  'For national security agencies and ministries requiring complete offline isolation, Vantage provides containerized on-premise deployments with localized scoring engines.',
                  'Pour les ministères et agences exigeant une isolation hors ligne totale, Vantage propose des déploiements conteneurisés sur site avec moteurs de notation locaux.',
                  'Para agências nacionais e ministérios que exigem isolamento offline total, o Vantage disponibiliza implantações locais em contentores com motores de pontuação locais.'
                )}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
              <strong className="text-white text-sm block">
                {tr('Multilateral Development Financing Alignment', 'Alignement Financements Multilatéraux de Développement', 'Alinhamento com Financiamento Multilateral de Desenvolvimento')}
              </strong>
              <p className="text-slate-400 leading-relaxed">
                {tr(
                  'Structured for technical co-financing and grants from the World Bank (e.g. Kenya Youth Employment and Opportunities Project - KYEOP, Nigeria IDEAS Project), African Development Bank (AfDB), and European Union development funds.',
                  'Structuré pour le cofinancement technique et les subventions de la Banque mondiale (KYEOP, Nigeria IDEAS), de la Banque africaine de développement (BAD) et de l’Union européenne.',
                  'Estruturado para cofinanciamento técnico e subvenções do Banco Mundial (KYEOP, Nigéria IDEAS), Banco Africano de Desenvolvimento (BAD) e fundos da União Europeia.'
                )}
              </p>
            </div>

            <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
              <strong className="text-white text-sm block">
                {tr('National Capacity Building & Knowledge Transfer', 'Renforcement des Capacités & Transfert de Compétences', 'Capacitação Nacional e Transferência de Conhecimento')}
              </strong>
              <p className="text-slate-400 leading-relaxed">
                {tr(
                  'Comprehensive training and certification programs for ministry statisticians, occupational psychologists, and employment officers to operate and maintain the platform independently.',
                  'Programmes complets de formation et certification pour les statisticiens ministériels, psychologues du travail et conseillers afin d’exploiter la plateforme en autonomie.',
                  'Programas completos de formação e certificação para estatísticos ministeriais, psicólogos ocupacionais e técnicos de emprego operarem a plataforma com autonomia.'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Live Demonstration Button */}
      <div className="bg-slate-900 p-8 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <span className="text-xs font-mono text-teal-400 uppercase font-bold block mb-1">
            {tr('Interactive Simulation', 'Simulation Interactive', 'Simulação Interativa')}
          </span>
          <h3 className="text-lg font-bold text-white">
            {tr('Inspect the National Workforce Intelligence Console', 'Explorer la Console Nationale d’Intelligence Main-d’Œuvre', 'Inspecionar a Consola Nacional de Inteligência Laboral')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed mt-1">
            {tr(
              'Review simulated demographic telemetry, regional distribution heatmaps, and priority shortage occupations for Kenya, South Africa, and Nigeria.',
              'Consultez la télémétrie démographique, les cartes de répartition régionale et les métiers en tension pour le Kenya, l’Afrique du Sud et le Nigeria.',
              'Analise telemetria demográfica, mapas de distribuição regional e profissões prioritárias em défice no Quénia, África do Sul e Nigéria.'
            )}
          </p>
        </div>

        <button
          onClick={onOpenGovernmentConsole}
          className="px-6 py-3 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-sm"
        >
          {tr('Open National Console (B2G) →', 'Ouvrir la console nationale (B2G) →', 'Abrir Consola Nacional (B2G) →')}
        </button>
      </div>

      {/* Government Consultation Inquiry Form */}
      <div className="bg-slate-900 rounded-2xl p-8 sm:p-10 space-y-6">
        <div className="max-w-2xl">
          <span className="text-xs font-mono text-teal-400 uppercase tracking-wider block mb-1">
            {tr('Government Affairs & Partnerships', 'Affaires Gouvernementales & Partenariats', 'Assuntos Governamentais e Parcerias')}
          </span>
          <h2 className="text-2xl font-bold text-white">
            {tr('Request Public Sector Briefing & Feasibility Study', 'Demander un briefing ministériel & une étude de faisabilité', 'Solicitar Briefing Ministerial e Estudo de Viabilidade')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {tr(
              'Our Senior Public Sector Advisory Group will arrange a ministerial briefing and technical feasibility presentation.',
              'Notre groupe consultatif secteur public organisera un briefing ministériel et une présentation technique de faisabilité.',
              'O nosso Grupo Consultivo do Setor Público organizará um briefing ministerial e apresentação técnica de viabilidade.'
            )}
          </p>
        </div>

        {submitted ? (
          <div className="p-6 bg-teal-950/40 rounded-xl text-teal-200 text-xs sm:text-sm space-y-2">
            <strong className="text-white font-bold block text-base">
              {tr('Inquiry Logged with Government Advisory Desk', 'Demande enregistrée auprès du Bureau Gouvernemental', 'Pedido Registado junto do Gabinete Governamental')}
            </strong>
            <p>
              {tr(
                'Our Director of Government Affairs will contact your office directly via official diplomatic/institutional channels.',
                'Notre directeur des affaires gouvernementales contactera votre cabinet directement via les canaux institutionnels officiels.',
                'O nosso Diretor de Assuntos Governamentais entrará em contacto com o seu gabinete através dos canais institucionais oficiais.'
              )}
            </p>
          </div>
        ) : (
          <form onSubmit={handleGovSubmit} className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Official Name & Title', 'Nom officiel & fonction', 'Nome Oficial e Cargo')}
                </label>
                <input
                  type="text"
                  required
                  value={govContactName}
                  onChange={(e) => setGovContactName(e.target.value)}
                  placeholder={tr('e.g. Director of TVET / Permanent Secretary', 'ex. Directeur EFTP / Secrétaire général', 'ex.: Diretor de EFTP / Secretário Permanente')}
                  className="w-full bg-slate-950 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Ministry / Authority / Agency', 'Ministère / Autorité / Agence', 'Ministério / Autoridade / Agência')}
                </label>
                <input
                  type="text"
                  required
                  value={govMinistry}
                  onChange={(e) => setGovMinistry(e.target.value)}
                  placeholder={tr('e.g. Ministry of Labour & Social Protection', 'ex. Ministère du Travail', 'ex.: Ministério do Trabalho e Proteção Social')}
                  className="w-full bg-slate-950 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Official Government Email', 'E-mail gouvernemental officiel', 'E-mail Governamental Oficial')}
                </label>
                <input
                  type="email"
                  required
                  value={govEmail}
                  onChange={(e) => setGovEmail(e.target.value)}
                  placeholder="contact@labour.go.ke"
                  className="w-full bg-slate-950 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Country Jurisdiction', 'Juridiction nationale', 'Jurisdição do País')}
                </label>
                <select
                  value={govCountry}
                  onChange={(e) => setGovCountry(e.target.value)}
                  className="w-full bg-slate-950 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="Kenya">{tr('Kenya', 'Kenya', 'Quénia')}</option>
                  <option value="South Africa">{tr('South Africa', 'Afrique du Sud', 'África do Sul')}</option>
                  <option value="Nigeria">{tr('Nigeria', 'Nigeria', 'Nigéria')}</option>
                  <option value="Ghana">Ghana</option>
                  <option value="Rwanda">Rwanda</option>
                  <option value="Uganda">{tr('Uganda', 'Ouganda', 'Uganda')}</option>
                  <option value="Tanzania">{tr('Tanzania', 'Tanzanie', 'Tanzânia')}</option>
                  <option value="Egypt">{tr('Egypt', 'Égypte', 'Egito')}</option>
                  <option value="Pan-African / Regional Bloc">{tr('Pan-African / Regional Bloc (AU / EAC / ECOWAS)', 'Panafricain / Bloc régional (UA / EAC / CEDEAO)', 'Pan-Africano / Bloco Regional (UA / EAC / CEDEAO)')}</option>
                  <option value="Multilateral Development Bank">{tr('Multilateral Development Agency (World Bank / AfDB)', 'Agence multilatérale de développement (Banque mondiale / BAD)', 'Agência Multilateral de Desenvolvimento (Banco Mundial / BAD)')}</option>
                </select>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="px-6 py-3 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm"
              >
                {tr('Schedule Ministerial Feasibility Briefing', 'Planifier le briefing ministériel de faisabilité', 'Agendar Briefing Ministerial de Viabilidade')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
