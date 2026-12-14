/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Isomorphic Canonical Route, Redirect & SEO Metadata Registry
 * Shared between the React SPA router/SEO updater and Express server (/sitemap.xml, /robots.txt, HTML meta injection).
 */

export interface RouteSeoEntry {
  view: string;
  path: string;
  title: string;
  titleFr?: string;
  titlePt?: string;
  description: string;
  descriptionFr?: string;
  descriptionPt?: string;
  keywords: string[];
  breadcrumb: string;
  breadcrumbFr?: string;
  breadcrumbPt?: string;
  parentView?: string;
  indexable: boolean;
  sitemapPriority: number;
  changefreq: 'daily' | 'weekly' | 'monthly';
  ogType?: 'website' | 'article';
}

export interface ArticleSeoMeta {
  slug: string;
  id: string;
  title: string;
  description: string;
  category: string;
  publishedIso: string;
  authorName: string;
}

export const ARTICLE_SEO_META: ArticleSeoMeta[] = [
  {
    slug: 'science-of-25-minute-psychometric-precision',
    id: 'blog_01_psychometric_precision',
    title: 'The Science of 25-Minute Precision: Adaptive 2PL-IRT Psychometrics | Vantage',
    description:
      'Discover how 2-Parameter Logistic Item Response Theory (2PL-IRT), Costa & McCrae Big Five, and Holland RIASEC deliver high Sten reliability in 25 minutes.',
    category: 'Psychometric Science',
    publishedIso: '2026-11-15',
    authorName: 'Vantage Psychometrics Research Desk',
  },
  {
    slug: 'closing-african-talent-opportunity-mismatch',
    id: 'blog_02_labor_telemetry_matching',
    title: 'Closing the African Talent Opportunity Mismatch with ISCO-08 Matching | Vantage',
    description:
      'Learn how multi-attribute Holland RIASEC congruence and real-time African labor telemetry connect talent to AI-resilient fintech, clean energy, and tech careers.',
    category: 'Labor Market Intelligence',
    publishedIso: '2026-11-15',
    authorName: 'Vantage Occupational Psychology Unit',
  },
  {
    slug: 'how-institutions-use-cohort-intelligence-for-employability',
    id: 'blog_03_institutional_cohort_analytics',
    title: 'Institutional Cohort Intelligence & Graduate Employability Analytics | Vantage',
    description:
      'How universities and corporate HR use real-time departmental skills-gap matrices, LTI 1.3 integration, and cut-off campaigns to strengthen graduate placement.',
    category: 'Education & Workforce',
    publishedIso: '2026-11-15',
    authorName: 'Vantage Compliance & Education Desk',
  },
  {
    slug: 'algorithmic-invariance-and-ethical-ai-recruitment',
    id: 'blog_04_algorithmic_fairness_dif',
    title: 'Algorithmic Invariance & Ethical AI Governance in Hiring | Vantage',
    description:
      'Why Vantage enforces the Non-Deterministic Decision Principle and Differential Item Functioning (DIF) audits under POPIA, NDPA, Kenya DPA, and GDPR Article 22.',
    category: 'Governance & Ethics',
    publishedIso: '2026-11-15',
    authorName: 'Vantage Scientific Governance Board',
  },
];

export const ROUTE_REGISTRY: Record<string, RouteSeoEntry> = {
  landing: {
    view: 'landing',
    path: '/',
    title: 'Vantage | Psychometric Career Intelligence & Workforce AI',
    titleFr: 'Vantage | Intelligence Carrière Psychométrique & Emploi IA',
    titlePt: 'Vantage | Inteligência de Carreira Psicométrica e Emprego IA',
    description:
      'Take the 25-minute 2PL-IRT psychometric assessment. Match your cognitive and RIASEC profile to high-growth African and global AI-resilient careers.',
    descriptionFr:
      'Passez le bilan psychométrique 2PL-IRT en 25 minutes. Alignez votre profil cognitif et RIASEC aux métiers africains et mondiaux résilients à l’IA.',
    descriptionPt:
      'Faça a avaliação psicométrica 2PL-IRT de 25 minutos. Alinhe o seu perfil cognitivo e RIASEC às carreiras africanas e globais resilientes à IA.',
    keywords: [
      'psychometric career assessment',
      'African youth employment intelligence',
      'AI resilient careers',
      'Holland RIASEC test',
      '2PL IRT psychometric platform',
      'ISCO-08 career matching',
      'workforce analytics Africa',
    ],
    breadcrumb: 'Home',
    breadcrumbFr: 'Accueil',
    breadcrumbPt: 'Início',
    indexable: true,
    sitemapPriority: 1.0,
    changefreq: 'daily',
    ogType: 'website',
  },
  assessments: {
    view: 'assessments',
    path: '/assessments',
    title: 'Psychometric Assessment Battery Catalogue | Vantage',
    titleFr: 'Catalogue des Batteries Psychométriques | Vantage',
    titlePt: 'Catálogo da Bateria Psicométrica | Vantage',
    description:
      'Explore 6 validated psychometric modules: GCAT cognitive aptitude, Big Five personality, Holland RIASEC interests, emotional intelligence, values, and skills.',
    keywords: ['psychometric battery', 'GCAT cognitive test', 'Big Five Sten score', 'Holland RIASEC', '2PL IRT'],
    breadcrumb: 'Assessments',
    breadcrumbFr: 'Évaluations',
    breadcrumbPt: 'Avaliações',
    parentView: 'landing',
    indexable: true,
    sitemapPriority: 0.95,
    changefreq: 'weekly',
  },
  session: {
    view: 'session',
    path: '/assessments/session',
    title: 'Live Psychometric Assessment Session | Vantage',
    description:
      'Complete your timed adaptive 2PL-IRT psychometric evaluation with real-time progress calibration and Sten scoring.',
    keywords: ['psychometric test session', 'timed cognitive assessment'],
    breadcrumb: 'Active Session',
    breadcrumbFr: 'Session active',
    breadcrumbPt: 'Sessão Ativa',
    parentView: 'assessments',
    indexable: false,
    sitemapPriority: 0.2,
    changefreq: 'monthly',
  },
  results: {
    view: 'results',
    path: '/results',
    title: 'Psychometric Dossier & Career Readiness Radar | Vantage',
    description:
      'Inspect your Five-Factor Sten scores, Holland RIASEC code, cognitive percentile, AI resilience index, and verified Vantage Success Badge.',
    keywords: ['psychometric results', 'Sten score radar', 'Vantage Success Badge', 'career readiness'],
    breadcrumb: 'Results Dossier',
    breadcrumbFr: 'Dossier Résultats',
    breadcrumbPt: 'Dossiê de Resultados',
    parentView: 'assessments',
    indexable: false,
    sitemapPriority: 0.3,
    changefreq: 'weekly',
  },
  report: {
    view: 'report',
    path: '/results/report',
    title: 'Official Executive Psychometric Report | Vantage',
    description:
      'View and export your standardized executive psychometric assessment report with cognitive bands, behavioral indicators, and career alignment.',
    keywords: ['executive psychometric report', 'PDF career report', 'Sten profile'],
    breadcrumb: 'Executive Report',
    breadcrumbFr: 'Rapport Exécutif',
    breadcrumbPt: 'Relatório Executivo',
    parentView: 'results',
    indexable: false,
    sitemapPriority: 0.2,
    changefreq: 'monthly',
  },
  norm_groups: {
    view: 'norm_groups',
    path: '/results/norm-groups',
    title: 'African & Global Psychometric Norm Groups | Vantage',
    description:
      'Compare psychometric Sten calibration cohorts across Pan-African tertiary, secondary, vocational, and global professional norm groups.',
    keywords: ['African psychometric norms', 'Sten calibration', 'Pan-African normative benchmarks'],
    breadcrumb: 'Norm Groups',
    breadcrumbFr: 'Groupes Normatifs',
    breadcrumbPt: 'Grupos Normativos',
    parentView: 'results',
    indexable: true,
    sitemapPriority: 0.8,
    changefreq: 'monthly',
  },
  verify_badge: {
    view: 'verify_badge',
    path: '/verify',
    title: 'Verified Psychometric Credential Registry | Vantage',
    description:
      'Verify authentic SHA-256 signed Vantage Success Badges, Holland RIASEC codes, cognitive percentiles, and verified career readiness credentials.',
    keywords: ['verify psychometric badge', 'Vantage Success Badge', 'SHA-256 credential verification'],
    breadcrumb: 'Verify Credential',
    breadcrumbFr: 'Vérifier Certificat',
    breadcrumbPt: 'Verificar Credencial',
    parentView: 'landing',
    indexable: true,
    sitemapPriority: 0.75,
    changefreq: 'weekly',
  },
  careers: {
    view: 'careers',
    path: '/careers',
    title: 'ISCO-08 AI-Resilient Career Matching Engine | Vantage',
    description:
      'Discover high-growth African and global careers aligned to your psychometric profile with verified salary bands in ZAR, KES, NGN, and USD.',
    keywords: ['ISCO-08 careers', 'AI resilient jobs Africa', 'career matching engine', 'African salary benchmarks'],
    breadcrumb: 'Career Matching',
    breadcrumbFr: 'Métiers Compatibles',
    breadcrumbPt: 'Carreiras Compatíveis',
    parentView: 'landing',
    indexable: true,
    sitemapPriority: 0.95,
    changefreq: 'daily',
  },
  career_detail: {
    view: 'career_detail',
    path: '/careers/detail',
    title: 'Occupation Intelligence & Salary Benchmarks | Vantage',
    description:
      'Analyze ISCO-08 occupational requirements, AI augmentation impact, multi-currency compensation ranges, and accredited pathways.',
    keywords: ['ISCO-08 occupation profile', 'AI augmentation career outlook', 'African salary bands'],
    breadcrumb: 'Career Intelligence',
    breadcrumbFr: 'Détail Métier',
    breadcrumbPt: 'Detalhes da Carreira',
    parentView: 'careers',
    indexable: true,
    sitemapPriority: 0.8,
    changefreq: 'weekly',
  },
  career_comparison: {
    view: 'career_comparison',
    path: '/careers/compare',
    title: 'Side-by-Side Career Matrix Comparison | Vantage',
    description:
      'Compare compensation, AI augmentation resilience, psychometric fit, and regional demand across multiple career paths side by side.',
    keywords: ['career comparison matrix', 'salary comparison Africa', 'AI career resilience'],
    breadcrumb: 'Compare Careers',
    breadcrumbFr: 'Comparer Métiers',
    breadcrumbPt: 'Comparar Carreiras',
    parentView: 'careers',
    indexable: true,
    sitemapPriority: 0.75,
    changefreq: 'weekly',
  },
  roadmap: {
    view: 'roadmap',
    path: '/roadmap',
    title: 'Personalized Career & Skills Roadmap | Vantage',
    description:
      'Follow a 4-phase milestone roadmap bridging your psychometric profile to high-demand digital, green energy, fintech, and AI-era careers.',
    keywords: ['career roadmap', 'AI upskilling milestones', 'African tech career path'],
    breadcrumb: 'Career Roadmap',
    breadcrumbFr: 'Feuille de Route',
    breadcrumbPt: 'Roteiro de Carreira',
    parentView: 'careers',
    indexable: true,
    sitemapPriority: 0.85,
    changefreq: 'weekly',
  },
  interview_prep: {
    view: 'interview_prep',
    path: '/interview-prep',
    title: 'Psychometric AI Mock Interview Studio | Vantage',
    titleFr: 'Studio d’Entretien IA Psychométrique | Vantage',
    titlePt: 'Estúdio de Entrevista Simulada com IA | Vantage',
    description:
      'Practice structured behavioral, technical, and AI-workflow interviews calibrated to your Holland RIASEC code, Big Five Sten scores, and top matched careers.',
    descriptionFr:
      'Entraînez-vous aux entretiens comportementaux, techniques et IA calibrés sur votre code RIASEC, vos scores Big Five et vos métiers recommandés.',
    descriptionPt:
      'Pratique entrevistas comportamentais, técnicas e de fluxo IA calibradas para o seu código RIASEC, pontuações Big Five e carreiras recomendadas.',
    keywords: [
      'AI mock interview',
      'psychometric interview preparation',
      'STAR interview coach',
      'career interview simulator',
    ],
    breadcrumb: 'Mock Interview Studio',
    breadcrumbFr: 'Entretien Simulé IA',
    breadcrumbPt: 'Entrevista Simulada IA',
    parentView: 'careers',
    indexable: true,
    sitemapPriority: 0.85,
    changefreq: 'weekly',
  },
  pricing: {
    view: 'pricing',
    path: '/pricing',
    title: 'Vantage Pricing: Individual, University & Gov Plans',
    description:
      'Compare Individual Career Passes, University & Enterprise HR cohorts, and sovereign Government TVET deployment agreements in USD, ZAR, KES, and NGN.',
    keywords: ['Vantage pricing', 'psychometric platform licensing', 'B2B HR assessment pricing', 'B2G workforce license'],
    breadcrumb: 'Pricing & Plans',
    breadcrumbFr: 'Tarifs & Offres',
    breadcrumbPt: 'Preços e Planos',
    parentView: 'landing',
    indexable: true,
    sitemapPriority: 0.9,
    changefreq: 'weekly',
  },
  commercial_b2c: {
    view: 'commercial_b2c',
    path: '/plans/individual-pass',
    title: 'Personal Career Intelligence Pass (B2C) | Vantage',
    description:
      'Unlock your 25-minute validated psychometric battery, ISCO-08 career matches, salary benchmarks, and official PDF executive report.',
    keywords: ['personal career pass', 'individual psychometric assessment', 'career guidance report'],
    breadcrumb: 'Individual Pass (B2C)',
    breadcrumbFr: 'Passe Individuel (B2C)',
    breadcrumbPt: 'Passe Individual (B2C)',
    parentView: 'pricing',
    indexable: true,
    sitemapPriority: 0.85,
    changefreq: 'weekly',
  },
  commercial_b2b: {
    view: 'commercial_b2b',
    path: '/plans/institutional-licensing',
    title: 'University & Enterprise Talent Licensing (B2B) | Vantage',
    description:
      'Deploy cohort skills-gap analytics, bulk graduate recruitment campaigns, LTI 1.3 LMS integration, and Tremendous B2B treasury workflows.',
    keywords: ['university talent analytics', 'corporate HR psychometric testing', 'cohort employability', 'LTI 1.3 assessment'],
    breadcrumb: 'Institutional Licensing (B2B)',
    breadcrumbFr: 'Licences Institutionnelles (B2B)',
    breadcrumbPt: 'Licenciamento Institucional (B2B)',
    parentView: 'pricing',
    indexable: true,
    sitemapPriority: 0.85,
    changefreq: 'weekly',
  },
  commercial_b2g: {
    view: 'commercial_b2g',
    path: '/plans/government-deployment',
    title: 'Government & National Workforce Intelligence (B2G) | Vantage',
    description:
      'Equip Ministries of Labour and TVET agencies with sub-national youth employment telemetry, AI transition forecasting, and sovereign hosting.',
    keywords: ['government workforce intelligence', 'African youth unemployment analytics', 'TVET planning software', 'sovereign deployment'],
    breadcrumb: 'Government Deployment (B2G)',
    breadcrumbFr: 'Déploiement National (B2G)',
    breadcrumbPt: 'Implementação Governamental (B2G)',
    parentView: 'pricing',
    indexable: true,
    sitemapPriority: 0.85,
    changefreq: 'weekly',
  },
  institutional_payment: {
    view: 'institutional_payment',
    path: '/checkout/institutional',
    title: 'Institutional License Checkout & Tremendous B2B | Vantage',
    description:
      'Complete institutional licensing via Tremendous treasury invoicing, M-Pesa, EFT bank wire, or corporate procurement authorization.',
    keywords: ['institutional license checkout', 'Tremendous B2B checkout', 'M-Pesa enterprise payment'],
    breadcrumb: 'Institutional Checkout',
    breadcrumbFr: 'Paiement Institutionnel',
    breadcrumbPt: 'Checkout Institucional',
    parentView: 'commercial_b2b',
    indexable: true,
    sitemapPriority: 0.6,
    changefreq: 'monthly',
  },
  government_consultation: {
    view: 'government_consultation',
    path: '/consultation/government',
    title: 'Request Sovereign B2G Workforce Consultation | Vantage',
    description:
      'Schedule a ministerial or TVET national workforce intelligence deployment briefing with Vantage psychometric and labor economists.',
    keywords: ['government consultation', 'Ministry of Labour analytics', 'national skills telemetry'],
    breadcrumb: 'Government Consultation',
    breadcrumbFr: 'Consultation Ministérielle',
    breadcrumbPt: 'Consulta Governamental',
    parentView: 'commercial_b2g',
    indexable: true,
    sitemapPriority: 0.7,
    changefreq: 'monthly',
  },
  gov_ethical_ai: {
    view: 'gov_ethical_ai',
    path: '/governance/ethical-ai',
    title: 'Ethical AI & Psychometric Governance Charter | Vantage',
    description:
      'Read Vantage’s Non-Deterministic Decision Principle, explainable 2PL-IRT scoring charter, and Employment Equity Act compliance standards.',
    keywords: ['ethical AI recruitment', 'psychometric governance', 'Non-Deterministic Decision Principle', 'Employment Equity Act Section 8'],
    breadcrumb: 'Ethical AI Governance',
    breadcrumbFr: 'Gouvernance Éthique IA',
    breadcrumbPt: 'Governança Ética IA',
    parentView: 'landing',
    indexable: true,
    sitemapPriority: 0.85,
    changefreq: 'monthly',
  },
  gov_dif_standards: {
    view: 'gov_dif_standards',
    path: '/governance/dif-standards',
    title: 'Differential Item Functioning (DIF) Standards | Vantage',
    description:
      'Inspect live Mantel-Haenszel Delta DIF fairness audits ensuring linguistic and cultural invariance across African and global cohorts.',
    keywords: ['Differential Item Functioning', 'DIF psychometric audit', 'Mantel-Haenszel Delta', 'cultural invariance'],
    breadcrumb: 'DIF Standards',
    breadcrumbFr: 'Normes DIF',
    breadcrumbPt: 'Normas DIF',
    parentView: 'gov_ethical_ai',
    indexable: true,
    sitemapPriority: 0.8,
    changefreq: 'weekly',
  },
  gov_privacy_framework: {
    view: 'gov_privacy_framework',
    path: '/governance/privacy-framework',
    title: 'POPIA, NDPA & GDPR Data Privacy Framework | Vantage',
    description:
      'Explore Vantage’s AES-256 encryption, POPIA Section 11, Nigeria NDPA 2023, Kenya DPA 2019, and GDPR Article 17/22 data sovereignty controls.',
    keywords: ['POPIA compliance', 'Nigeria NDPA 2023', 'Kenya DPA 2019', 'GDPR Article 22', 'psychometric data privacy'],
    breadcrumb: 'Privacy Framework',
    breadcrumbFr: 'Cadre de Confidentialité',
    breadcrumbPt: 'Quadro de Privacidade',
    parentView: 'gov_ethical_ai',
    indexable: true,
    sitemapPriority: 0.8,
    changefreq: 'monthly',
  },
  gov_youth_safeguarding: {
    view: 'gov_youth_safeguarding',
    path: '/governance/youth-safeguarding',
    title: 'Youth & Minor Psychometric Safeguarding | Vantage',
    description:
      'Review non-stigmatizing developmental guidance protocols, parental consent frameworks, and cohort aggregation anonymity (N >= 15).',
    keywords: ['youth safeguarding policy', 'student assessment ethics', 'cohort anonymity N>=15'],
    breadcrumb: 'Youth Safeguarding',
    breadcrumbFr: 'Protection des Jeunes',
    breadcrumbPt: 'Proteção Juvenil',
    parentView: 'gov_ethical_ai',
    indexable: true,
    sitemapPriority: 0.8,
    changefreq: 'monthly',
  },
  article: {
    view: 'article',
    path: '/research',
    title: 'Psychometric & Workforce Research Publications | Vantage',
    description:
      'Read peer-aligned whitepapers on 2PL-IRT precision, African labor telemetry, graduate employability, and algorithmic fairness.',
    keywords: ['psychometric whitepapers', 'African labor market research', '2PL-IRT studies'],
    breadcrumb: 'Research Publications',
    breadcrumbFr: 'Publications Scientifiques',
    breadcrumbPt: 'Publicações Científicas',
    parentView: 'landing',
    indexable: true,
    sitemapPriority: 0.85,
    changefreq: 'weekly',
    ogType: 'article',
  },
  institutional: {
    view: 'institutional',
    path: '/institutional',
    title: 'Institutional Talent & Cohort Analytics | Vantage',
    description:
      'University and corporate HR workspace for cohort skills-gap diagnostics, bulk invitations, and Tremendous B2B treasury payouts.',
    keywords: ['institutional console', 'university cohort dashboard', 'Tremendous B2B treasury'],
    breadcrumb: 'Institutional Console',
    breadcrumbFr: 'Console Institutionnelle',
    breadcrumbPt: 'Consola Institucional',
    parentView: 'commercial_b2b',
    indexable: false,
    sitemapPriority: 0.3,
    changefreq: 'weekly',
  },
  government: {
    view: 'government',
    path: '/government',
    title: 'National Workforce & TVET Telemetry Console | Vantage',
    description:
      'Ministry of Labour and TVET intelligence portal for youth unemployment diagnostics and regional AI skills transition planning.',
    keywords: ['government workforce portal', 'TVET national telemetry'],
    breadcrumb: 'Government Console',
    breadcrumbFr: 'Console Gouvernementale',
    breadcrumbPt: 'Consola Governamental',
    parentView: 'commercial_b2g',
    indexable: false,
    sitemapPriority: 0.3,
    changefreq: 'weekly',
  },
  admin: {
    view: 'admin',
    path: '/admin',
    title: 'Psychometrics & Governance Admin Console | Vantage',
    description:
      'Authorized superadmin console for 2PL-IRT calibration, DIF quarantine audits, occupation taxonomy, and Tremendous treasury controls.',
    keywords: ['Vantage admin console'],
    breadcrumb: 'Admin Console',
    breadcrumbFr: 'Console Admin',
    breadcrumbPt: 'Consola Admin',
    parentView: 'landing',
    indexable: false,
    sitemapPriority: 0.1,
    changefreq: 'monthly',
  },
  auth: {
    view: 'auth',
    path: '/auth',
    title: 'Sign In or Create Vantage Account | Vantage',
    description:
      'Access your Vantage psychometric dossier, university HR console, or government workforce intelligence portal with enterprise security.',
    keywords: ['Vantage sign in', 'create psychometric account', 'enterprise portal login'],
    breadcrumb: 'Account Access',
    breadcrumbFr: 'Connexion & Inscription',
    breadcrumbPt: 'Acesso à Conta',
    parentView: 'landing',
    indexable: true,
    sitemapPriority: 0.65,
    changefreq: 'monthly',
  },
  edit_profile: {
    view: 'edit_profile',
    path: '/profile/edit',
    title: 'Candidate Profile & Norm Calibration | Vantage',
    description:
      'Update your academic background, target industries, preferred languages, and regional demographic norm calibration.',
    keywords: ['candidate profile', 'norm group calibration'],
    breadcrumb: 'Edit Profile',
    breadcrumbFr: 'Modifier le Profil',
    breadcrumbPt: 'Editar Perfil',
    parentView: 'results',
    indexable: false,
    sitemapPriority: 0.2,
    changefreq: 'monthly',
  },
  settings: {
    view: 'settings',
    path: '/settings',
    title: 'Account Settings & Data Sovereignty | Vantage',
    description:
      'Manage language (EN/FR/PT), currency (USD/ZAR/KES/NGN), norm cohorts, and POPIA/GDPR data export or erasure controls.',
    keywords: ['account settings', 'POPIA data export', 'language preferences'],
    breadcrumb: 'Settings',
    breadcrumbFr: 'Paramètres',
    breadcrumbPt: 'Definições',
    parentView: 'landing',
    indexable: false,
    sitemapPriority: 0.2,
    changefreq: 'monthly',
  },
  security_audit: {
    view: 'security_audit',
    path: '/security-audit',
    title: 'Cryptographic Integrity & Security Audit | Vantage',
    description:
      'Inspect SHA-256 assessment checksums, TLS/AES safeguards, and OWASP security verification telemetry.',
    keywords: ['cryptographic integrity', 'SHA-256 checksum', 'security audit'],
    breadcrumb: 'Security Audit',
    breadcrumbFr: 'Audit Sécurité',
    breadcrumbPt: 'Auditoria de Segurança',
    parentView: 'settings',
    indexable: false,
    sitemapPriority: 0.2,
    changefreq: 'monthly',
  },
  search: {
    view: 'search',
    path: '/directory',
    title: 'Platform Directory & Occupation Search | Vantage',
    description:
      'Search Vantage psychometric modules, ISCO-08 occupations, governance policies, and career intelligence tools in one directory.',
    keywords: ['Vantage directory', 'career search', 'psychometric modules index'],
    breadcrumb: 'Directory',
    breadcrumbFr: 'Répertoire',
    breadcrumbPt: 'Diretório',
    parentView: 'landing',
    indexable: true,
    sitemapPriority: 0.75,
    changefreq: 'weekly',
  },
};

export interface ParsedRouteLocation {
  view: string;
  authMode?: 'signin' | 'signup';
  articleSlug?: string;
  verifyBadgeId?: string;
  careerId?: string;
  canonicalPath: string;
  wasRedirectAlias: boolean;
}

const STATIC_REDIRECT_ALIASES: Record<string, string> = {
  '/home': '/',
  '/index.html': '/',
  '/start': '/',
  '/login': '/auth',
  '/signin': '/auth',
  '/portal': '/auth',
  '/signup': '/auth/signup',
  '/register': '/auth/signup',
  '/tests': '/assessments',
  '/battery': '/assessments',
  '/session': '/assessments/session',
  '/dashboard': '/results',
  '/dossier': '/results',
  '/report': '/results/report',
  '/norms': '/results/norm-groups',
  '/jobs': '/careers',
  '/occupations': '/careers',
  '/compare': '/careers/compare',
  '/badges': '/verify',
  '/b2c': '/plans/individual-pass',
  '/b2b': '/plans/institutional-licensing',
  '/b2g': '/plans/government-deployment',
  '/commercial/b2c': '/plans/individual-pass',
  '/commercial/b2b': '/plans/institutional-licensing',
  '/commercial/b2g': '/plans/government-deployment',
  '/ethics': '/governance/ethical-ai',
  '/gov/ethical-ai': '/governance/ethical-ai',
  '/dif': '/governance/dif-standards',
  '/gov/dif': '/governance/dif-standards',
  '/gov/dif-standards': '/governance/dif-standards',
  '/privacy': '/governance/privacy-framework',
  '/gov/privacy': '/governance/privacy-framework',
  '/gov/privacy-framework': '/governance/privacy-framework',
  '/youth': '/governance/youth-safeguarding',
  '/gov/youth': '/governance/youth-safeguarding',
  '/gov/youth-safeguarding': '/governance/youth-safeguarding',
  '/search': '/directory',
  '/checkout': '/checkout/institutional',
  '/consultation': '/consultation/government',
  '/articles': '/research',
  '/blog': '/research',
  '/hub': '/institutional',
  '/ministry': '/government',
  '/console': '/admin',
  '/edit-profile': '/profile/edit',
  '/profile': '/profile/edit',
  '/preferences': '/settings',
  '/security': '/security-audit',
  '/interview': '/interview-prep',
  '/mock-interview': '/interview-prep',
  '/interview-coach': '/interview-prep',
};

export function normalizePathname(rawPathname: string): string {
  const clean = (rawPathname || '/').split('?')[0].split('#')[0].trim();
  if (!clean || clean === '/') return '/';
  const collapsed = clean.replace(/\/{2,}/g, '/').replace(/\/+$/, '');
  return collapsed || '/';
}

export function buildViewPath(
  view: string,
  params?: {
    authMode?: 'signin' | 'signup';
    articleSlug?: string | null;
    verifyBadgeId?: string | null;
    careerId?: string | null;
  }
): string {
  if (view === 'auth_signup' || (view === 'auth' && params?.authMode === 'signup')) {
    return '/auth/signup';
  }
  if (view === 'article' && params?.articleSlug) {
    return `/research/${encodeURIComponent(params.articleSlug)}`;
  }
  if (view === 'verify_badge' && params?.verifyBadgeId) {
    return `/verify/${encodeURIComponent(params.verifyBadgeId.trim().toUpperCase())}`;
  }
  if (view === 'career_detail' && params?.careerId) {
    return `/careers/${encodeURIComponent(params.careerId)}`;
  }
  return ROUTE_REGISTRY[view]?.path || '/';
}

/**
 * Generates a dedicated short redirect link (/go/<view>) for every single page.
 */
export function getPageRedirectPath(
  view: string,
  params?: {
    authMode?: 'signin' | 'signup';
    articleSlug?: string | null;
    verifyBadgeId?: string | null;
    careerId?: string | null;
  }
): string {
  if (view === 'auth_signup' || (view === 'auth' && params?.authMode === 'signup')) {
    return '/go/auth_signup';
  }
  if (view === 'article' && params?.articleSlug) {
    return `/go/article/${encodeURIComponent(params.articleSlug)}`;
  }
  if (view === 'verify_badge' && params?.verifyBadgeId) {
    return `/go/verify/${encodeURIComponent(params.verifyBadgeId.trim().toUpperCase())}`;
  }
  if (view === 'career_detail' && params?.careerId) {
    return `/go/career/${encodeURIComponent(params.careerId)}`;
  }
  return ROUTE_REGISTRY[view] ? `/go/${view}` : '/go/landing';
}

export function parseLocationToRoute(pathnameInput: string, searchInput = ''): ParsedRouteLocation {
  const searchParams = new URLSearchParams(searchInput || '');
  const rawPath = normalizePathname(pathnameInput);
  const lowerPath = rawPath.toLowerCase();

  // Query parameter redirect links: ?verify=..., ?view=...
  const urlVerify = searchParams.get('verify');
  if (urlVerify && urlVerify.trim()) {
    const cleanId = urlVerify.trim().toUpperCase();
    return {
      view: 'verify_badge',
      verifyBadgeId: cleanId,
      canonicalPath: `/verify/${encodeURIComponent(cleanId)}`,
      wasRedirectAlias: true,
    };
  }

  const urlView = searchParams.get('view');
  if (urlView) {
    const normalizedView = urlView.trim();
    if (normalizedView === 'auth_signup') {
      return {
        view: 'auth',
        authMode: 'signup',
        canonicalPath: '/auth/signup',
        wasRedirectAlias: rawPath !== '/auth/signup',
      };
    }
    if (ROUTE_REGISTRY[normalizedView]) {
      const targetPath = buildViewPath(normalizedView);
      return {
        view: normalizedView,
        authMode: normalizedView === 'auth' ? 'signin' : undefined,
        canonicalPath: targetPath,
        wasRedirectAlias: rawPath !== targetPath,
      };
    }
  }

  // Dedicated universal /go/... and /r/... redirect links for every page
  const goVerifyMatch = rawPath.match(/^\/(?:go|r)\/verify\/([^/]+)$/i);
  if (goVerifyMatch) {
    const cleanId = decodeURIComponent(goVerifyMatch[1]).trim().toUpperCase();
    return {
      view: 'verify_badge',
      verifyBadgeId: cleanId,
      canonicalPath: `/verify/${encodeURIComponent(cleanId)}`,
      wasRedirectAlias: true,
    };
  }

  const goArticleMatch = rawPath.match(/^\/(?:go|r)\/article\/([^/]+)$/i);
  if (goArticleMatch) {
    const slug = decodeURIComponent(goArticleMatch[1]);
    return {
      view: 'article',
      articleSlug: slug,
      canonicalPath: `/research/${encodeURIComponent(slug)}`,
      wasRedirectAlias: true,
    };
  }

  const goCareerMatch = rawPath.match(/^\/(?:go|r)\/career\/([^/]+)$/i);
  if (goCareerMatch) {
    const careerId = decodeURIComponent(goCareerMatch[1]);
    return {
      view: 'career_detail',
      careerId,
      canonicalPath: `/careers/${encodeURIComponent(careerId)}`,
      wasRedirectAlias: true,
    };
  }

  const goViewMatch = rawPath.match(/^\/(?:go|r)\/([a-z0-9_-]+)$/i);
  if (goViewMatch) {
    const targetKey = goViewMatch[1].toLowerCase().replace(/-/g, '_');
    if (targetKey === 'auth_signup' || targetKey === 'signup') {
      return {
        view: 'auth',
        authMode: 'signup',
        canonicalPath: '/auth/signup',
        wasRedirectAlias: true,
      };
    }
    if (ROUTE_REGISTRY[targetKey]) {
      const entry = ROUTE_REGISTRY[targetKey];
      return {
        view: entry.view,
        authMode: entry.view === 'auth' ? 'signin' : undefined,
        canonicalPath: entry.path,
        wasRedirectAlias: true,
      };
    }
  }

  // Exact static alias redirect
  const aliased = STATIC_REDIRECT_ALIASES[lowerPath];
  const effectivePath = aliased || rawPath;
  const effectiveLower = effectivePath.toLowerCase();
  const wasAlias = Boolean(aliased) || rawPath !== effectivePath;

  if (effectiveLower === '/auth/signup') {
    return {
      view: 'auth',
      authMode: 'signup',
      canonicalPath: '/auth/signup',
      wasRedirectAlias: wasAlias,
    };
  }

  // /research/:slug or /articles/:slug or /blog/:slug
  const articleMatch = effectivePath.match(/^\/(?:research|articles|blog)\/([^/]+)$/i);
  if (articleMatch) {
    const slug = decodeURIComponent(articleMatch[1]);
    const isResearchPrefix = /^\/research\//i.test(effectivePath);
    return {
      view: 'article',
      articleSlug: slug,
      canonicalPath: `/research/${encodeURIComponent(slug)}`,
      wasRedirectAlias: wasAlias || !isResearchPrefix,
    };
  }

  // /verify/:id
  const verifyMatch = effectivePath.match(/^\/verify\/([^/]+)$/i);
  if (verifyMatch) {
    const cleanId = decodeURIComponent(verifyMatch[1]).trim().toUpperCase();
    return {
      view: 'verify_badge',
      verifyBadgeId: cleanId,
      canonicalPath: `/verify/${encodeURIComponent(cleanId)}`,
      wasRedirectAlias: wasAlias,
    };
  }

  // Exact match in ROUTE_REGISTRY
  for (const entry of Object.values(ROUTE_REGISTRY)) {
    if (entry.path.toLowerCase() === effectiveLower) {
      return {
        view: entry.view,
        authMode: entry.view === 'auth' ? 'signin' : undefined,
        canonicalPath: entry.path,
        wasRedirectAlias: wasAlias,
      };
    }
  }

  // /careers/:id (for deep-linked occupation pages)
  const careerMatch = effectivePath.match(/^\/careers\/([^/]+)$/i);
  if (careerMatch) {
    const segment = decodeURIComponent(careerMatch[1]);
    if (segment.toLowerCase() === 'compare') {
      return {
        view: 'career_comparison',
        canonicalPath: '/careers/compare',
        wasRedirectAlias: wasAlias,
      };
    }
    if (segment.toLowerCase() === 'detail') {
      return {
        view: 'career_detail',
        canonicalPath: '/careers/detail',
        wasRedirectAlias: wasAlias,
      };
    }
    return {
      view: 'career_detail',
      careerId: segment,
      canonicalPath: `/careers/${encodeURIComponent(segment)}`,
      wasRedirectAlias: wasAlias,
    };
  }

  return {
    view: 'landing',
    canonicalPath: '/',
    wasRedirectAlias: rawPath !== '/',
  };
}

export function resolveSeoMetadata(
  parsed: ParsedRouteLocation,
  origin: string,
  language: 'en' | 'fr' | 'pt' | 'sw' | 'ar' = 'en',
  customOverrides?: {
    articleTitle?: string;
    articleDescription?: string;
    careerTitle?: string;
    careerDescription?: string;
    verifyBadgeId?: string;
  }
) {
  const entry = ROUTE_REGISTRY[parsed.view] || ROUTE_REGISTRY.landing;
  const canonicalUrl = `${origin.replace(/\/+$/, '')}${parsed.canonicalPath}`;

  let title =
    language === 'fr' && entry.titleFr
      ? entry.titleFr
      : language === 'pt' && entry.titlePt
        ? entry.titlePt
        : entry.title;

  let description =
    language === 'fr' && entry.descriptionFr
      ? entry.descriptionFr
      : language === 'pt' && entry.descriptionPt
        ? entry.descriptionPt
        : entry.description;

  let ogType: 'website' | 'article' = entry.ogType || 'website';

  if (parsed.view === 'article' && parsed.articleSlug) {
    const matchedArticle = ARTICLE_SEO_META.find((a) => a.slug === parsed.articleSlug);
    if (customOverrides?.articleTitle) {
      title = `${customOverrides.articleTitle.slice(0, 52)} | Vantage`;
    } else if (matchedArticle) {
      title = matchedArticle.title;
    }
    if (customOverrides?.articleDescription) {
      description = customOverrides.articleDescription.slice(0, 160);
    } else if (matchedArticle) {
      description = matchedArticle.description;
    }
    ogType = 'article';
  } else if (parsed.view === 'career_detail' && customOverrides?.careerTitle) {
    title = `${customOverrides.careerTitle} — Salary & AI Fit | Vantage`;
    if (customOverrides.careerDescription) {
      description = customOverrides.careerDescription.slice(0, 160);
    }
  } else if (parsed.view === 'verify_badge' && (customOverrides?.verifyBadgeId || parsed.verifyBadgeId)) {
    const badgeCode = customOverrides?.verifyBadgeId || parsed.verifyBadgeId;
    title = `Verify Credential ${badgeCode} | Vantage`;
  } else if (parsed.view === 'auth' && parsed.authMode === 'signup') {
    title = 'Create Free Vantage Account & Start Assessment | Vantage';
    description =
      'Register for Vantage to complete the 25-minute 2PL-IRT psychometric evaluation, unlock ISCO-08 career matches, or manage university cohorts.';
  }

  return {
    title,
    description,
    keywords: entry.keywords.join(', '),
    canonicalUrl,
    ogType,
    robots: entry.indexable
      ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      : 'noindex, follow',
    entry,
  };
}

export function getPublicSitemapEntries(): Array<{
  path: string;
  priority: number;
  changefreq: 'daily' | 'weekly' | 'monthly';
}> {
  const baseEntries = Object.values(ROUTE_REGISTRY)
    .filter((r) => r.indexable && r.view !== 'article' && r.view !== 'career_detail')
    .map((r) => ({
      path: r.path,
      priority: r.sitemapPriority,
      changefreq: r.changefreq,
    }));

  const articleEntries = ARTICLE_SEO_META.map((a) => ({
    path: `/research/${a.slug}`,
    priority: 0.85,
    changefreq: 'monthly' as const,
  }));

  return [
    ...baseEntries,
    { path: '/auth/signup', priority: 0.7, changefreq: 'monthly' },
    ...articleEntries,
  ];
}
