/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Platform Directory & Quick Search Webpage
 * Full-page navigation hub across live occupations, modules, policies, and workflows.
 */

import React, { useState, useEffect, useRef } from 'react';
import { UserRole, CareerMatch } from '../../types';
import { useI18n } from '../../services/i18nContext';

interface CommandPalettePageProps {
  onBack: () => void;
  onNavigate: (view: string) => void;
  onSelectRole: (role: UserRole, view: string) => void;
  onSelectCareerForRoadmap?: (career: CareerMatch) => void;
  occupations?: CareerMatch[];
}

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  keywords?: string;
  category: 'occupations' | 'modules' | 'governance' | 'commercial' | 'actions';
  badge: string;
  action: () => void;
}

export const CommandPalettePage: React.FC<CommandPalettePageProps> = ({
  onBack,
  onNavigate,
  onSelectRole,
  onSelectCareerForRoadmap,
  occupations = [],
}) => {
  const { tr } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const staticCommands: CommandItem[] = [
    {
      id: 'act_auth',
      title: tr('Sign In / Enterprise Registration', 'Connexion / Inscription entreprise', 'Iniciar Sessão / Registo Empresarial'),
      subtitle: tr(
        'Open dedicated authentication portal with Google, Microsoft 365 & credentials',
        'Ouvrir le portail d’authentification avec Google, Microsoft 365 & identifiants',
        'Abrir portal de autenticação dedicado com Google, Microsoft 365 e credenciais'
      ),
      keywords: 'auth sign in login connexion',
      category: 'actions',
      badge: tr('AUTH', 'CONNEXION', 'AUTH'),
      action: () => onNavigate('auth'),
    },
    {
      id: 'act_profile',
      title: tr('Edit Candidate Profile & Calibration', 'Modifier le profil & le calibrage', 'Editar Perfil e Calibração'),
      subtitle: tr(
        'Update name, jurisdiction, academic discipline, and priority target industries',
        'Mettre à jour nom, juridiction, discipline académique et secteurs prioritaires',
        'Atualizar nome, jurisdição, área académica e setores prioritários'
      ),
      keywords: 'profile profil perfil',
      category: 'actions',
      badge: tr('PROFILE', 'PROFIL', 'PERFIL'),
      action: () => onNavigate('edit_profile'),
    },
    {
      id: 'act_settings',
      title: tr('Data Sovereignty & Platform Settings', 'Souveraineté des données & paramètres', 'Soberania de Dados e Definições'),
      subtitle: tr(
        'Configure language, default currency, norm group, telemetry & export JSON dossier',
        'Configurer langue, devise, cohorte normative, télémétrie & export JSON',
        'Configurar idioma, moeda, grupo normativo, telemetria e exportar dossiê JSON'
      ),
      keywords: 'settings parametres definicoes language',
      category: 'actions',
      badge: tr('SETTINGS', 'PARAMÈTRES', 'DEFINIÇÕES'),
      action: () => onNavigate('settings'),
    },
    {
      id: 'act_security',
      title: tr('Security & Cryptographic Audit Console', 'Console d’audit sécurité & cryptographie', 'Consola de Auditoria de Segurança e Criptografia'),
      subtitle: tr(
        'Inspect SHA-256 digest, OWASP Top 10 mitigation & statutory compliance',
        'Inspecter l’empreinte SHA-256, l’atténuation OWASP Top 10 & la conformité légale',
        'Inspecionar resumo SHA-256, mitigação OWASP Top 10 e conformidade legal'
      ),
      keywords: 'security securite seguranca audit sha256',
      category: 'actions',
      badge: tr('SECURITY', 'SÉCURITÉ', 'SEGURANÇA'),
      action: () => onNavigate('security_audit'),
    },
    {
      id: 'act_report',
      title: tr('Official PDF Career Intelligence Report', 'Rapport PDF officiel d’intelligence carrière', 'Relatório PDF Oficial de Inteligência de Carreira'),
      subtitle: tr(
        'View and print your standardized psychometric Sten profile report',
        'Consulter et imprimer votre rapport psychométrique standardisé en Stens',
        'Visualizar e imprimir o seu relatório psicométrico padronizado em Sten'
      ),
      keywords: 'report rapport relatorio pdf',
      category: 'actions',
      badge: tr('REPORT', 'RAPPORT', 'RELATÓRIO'),
      action: () => onNavigate('report'),
    },
    {
      id: 'mod_landing',
      title: tr('Home & Executive Overview', 'Accueil & aperçu exécutif', 'Início e Visão Executiva'),
      subtitle: tr(
        'Vantage landing page with platform overview and scientific publications',
        'Page d’accueil Vantage avec vue d’ensemble et publications scientifiques',
        'Página inicial da Vantage com visão geral e publicações científicas'
      ),
      keywords: 'home accueil inicio landing',
      category: 'modules',
      badge: tr('HOME', 'ACCUEIL', 'INÍCIO'),
      action: () => onNavigate('landing'),
    },
    {
      id: 'mod_assessments',
      title: tr('Psychometric Battery Catalogue', 'Catalogue des batteries psychométriques', 'Catálogo de Baterias Psicométricas'),
      subtitle: tr(
        'Browse Big Five, Holland RIASEC, and GCAT cognitive assessment units',
        'Parcourir les modules Big Five, Holland RIASEC et aptitudes cognitives GCAT',
        'Explorar módulos Big Five, Holland RIASEC e aptidão cognitiva GCAT'
      ),
      keywords: 'assessments evaluations avaliacoes',
      category: 'modules',
      badge: tr('CORE', 'CENTRAL', 'CENTRAL'),
      action: () => onNavigate('assessments'),
    },
    {
      id: 'mod_session',
      title: tr('Launch 25-Minute Assessment Battery', 'Lancer la batterie d’évaluation (25 min)', 'Iniciar Bateria de Avaliação (25 min)'),
      subtitle: tr(
        'Start real-time adaptive psychometric test',
        'Démarrer le test psychométrique adaptatif en temps réel',
        'Iniciar teste psicométrico adaptativo em tempo real'
      ),
      keywords: 'test session start lancer iniciar',
      category: 'actions',
      badge: 'TEST',
      action: () => onNavigate('session'),
    },
    {
      id: 'mod_results',
      title: tr('Candidate Psychometric Results Dossier', 'Dossier de résultats psychométriques', 'Dossiê de Resultados Psicométricos'),
      subtitle: tr(
        'Inspect Five-Factor radar chart, RIASEC code, and Sten distribution',
        'Analyser le radar Big Five, le code RIASEC et la distribution en Stens',
        'Analisar o gráfico radar Big Five, código RIASEC e distribuição Sten'
      ),
      keywords: 'results resultats resultados dossier',
      category: 'modules',
      badge: tr('RESULTS', 'RÉSULTATS', 'RESULTADOS'),
      action: () => onNavigate('results'),
    },
    {
      id: 'mod_norm_groups',
      title: tr('Normative Reference Groups & Sten Gaussian Curve', 'Groupes normatifs & courbe de Gauss Sten', 'Grupos Normativos e Curva Gaussiana Sten'),
      subtitle: tr(
        'Compare Sten scores against Tertiary, TVET, STEM, or Executive cohorts',
        'Comparer vos scores Sten aux cohortes Supérieur, EFTP, STEM ou Dirigeants',
        'Comparar pontuações Sten com coortes Superior, EFTP, STEM ou Executivos'
      ),
      keywords: 'norms normes normas sten',
      category: 'modules',
      badge: tr('NORMS', 'NORMES', 'NORMAS'),
      action: () => onNavigate('norm_groups'),
    },
    {
      id: 'mod_careers',
      title: tr('Occupational Matching Engine', 'Moteur de correspondance professionnelle', 'Motor de Correspondência Ocupacional'),
      subtitle: tr(
        'Ranked career congruence, salary benchmarks, and skills retooling',
        'Congruence des carrières classée, références salariales et reconversion',
        'Congruência profissional ordenada, referências salariais e requalificação'
      ),
      keywords: 'careers metiers carreiras match',
      category: 'modules',
      badge: tr('MATCH', 'SCORE', 'AJUSTE'),
      action: () => onNavigate('careers'),
    },
    {
      id: 'mod_compare',
      title: tr('Side-by-Side Career Evaluation', 'Évaluation comparative des carrières', 'Avaliação Comparativa de Carreiras'),
      subtitle: tr(
        'Compare up to 3 occupations across RIASEC congruence, cognitive floor, and pay',
        'Comparer jusqu’à 3 métiers sur le RIASEC, le seuil cognitif et les salaires',
        'Comparar até 3 ocupações por congruência RIASEC, limiar cognitivo e salário'
      ),
      keywords: 'compare comparer comparar',
      category: 'modules',
      badge: tr('COMPARE', 'COMPARER', 'COMPARAR'),
      action: () => onNavigate('career_comparison'),
    },
    {
      id: 'mod_roadmap',
      title: tr('Actionable Career Milestone Roadmap', 'Feuille de route et jalons de carrière', 'Roteiro de Marcos de Carreira'),
      subtitle: tr(
        '0–3 month, 1-year, and 3-year milestones with accredited credentials',
        'Jalons à 0–3 mois, 1 an et 3 ans avec certifications accréditées',
        'Marcos de 0–3 meses, 1 ano e 3 anos com credenciais acreditadas'
      ),
      keywords: 'roadmap feuille de route roteiro',
      category: 'modules',
      badge: tr('PLAN', 'PLAN', 'PLANO'),
      action: () => onNavigate('roadmap'),
    },
    {
      id: 'mod_interview_prep',
      title: tr('AI Mock Interview Studio', 'Studio d’entretien simulé IA', 'Estúdio de Entrevista Simulada IA'),
      subtitle: tr(
        'Tailored STAR, technical & AI-workflow interview coaching calibrated to your scores',
        'Coaching d’entretien STAR, technique et IA calibré selon vos scores psychométriques',
        'Treino de entrevista STAR, técnico e de fluxo IA calibrado para as suas pontuações'
      ),
      keywords: 'interview mock star coaching preparation entretien entrevista',
      category: 'modules',
      badge: tr('PREP', 'COACH', 'TREINO'),
      action: () => onNavigate('interview_prep'),
    },
    {
      id: 'mod_institutional',
      title: tr('Institutional Talent Analytics Console', 'Console analytique talents institutionnels', 'Consola Analítica de Talento Institucional'),
      subtitle: tr(
        'Cohort skills-gap matrix, cut-off simulator, and campaign dispatch',
        'Matrice des déficits de compétences, simulateur de seuils et campagnes',
        'Matriz de lacunas de competências, simulador de corte e campanhas'
      ),
      keywords: 'institutional b2b university universite',
      category: 'modules',
      badge: 'B2B',
      action: () => onSelectRole('institution_admin', 'institutional'),
    },
    {
      id: 'mod_government',
      title: tr('National Workforce Intelligence Platform', 'Plateforme nationale d’intelligence main-d’œuvre', 'Plataforma Nacional de Inteligência Laboral'),
      subtitle: tr(
        'Youth talent mapping, TVET reform tracking, and policy briefs',
        'Cartographie des talents jeunesse, suivi EFTP et notes de politique publique',
        'Mapeamento de talento jovem, acompanhamento EFTP e notas políticas'
      ),
      keywords: 'government gouvernement governo b2g',
      category: 'modules',
      badge: 'B2G',
      action: () => onSelectRole('government_analyst', 'government'),
    },
    {
      id: 'mod_admin',
      title: tr('Psychometrics & Governance Admin Dashboard', 'Console d’administration psychométrie & gouvernance', 'Painel de Administração Psicométrica e Governação'),
      subtitle: tr(
        'Platform governance, DIF monitoring, and catalog management',
        'Gouvernance de la plateforme, suivi DIF et gestion du catalogue',
        'Governação da plataforma, monitorização DIF e gestão de catálogo'
      ),
      keywords: 'admin gouvernance governance dif',
      category: 'modules',
      badge: 'ADMIN',
      action: () => onSelectRole('platform_superadmin', 'admin'),
    },
    {
      id: 'gov_ethical_ai',
      title: tr('Psychometric Governance & Ethics Charter', 'Charte d’éthique & gouvernance psychométrique', 'Carta de Ética e Governação Psicométrica'),
      subtitle: tr(
        'Non-deterministic decision principles and algorithmic safeguards',
        'Principes non déterministes et garanties algorithmiques',
        'Princípios de decisão não determinística e salvaguardas algorítmicas'
      ),
      keywords: 'policy ethics charter charte etica',
      category: 'governance',
      badge: tr('POLICY', 'CHARTE', 'POLÍTICA'),
      action: () => onNavigate('gov_ethical_ai'),
    },
    {
      id: 'gov_dif',
      title: tr('Differential Item Functioning (DIF) Standards', 'Standards de fonctionnement différentiel (DIF)', 'Normas de Funcionamento Diferencial (DIF)'),
      subtitle: tr(
        'Empirical measurement invariance and Mantel-Haenszel Delta stats',
        'Invariance de mesure empirique et statistiques Delta Mantel-Haenszel',
        'Invariância empírica de medição e estatísticas Delta Mantel-Haenszel'
      ),
      keywords: 'dif standards invariance',
      category: 'governance',
      badge: 'DIF',
      action: () => onNavigate('gov_dif_standards'),
    },
    {
      id: 'gov_privacy',
      title: tr('POPIA, NDPA & GDPR Privacy Framework', 'Cadre de confidentialité POPIA, NDPA & RGPD', 'Quadro de Privacidade POPIA, NDPA e RGPD'),
      subtitle: tr(
        'Candidate data sovereignty, AES-256 encryption, and zero selling',
        'Souveraineté des données, chiffrement AES-256 et zéro revente',
        'Soberania de dados, encriptação AES-256 e proibição de venda'
      ),
      keywords: 'privacy popia ndpa gdpr rgpd legal',
      category: 'governance',
      badge: tr('LEGAL', 'JURIDIQUE', 'LEGAL'),
      action: () => onNavigate('gov_privacy_framework'),
    },
    {
      id: 'gov_youth',
      title: tr('Youth & Minor Safeguarding Policy', 'Politique de protection des jeunes & mineurs', 'Política de Proteção de Jovens e Menores'),
      subtitle: tr(
        'Parental affirmative consent, age gates, and anti-exploitation charter',
        'Consentement parental explicite, vérification d’âge et charte protectrice',
        'Consentimento parental expresso, controlo de idade e carta de proteção'
      ),
      keywords: 'youth minor jeunesse jovens',
      category: 'governance',
      badge: tr('YOUTH', 'JEUNESSE', 'JUVENTUDE'),
      action: () => onNavigate('gov_youth_safeguarding'),
    },
    {
      id: 'comm_b2c',
      title: tr('B2C Individual Career Pass (Free)', 'Passe Carrière Individuel B2C (Gratuit)', 'Passe de Carreira Individual B2C (Gratuito)'),
      subtitle: tr(
        '100% Free personal psychometric profiling, career discovery & roadmaps',
        'Profilage psychométrique, exploration métiers & feuilles de route 100 % gratuits',
        'Perfil psicométrico pessoal, descoberta de carreiras e roteiros 100% gratuitos'
      ),
      keywords: 'b2c free gratuit gratuito individual',
      category: 'commercial',
      badge: tr('FREE', 'GRATUIT', 'GRATUITO'),
      action: () => onNavigate('commercial_b2c'),
    },
    {
      id: 'comm_b2b',
      title: tr('B2B University & Corporate Licensing', 'Licences B2B Universités & Entreprises', 'Licenciamento B2B Universidades e Empresas'),
      subtitle: tr(
        'Cohort talent analytics, department skills-gap matrices & LMS integration',
        'Analytique de cohortes, matrices compétences & intégration LMS',
        'Analítica de coortes, matrizes departamentais de competências e integração LMS'
      ),
      keywords: 'b2b licensing university corporate',
      category: 'commercial',
      badge: tr('PLANS', 'OFFRES', 'PLANOS'),
      action: () => onNavigate('commercial_b2b'),
    },
    {
      id: 'comm_b2b_payment',
      title: tr('Deploy Institutional License (Payment Checkout)', 'Déployer une licence institutionnelle (Paiement)', 'Ativar Licença Institucional (Pagamento)'),
      subtitle: tr(
        'Provision institutional seats via MPESA, EFT, Bank Transfer, and Google Pay',
        'Provisionner des licences via M-Pesa, EFT, virement bancaire et Google Pay',
        'Provisionar licenças via M-Pesa, EFT, transferência bancária e Google Pay'
      ),
      keywords: 'checkout payment paiement pagamento mpesa',
      category: 'commercial',
      badge: tr('CHECKOUT', 'PAIEMENT', 'PAGAMENTO'),
      action: () => onNavigate('institutional_payment'),
    },
    {
      id: 'comm_b2g',
      title: tr('B2G National Deployment Agreements', 'Accords de déploiement national B2G', 'Acordos de Implementação Nacional B2G'),
      subtitle: tr(
        'Sovereign cloud infrastructure and youth labor telemetry',
        'Infrastructure cloud souveraine et télémétrie emploi jeunesse',
        'Infraestrutura cloud soberana e telemetria laboral juvenil'
      ),
      keywords: 'b2g national sovereign cloud',
      category: 'commercial',
      badge: 'B2G',
      action: () => onNavigate('commercial_b2g'),
    },
    {
      id: 'comm_b2g_proposal',
      title: tr('Request Government Consultation & Feasibility Proposal', 'Demander une consultation gouvernementale & étude de faisabilité', 'Solicitar Consulta Governamental e Proposta de Viabilidade'),
      subtitle: tr(
        'Formal ministerial briefing intake and TVET retooling feasibility',
        'Briefing ministériel officiel et étude de réforme EFTP',
        'Registo de briefing ministerial e viabilidade de requalificação EFTP'
      ),
      keywords: 'proposal consultation government minister',
      category: 'commercial',
      badge: tr('PROPOSAL', 'PROPOSITION', 'PROPOSTA'),
      action: () => onNavigate('government_consultation'),
    },
  ];

  const occupationCommands: CommandItem[] = occupations.map((occ) => ({
    id: `occ_${occ.id}`,
    title: occ.title,
    subtitle: `${occ.industry} · ${tr('ISCO', 'CITP', 'CIUO')} ${occ.iscoCode} · Holland: ${occ.riasecCode} · ${tr('Demand:', 'Demande :', 'Procura:')} ${occ.demandTier}`,
    category: 'occupations',
    badge: tr('CAREER', 'MÉTIER', 'CARREIRA'),
    action: () => {
      if (onSelectCareerForRoadmap) {
        onSelectCareerForRoadmap(occ);
      }
      onNavigate('careers');
    },
  }));

  const allCommands = [...staticCommands, ...occupationCommands];

  const filteredCommands = allCommands.filter((cmd) => {
    if (activeCategory !== 'all' && cmd.category !== activeCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      cmd.title.toLowerCase().includes(q) ||
      cmd.subtitle.toLowerCase().includes(q) ||
      cmd.badge.toLowerCase().includes(q) ||
      cmd.category.toLowerCase().includes(q) ||
      (cmd.keywords && cmd.keywords.toLowerCase().includes(q))
    );
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredCommands.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(
        (prev) => (prev - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length)
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        filteredCommands[selectedIndex].action();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onBack();
    }
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-6 text-left">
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
            <span>{tr('Platform Command & Directory Search', 'Recherche & répertoire de la plateforme', 'Pesquisa e Diretório da Plataforma')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {tr('Search Modules, Occupations & Policies', 'Rechercher modules, métiers & politiques', 'Pesquisar Módulos, Ocupações e Políticas')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {tr(
              `${occupations.length} live occupations indexed · Filter by category or jump directly to any workspace.`,
              `${occupations.length} métiers indexés en direct · Filtrez par catégorie ou accédez directement à un espace.`,
              `${occupations.length} ocupações indexadas em direto · Filtre por categoria ou aceda diretamente a qualquer módulo.`
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-xl transition-colors self-start sm:self-auto"
        >
          {tr('Close Search', 'Fermer la recherche', 'Fechar Pesquisa')}
        </button>
      </div>

      {/* Search Bar & Category Filter */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
        <div className="p-3.5 bg-slate-950 rounded-xl flex items-center gap-3">
          <svg
            className="w-5 h-5 text-teal-400 shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={tr(
              'Type a workspace, occupation, report, or policy...',
              'Tapez un espace, métier, rapport ou politique...',
              'Escreva um módulo, ocupação, relatório ou política...'
            )}
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-white px-2"
            >
              {tr('Clear', 'Effacer', 'Limpar')}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: 'all', label: tr('All Routes', 'Toutes les vues', 'Todas as Rotas') },
            { id: 'modules', label: tr('Workspaces', 'Espaces', 'Módulos') },
            { id: 'actions', label: tr('Account & Tools', 'Compte & Outils', 'Conta e Ferramentas') },
            { id: 'occupations', label: tr(`Occupations (${occupations.length})`, `Métiers (${occupations.length})`, `Ocupações (${occupations.length})`) },
            { id: 'governance', label: tr('Governance & Legal', 'Gouvernance & Juridique', 'Governação e Legal') },
            { id: 'commercial', label: tr('Plans & Checkout', 'Offres & Paiement', 'Planos e Pagamento') },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategory(cat.id);
                setSelectedIndex(0);
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                activeCategory === cat.id
                  ? 'bg-teal-400 text-slate-950'
                  : 'bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Results Directory Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {filteredCommands.length > 0 ? (
            filteredCommands.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={cmd.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between p-4 rounded-xl transition-colors text-left ${
                    isSelected
                      ? 'bg-teal-950/70 text-white ring-1 ring-teal-400/50'
                      : 'bg-slate-950/70 hover:bg-slate-950 text-slate-200'
                  }`}
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold truncate text-white">{cmd.title}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-teal-400 shrink-0">
                        {cmd.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-1">{cmd.subtitle}</p>
                  </div>
                  <span className="text-xs font-mono text-teal-400 shrink-0">→</span>
                </button>
              );
            })
          ) : (
            <div className="md:col-span-2 p-10 text-center text-slate-400 text-xs space-y-2 bg-slate-950/60 rounded-xl">
              <p>
                {tr(
                  `No matches found for “${searchQuery}”.`,
                  `Aucun résultat trouvé pour « ${searchQuery} ».`,
                  `Nenhum resultado encontrado para “${searchQuery}”.`
                )}
              </p>
              <p className="text-[11px] text-slate-500">
                {tr(
                  'Try searching for “settings”, “profile”, “report”, or “policy”.',
                  'Essayez de rechercher « paramètres », « profil », « rapport » ou « charte ».',
                  'Experimente pesquisar por “definições”, “perfil”, “relatório” ou “política”.'
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
