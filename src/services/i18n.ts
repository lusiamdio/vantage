/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Pan-African Multilingual Localization Service
 * Supports English (en), French (fr), Swahili (sw), Portuguese (pt), and Arabic (ar).
 */

export type SupportedLanguage = 'en' | 'fr' | 'sw' | 'pt' | 'ar';

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  flag: string;
  region: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🌍', region: 'Pan-African & International' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇨🇮', region: 'Afrique de l’Ouest et Centrale' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', flag: '🇰🇪', region: 'Jumuiya ya Afrika Mashariki' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇦🇴', region: 'Angola, Moçambique & Lusofonia' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇪🇬', region: 'شمال أفريقيا والمغرب العربي' },
];

export interface TranslationDictionary {
  tagline: string;
  heroTitle1: string;
  heroTitleHighlight: string;
  heroTitle2: string;
  heroSubtitle: string;
  getAssessedNow: string;
  institutionalDemo: string;
  compareCareers: string;
  searchPlaceholder: string;
  quickTestPrompt: string;
  profileEdit: string;
  settings: string;
  logout: string;
  commercialPlans: string;
  assessments: string;
  careers: string;
  roadmap: string;
  results: string;
  institutional: string;
  government: string;
  normGroup: string;
  allRightsReserved: string;
  commandKHint: string;
  signIn: string;
  createAccount: string;
  home: string;
  overview: string;
  institutionPortal: string;
  govPortal: string;
  institutionTitle: string;
  institutionSubtitle: string;
  govTitle: string;
  govSubtitle: string;
  assessedCandidates: string;
  verifiedOrganizations: string;
  indexedOccupations: string;
  privacyGovernance: string;
  startFullBattery: string;
  resumeSession: string;
  startFresh: string;
  submitAssessment: string;
  saveAndContinue: string;
  backLabel: string;
  exportCsv: string;
  printReport: string;
  inviteCandidates: string;
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationDictionary> = {
  en: {
    tagline: 'Understand your potential. Discover your direction. Build your future.',
    heroTitle1: 'Understand your potential.',
    heroTitleHighlight: 'Discover your direction.',
    heroTitle2: 'Build your future.',
    heroSubtitle: 'Stop guessing degrees, hires, and career moves. Vantage delivers scientifically calibrated psychometric evaluation, occupational matching, and workforce analytics in 25 minutes.',
    getAssessedNow: 'Get Assessed Now',
    institutionalDemo: 'Institutional & Enterprise Demo',
    compareCareers: 'Compare Careers',
    searchPlaceholder: 'Search careers, modules, or policies (Cmd+K)...',
    quickTestPrompt: 'Try 60-Second Micro-Assessment',
    profileEdit: 'Edit Profile & Calibration',
    settings: 'Settings & Data Export',
    logout: 'Log Out',
    commercialPlans: 'Commercial Plans',
    assessments: 'Psychometric Battery',
    careers: 'Occupational Matching',
    roadmap: 'Career Roadmap',
    results: 'My Dossier',
    institutional: 'Institutional Talent Console',
    government: 'National Workforce Intelligence',
    normGroup: 'Normative Reference Group',
    allRightsReserved: 'All rights reserved. Calibrated for Pan-African workforce development.',
    commandKHint: 'Quick Search',
    signIn: 'Sign In',
    createAccount: 'Create Account',
    home: 'Home',
    overview: 'Overview',
    institutionPortal: 'Institution Portal',
    govPortal: 'Ministry Telemetry',
    institutionTitle: 'Institutional Talent & Cohort Intelligence',
    institutionSubtitle: 'Aggregated psychometric benchmarking, cohort assessment tracking, and recruitment assessment campaigns.',
    govTitle: 'National Workforce & Skills-Gap Intelligence Console',
    govSubtitle: 'Real-time demographic psychometric mapping, regional talent supply/demand balancing, and evidence-based TVET/university curriculum intervention guidance.',
    assessedCandidates: 'Assessed Candidates',
    verifiedOrganizations: 'Verified Organizations',
    indexedOccupations: 'Indexed Occupations',
    privacyGovernance: 'Privacy & Ethics',
    startFullBattery: 'Launch Complete Battery (All 6 Modules)',
    resumeSession: 'Resume Saved Session',
    startFresh: 'Start Fresh Session',
    submitAssessment: 'Submit Assessment',
    saveAndContinue: 'Save & Continue',
    backLabel: 'Back',
    exportCsv: 'Export CSV',
    printReport: 'Download Official Report',
    inviteCandidates: 'Invite Cohort Candidates',
  },
  fr: {
    tagline: 'Comprenez votre potentiel. Découvrez votre voie. Bâtissez votre avenir.',
    heroTitle1: 'Comprenez votre potentiel.',
    heroTitleHighlight: 'Découvrez votre voie.',
    heroTitle2: 'Bâtissez votre avenir.',
    heroSubtitle: 'Ne devinez plus vos diplômes, recrutements et choix de carrière. Vantage offre une évaluation psychométrique scientifiquement étalonnée et des analyses du marché du travail en 25 minutes.',
    getAssessedNow: 'Commencer l’évaluation',
    institutionalDemo: 'Démonstration Institutionnelle',
    compareCareers: 'Comparer les métiers',
    searchPlaceholder: 'Rechercher métiers, modules ou chartes (Cmd+K)...',
    quickTestPrompt: 'Essai micro-évaluation 60s',
    profileEdit: 'Modifier mon profil',
    settings: 'Paramètres et export',
    logout: 'Se déconnecter',
    commercialPlans: 'Offres Commerciales',
    assessments: 'Batterie Psychométrique',
    careers: 'Moteur de Correspondance',
    roadmap: 'Feuille de Route',
    results: 'Mon Dossier',
    institutional: 'Console Universitaire & RH',
    government: 'Intelligence Nationale de l’Emploi',
    normGroup: 'Groupe Normatif de Référence',
    allRightsReserved: 'Tous droits réservés. Étalonné pour le développement des talents africains.',
    commandKHint: 'Recherche Rapide',
    signIn: 'Connexion',
    createAccount: 'Créer un compte',
    home: 'Accueil',
    overview: 'Aperçu',
    institutionPortal: 'Portail Institutionnel',
    govPortal: 'Télémétrie Ministérielle',
    institutionTitle: 'Intelligence Institutionnelle & Cohortes',
    institutionSubtitle: 'Benchmarking psychométrique agrégé, suivi des cohortes et campagnes d’évaluation de recrutement.',
    govTitle: 'Console Nationale d’Emploi & Déficits de Compétences',
    govSubtitle: 'Cartographie psychométrique démographique en temps réel, équilibre offre/demande régionale et réforme des programmes EFTP/universitaires.',
    assessedCandidates: 'Candidats Évalués',
    verifiedOrganizations: 'Organisations Vérifiées',
    indexedOccupations: 'Métiers Indexés',
    privacyGovernance: 'Éthique & Confidentialité',
    startFullBattery: 'Lancer la batterie complète (6 modules)',
    resumeSession: 'Reprendre la session sauvegardée',
    startFresh: 'Nouvelle session',
    submitAssessment: 'Soumettre l’évaluation',
    saveAndContinue: 'Enregistrer',
    backLabel: 'Retour',
    exportCsv: 'Exporter CSV',
    printReport: 'Télécharger le rapport officiel',
    inviteCandidates: 'Inviter des candidats',
  },
  sw: {
    tagline: 'Elewa uwezo wako. Tambua mwelekeo wako. Jenga mustakabali wako.',
    heroTitle1: 'Elewa uwezo wako.',
    heroTitleHighlight: 'Tambua mwelekeo wako.',
    heroTitle2: 'Jenga mustakabali wako.',
    heroSubtitle: 'Acha kubahatisha kuhusu masomo na taaluma. Vantage inakupa tathmini sahihi ya kisaikolojia, uwiano wa fani za kazi, na uchanganuzi wa soko la ajira kwa dakika 25.',
    getAssessedNow: 'Anza Tathmini Sasa',
    institutionalDemo: 'Onyesho la Taasisi na Vyuo',
    compareCareers: 'Linganisha Kazi',
    searchPlaceholder: 'Tafuta taaluma, moduli, au sera (Cmd+K)...',
    quickTestPrompt: 'Jaribu Mtihani wa Sekunde 60',
    profileEdit: 'Hariri Wasifu Wako',
    settings: 'Mipangilio na Data',
    logout: 'Ondoka',
    commercialPlans: 'Vifurushi vya Biashara',
    assessments: 'Vipimo vya Saikometriki',
    careers: 'Ulinganifu wa Kazi',
    roadmap: 'Ramani ya Taaluma',
    results: 'Matokeo Yangu',
    institutional: 'Dashibodi ya Vyuo & HR',
    government: 'Uchambuzi wa Nguvukazi ya Taifa',
    normGroup: 'Kundi Sanifu la Marejeleo',
    allRightsReserved: 'Haki zote zimehifadhiwa. Imeundwa kwa ajili ya maendeleo ya Afrika.',
    commandKHint: 'Tafuta Haraka',
    signIn: 'Ingia',
    createAccount: 'Fungua Akaunti',
    home: 'Nyumbani',
    overview: 'Muhtasari',
    institutionPortal: 'Tovuti ya Taasisi',
    govPortal: 'Takwimu za Wizara',
    institutionTitle: 'Uchambuzi wa Vipaji vya Taasisi',
    institutionSubtitle: 'Ulinganifu wa saikometriki, ufuatiliaji wa makundi ya wanafunzi na kampeni za ajira.',
    govTitle: 'Dashibodi ya Nguvukazi na Pengo la Ujuzi la Taifa',
    govSubtitle: 'Ramani ya saikometriki ya kijamii kwa wakati halisi, usawazishaji wa mahitaji ya ajira kikanda, na mageuzi ya mitaala ya VETA/vyuo.',
    assessedCandidates: 'Watahiniwa Waliopimwa',
    verifiedOrganizations: 'Taasisi Zilizothibitishwa',
    indexedOccupations: 'Taaluma Zilizosajiliwa',
    privacyGovernance: 'Faragha na Maadili',
    startFullBattery: 'Anza Vipimo Vyote (Moduli 6)',
    resumeSession: 'Endelea na Kikao Kilichohifadhiwa',
    startFresh: 'Anza Upya',
    submitAssessment: 'Wasilisha Tathmini',
    saveAndContinue: 'Hifadhi',
    backLabel: 'Rudi',
    exportCsv: 'Hamisha CSV',
    printReport: 'Pakua Ripoti Rasmi',
    inviteCandidates: 'Alika Watahiniwa',
  },
  pt: {
    tagline: 'Compreenda o seu potencial. Descubra a sua direção. Construa o seu futuro.',
    heroTitle1: 'Compreenda o seu potencial.',
    heroTitleHighlight: 'Descubra a sua direção.',
    heroTitle2: 'Construa o seu futuro.',
    heroSubtitle: 'Deixe de adivinhar licenciaturas, contratações e rumos profissionais. A Vantage oferece avaliação psicométrica calibrada e dados de empregabilidade em 25 minutos.',
    getAssessedNow: 'Iniciar Avaliação',
    institutionalDemo: 'Demonstração Institucional',
    compareCareers: 'Comparar Carreiras',
    searchPlaceholder: 'Pesquisar carreiras, módulos ou políticas (Cmd+K)...',
    quickTestPrompt: 'Experimentar Micro-Teste de 60s',
    profileEdit: 'Editar Perfil',
    settings: 'Definições e Exportação',
    logout: 'Terminar Sessão',
    commercialPlans: 'Planos Comerciais',
    assessments: 'Bateria Psicométrica',
    careers: 'Motor de Correspondência',
    roadmap: 'Roteiro de Carreira',
    results: 'O Meu Dossiê',
    institutional: 'Painel Institucional e RH',
    government: 'Inteligência Nacional de Emprego',
    normGroup: 'Grupo Normativo de Referência',
    allRightsReserved: 'Todos os direitos reservados. Calibrado para o desenvolvimento de talentos em África.',
    commandKHint: 'Pesquisa Rápida',
    signIn: 'Entrar',
    createAccount: 'Criar Conta',
    home: 'Início',
    overview: 'Visão Geral',
    institutionPortal: 'Portal Institucional',
    govPortal: 'Telemetria Ministerial',
    institutionTitle: 'Inteligência Institucional e Coortes',
    institutionSubtitle: 'Referenciação psicométrica agregada, acompanhamento de coortes e campanhas de recrutamento.',
    govTitle: 'Consola Nacional de Emprego e Défice de Competências',
    govSubtitle: 'Mapeamento psicométrico demográfico em tempo real, equilíbrio regional entre oferta e procura e reforma curricular universitária/TVET.',
    assessedCandidates: 'Candidatos Avaliados',
    verifiedOrganizations: 'Organizações Verificadas',
    indexedOccupations: 'Profissões Indexadas',
    privacyGovernance: 'Privacidade e Ética',
    startFullBattery: 'Iniciar Bateria Completa (6 Módulos)',
    resumeSession: 'Retomar Sessão Guardada',
    startFresh: 'Nova Sessão',
    submitAssessment: 'Submeter Avaliação',
    saveAndContinue: 'Guardar',
    backLabel: 'Voltar',
    exportCsv: 'Exportar CSV',
    printReport: 'Descarregar Relatório Oficial',
    inviteCandidates: 'Convidar Candidatos',
  },
  ar: {
    tagline: 'افهم إمكاناتك. اكتشف مسارك. ابنِ مستقبلك.',
    heroTitle1: 'افهم إمكاناتك.',
    heroTitleHighlight: 'اكتشف مسارك.',
    heroTitle2: 'ابنِ مستقبلك.',
    heroSubtitle: 'توقف عن التخمين في اختيار التخصصات أو التوظيف. توفر منصة فانتاج تقييمات سيكومترية علمية دقيقة ومطابقة وظيفية شاملة في 25 دقيقة فقط.',
    getAssessedNow: 'ابدأ التقييم الآن',
    institutionalDemo: 'عرض توضيحي للمؤسسات والشركات',
    compareCareers: 'مقارنة المهن والمسارات',
    searchPlaceholder: 'ابحث عن المهن والوحدات والسياسات (Cmd+K)...',
    quickTestPrompt: 'جرّب التقييم السريع في 60 ثانية',
    profileEdit: 'تعديل الملف الشخصي',
    settings: 'الإعدادات وتصدير البيانات',
    logout: 'تسجيل الخروج',
    commercialPlans: 'الخطط والاشتراكات',
    assessments: 'مصفوفة التقييم السيكومتري',
    careers: 'محرك المطابقة المهنية',
    roadmap: 'خارطة الطريق المهنية',
    results: 'ملفي السيكومتري',
    institutional: 'منصة الجامعات والموارد البشرية',
    government: 'ذكاء سوق العمل والتخطيط الوطني',
    normGroup: 'المجموعة المعيارية المرجعية',
    allRightsReserved: 'جميع الحقوق محفوظة. مُعاير لتنمية رأس المال البشري الأفريقي.',
    commandKHint: 'بحث سريع',
    signIn: 'تسجيل الدخول',
    createAccount: 'إنشاء حساب',
    home: 'الرئيسية',
    overview: 'نظرة عامة',
    institutionPortal: 'بوابة المؤسسات',
    govPortal: 'مؤشرات الوزارة',
    institutionTitle: 'ذكاء المواهب والمجموعات المؤسسية',
    institutionSubtitle: 'المقارنة المرجعية السيكومترية المجمعة، ومتابعة مجموعات الطلاب وحملات التوظيف.',
    govTitle: 'لوحة معلومات القوى العاملة الوطنية وفجوة المهارات',
    govSubtitle: 'تخطيط سيكومتري ديموغرافي فوري، وموازنة العرض والطلب الإقليمي، وتوجيه إصلاح المناهج الجامعية والتقنية.',
    assessedCandidates: 'المرشحون المُقيّمون',
    verifiedOrganizations: 'المؤسسات المعتمدة',
    indexedOccupations: 'المهن المفهرسة',
    privacyGovernance: 'الخصوصية والحوكمة',
    startFullBattery: 'بدء التقييم الكامل (6 وحدات)',
    resumeSession: 'استئناف الجلسة المحفوظة',
    startFresh: 'بدء جلسة جديدة',
    submitAssessment: 'إرسال التقييم',
    saveAndContinue: 'حفظ ومتابعة',
    backLabel: 'رجوع',
    exportCsv: 'تصدير CSV',
    printReport: 'تحميل التقرير الرسمي',
    inviteCandidates: 'دعوة المرشحين',
  },
};

export function getTranslator(lang: SupportedLanguage = 'en'): TranslationDictionary {
  return TRANSLATIONS[lang] || TRANSLATIONS.en;
}
