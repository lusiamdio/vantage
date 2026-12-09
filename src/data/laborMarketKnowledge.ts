/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Global & African Labor Market, Youth Unemployment, and AI Industrial Transformation Knowledge Base.
 * Grounded in 2025/2026 empirical benchmarks from ILO, African Development Bank (AfDB), World Bank, and WEF Future of Jobs.
 */

import { SupportedLanguage } from '../services/i18n';

export interface LocalizedLaborText {
  en: string;
  fr: string;
  pt: string;
  ar?: string;
  sw?: string;
}

export function getLocalizedLaborText(
  text: LocalizedLaborText,
  language: SupportedLanguage
): string {
  if (language === 'fr') return text.fr;
  if (language === 'pt') return text.pt;
  if (language === 'ar' && text.ar) return text.ar;
  if (language === 'sw' && text.sw) return text.sw;
  return text.en;
}

export interface RegionalYouthLaborBenchmark {
  countryCode: string;
  countryName: string;
  region: 'Southern Africa' | 'West Africa' | 'East Africa' | 'North Africa' | 'Central Africa';
  headlineYouthUnemploymentPct: number; // ILO 15-24 headline definition
  expandedYouthUnderemploymentPct: number; // Expanded NEET / discouraged + underemployed youth
  informalEmploymentPct: number;
  aiReadinessIndex: number; // 0-100 composite digital/AI ecosystem readiness
  annualYouthEntrantsApprox: string;
  highDemandCorridors: string[];
  strategicOpportunityNote: LocalizedLaborText;
}

export interface AiIndustrialSectorShift {
  id: string;
  sector: LocalizedLaborText;
  aiImpactProfile: 'High Augmentation Multiplier' | 'Hybrid Field + AI Telemetry' | 'Co-Pilot Restructuring' | 'Elevated Automation Exposure';
  automationExposurePct: number; // % of routine tasks automatable by 2030
  augmentationGrowthPct: number; // projected productivity / demand expansion with AI fluency
  africanDemandUrgency: 'Critical' | 'High' | 'Moderate';
  resilientHumanCapabilities: string[];
  keyGuidance: LocalizedLaborText;
}

export const GLOBAL_AFRICA_MACRO_BENCHMARKS = {
  referenceYear: '2025–2026',
  sources: 'ILO World Employment & Social Outlook, AfDB African Economic Outlook, WEF Future of Jobs 2025',
  global: {
    headlineUnemploymentPct: 5.0,
    youthUnemploymentPct: 13.0, // Ages 15-24
    youthNeetPct: 20.4,
    jobsTransformedByAi2030Pct: 22.0,
    coreReskillingRequiredPct: 39.0,
  },
  africa: {
    populationUnder25Pct: 60,
    annualYouthLaborEntrantsMillions: 11.5, // ~11-12M entering labor market yearly
    annualFormalJobsCreatedMillions: 3.2, // ~3-3.5M formal wage jobs created yearly
    annualFormalJobDeficitMillions: 8.3,
    headlineYouthUnemploymentPct: 11.8, // Narrow ILO definition
    expandedYouthUnemployedOrUnderemployedPct: 32.4, // Includes discouraged & underutilized youth
    informalWorkforcePct: 78.0, // Sub-Saharan informality share (~72-85%)
    youthNeetPct: 21.5,
  },
};

export const AFRICAN_YOUTH_LABOR_BENCHMARKS: RegionalYouthLaborBenchmark[] = [
  {
    countryCode: 'za',
    countryName: 'South Africa',
    region: 'Southern Africa',
    headlineYouthUnemploymentPct: 45.5,
    expandedYouthUnderemploymentPct: 59.7,
    informalEmploymentPct: 34.0,
    aiReadinessIndex: 68,
    annualYouthEntrantsApprox: '~1.1M entrants/yr',
    highDemandCorridors: ['Cloud & AI Engineering', 'Renewable Grid & BESS', 'Fintech & RegTech', 'BPO Digital Exports'],
    strategicOpportunityNote: {
      en: 'Acute youth unemployment contrasts with severe corporate shortages in cloud engineering, AI governance, and grid modernization.',
      fr: 'Le chômage aigu des jeunes contraste avec de fortes pénuries en ingénierie cloud, gouvernance IA et modernisation électrique.',
      pt: 'O elevado desemprego jovem contrasta com escassez aguda em engenharia cloud, governação de IA e modernização elétrica.',
    },
  },
  {
    countryCode: 'ng',
    countryName: 'Nigeria',
    region: 'West Africa',
    headlineYouthUnemploymentPct: 12.6,
    expandedYouthUnderemploymentPct: 42.5,
    informalEmploymentPct: 84.0,
    aiReadinessIndex: 61,
    annualYouthEntrantsApprox: '~3.5M entrants/yr',
    highDemandCorridors: ['Fintech & Payment Rails', 'Global Remote Software/AI', 'Agritech Value Chains', 'Solar Mini-Grids'],
    strategicOpportunityNote: {
      en: 'High informal absorption and massive youth cohort make cross-border remote digital engineering and fintech top formal-income accelerators.',
      fr: 'La forte informalité pousse les jeunes talents vers le génie logiciel à distance, la fintech et l’agritech exportatrice.',
      pt: 'A elevada informalidade e a grande coorte jovem tornam a engenharia remota global e a fintech motores prioritários de rendimento formal.',
    },
  },
  {
    countryCode: 'ke',
    countryName: 'Kenya',
    region: 'East Africa',
    headlineYouthUnemploymentPct: 13.8,
    expandedYouthUnderemploymentPct: 34.2,
    informalEmploymentPct: 81.0,
    aiReadinessIndex: 64,
    annualYouthEntrantsApprox: '~950k entrants/yr',
    highDemandCorridors: ['AI Data & Annotation QA', 'Mobile Fintech Architecture', 'Geothermal & Climate Tech', 'Health Informatics'],
    strategicOpportunityNote: {
      en: 'Nairobi leads East Africa in AI-assisted BPO, mobile-money engineering, and climate-smart agricultural logistics.',
      fr: 'Nairobi mène l’Afrique de l’Est dans l’externalisation assistée par IA, la fintech mobile et la logistique agro-climatique.',
      pt: 'Nairobi lidera a África Oriental em BPO assistido por IA, engenharia fintech móvel e logística agroclimática.',
    },
  },
  {
    countryCode: 'gh',
    countryName: 'Ghana',
    region: 'West Africa',
    headlineYouthUnemploymentPct: 14.7,
    expandedYouthUnderemploymentPct: 33.8,
    informalEmploymentPct: 77.0,
    aiReadinessIndex: 57,
    annualYouthEntrantsApprox: '~520k entrants/yr',
    highDemandCorridors: ['Shared Digital Services', 'Agri-Traceability Systems', 'Digital Banking Compliance', 'Health Analytics'],
    strategicOpportunityNote: {
      en: 'Accra anchors multilingual digital exports and commodity-traceability systems aligned with EU & AfCFTA standards.',
      fr: 'Accra ancre les exportations numériques multilingues et la traçabilité des matières premières alignée sur l’AfCFTA.',
      pt: 'Acra consolida exportações digitais multilingues e rastreabilidade agroindustrial alinhada à AfCFTA.',
    },
  },
  {
    countryCode: 'eg',
    countryName: 'Egypt',
    region: 'North Africa',
    headlineYouthUnemploymentPct: 16.8,
    expandedYouthUnderemploymentPct: 29.4,
    informalEmploymentPct: 62.0,
    aiReadinessIndex: 66,
    annualYouthEntrantsApprox: '~1.4M entrants/yr',
    highDemandCorridors: ['Applied AI & Embedded Systems', 'Green Hydrogen & Suez Logistics', 'Global Tech Outsourcing', 'FinTech Engineering'],
    strategicOpportunityNote: {
      en: 'Large STEM graduate output fuels global R&D outsourcing hubs and AI-enabled industrial logistics across MENA and Europe.',
      fr: 'Un vaste vivier de diplômés STEM alimente les pôles mondiaux de R&D et la logistique industrielle pilotée par IA.',
      pt: 'Elevada formação STEM impulsiona polos globais de I&D e logística industrial suportada por IA.',
    },
  },
  {
    countryCode: 'ma',
    countryName: 'Morocco',
    region: 'North Africa',
    headlineYouthUnemploymentPct: 31.8,
    expandedYouthUnderemploymentPct: 39.5,
    informalEmploymentPct: 58.0,
    aiReadinessIndex: 63,
    annualYouthEntrantsApprox: '~480k entrants/yr',
    highDemandCorridors: ['EV & Aerospace Automation', 'Nearshore Cloud & AI', 'Solar/Wind Industrial Ops', 'Port & Maritime Analytics'],
    strategicOpportunityNote: {
      en: 'Urban graduate unemployment pressures elevate EV automation, aerospace engineering, and French/English nearshore AI delivery.',
      fr: 'La pression sur l’emploi des diplômés urbains valorise l’automatisation automobile/aéronautique et l’offshoring IA francophone.',
      pt: 'A pressão urbana sobre diplomados valoriza a automação automóvel/aeroespacial e centros nearshore de IA.',
    },
  },
  {
    countryCode: 'rw',
    countryName: 'Rwanda',
    region: 'East Africa',
    headlineYouthUnemploymentPct: 16.5,
    expandedYouthUnderemploymentPct: 27.0,
    informalEmploymentPct: 74.0,
    aiReadinessIndex: 60,
    annualYouthEntrantsApprox: '~240k entrants/yr',
    highDemandCorridors: ['GovTech & Civic AI', 'Autonomous Drone Logistics', 'Regional Fintech Hub', 'Climate-Resilient AgriTech'],
    strategicOpportunityNote: {
      en: 'Kigali serves as a continental sandbox for AI governance, autonomous medical logistics, and public-sector digitization.',
      fr: 'Kigali agit comme laboratoire continental pour la gouvernance IA, la logistique médicale autonome et la GovTech.',
      pt: 'Kigali atua como polo continental para governação de IA, logística autónoma de saúde e digitalização pública.',
    },
  },
  {
    countryCode: 'ci',
    countryName: 'Côte d’Ivoire',
    region: 'West Africa',
    headlineYouthUnemploymentPct: 9.8,
    expandedYouthUnderemploymentPct: 34.0,
    informalEmploymentPct: 79.0,
    aiReadinessIndex: 53,
    annualYouthEntrantsApprox: '~460k entrants/yr',
    highDemandCorridors: ['WAEMU Digital Banking', 'Smart Cocoa & Cold-Chain', 'Port Infrastructure Automation', 'Francophone Cloud Ops'],
    strategicOpportunityNote: {
      en: 'Rapid GDP expansion drives urgent TVET demand in agro-industrial digitization, port logistics, and Francophone fintech.',
      fr: 'La croissance soutenue crée une forte demande en EFTP pour la numérisation agro-industrielle, portuaire et fintech UEMOA.',
      pt: 'O crescimento económico impulsiona a procura de EFTP em digitalização agroindustrial, logística portuária e fintech UEMOA.',
    },
  },
  {
    countryCode: 'sn',
    countryName: 'Senegal',
    region: 'West Africa',
    headlineYouthUnemploymentPct: 18.5,
    expandedYouthUnderemploymentPct: 36.4,
    informalEmploymentPct: 80.0,
    aiReadinessIndex: 54,
    annualYouthEntrantsApprox: '~310k entrants/yr',
    highDemandCorridors: ['Francophone AI & BPO', 'Energy Transition Engineering', 'Agri-Supply Analytics', 'E-Commerce Logistics'],
    strategicOpportunityNote: {
      en: 'Dakar’s digital technopoles bridge Francophone international remote contracts and domestic energy-transition engineering.',
      fr: 'Les technopoles de Dakar relient les contrats numériques francophones internationaux et l’ingénierie énergétique locale.',
      pt: 'Os polos digitais de Dacar ligam contratos remotos francófonos e engenharia local de transição energética.',
    },
  },
  {
    countryCode: 'ao',
    countryName: 'Angola',
    region: 'Southern Africa',
    headlineYouthUnemploymentPct: 38.2,
    expandedYouthUnderemploymentPct: 49.0,
    informalEmploymentPct: 76.0,
    aiReadinessIndex: 48,
    annualYouthEntrantsApprox: '~540k entrants/yr',
    highDemandCorridors: ['Lobito Corridor Logistics', 'Digital Banking Modernization', 'Industrial Grid & Water Tech', 'Lusophone Tech Delivery'],
    strategicOpportunityNote: {
      en: 'Economic diversification along the Lobito Corridor and Lusophone digital banking create urgent openings for technical & AI-literate youth.',
      fr: 'La diversification autour du corridor de Lobito et la banque numérique lusophone ouvrent des débouchés techniques majeurs.',
      pt: 'A diversificação no Corredor do Lobito e a modernização bancária lusófona criam procura urgente por jovens com literacia digital e de IA.',
    },
  },
];

export const AI_INDUSTRIAL_SECTOR_SHIFTS: AiIndustrialSectorShift[] = [
  {
    id: 'ai_software_data',
    sector: {
      en: 'AI-Augmented Software, Data & Fintech',
      fr: 'Logiciel Augmenté par IA, Données & Fintech',
      pt: 'Software Aumentado por IA, Dados e Fintech',
    },
    aiImpactProfile: 'High Augmentation Multiplier',
    automationExposurePct: 28,
    augmentationGrowthPct: 68,
    africanDemandUrgency: 'Critical',
    resilientHumanCapabilities: ['System Architecture', 'Algorithmic Auditing & Verification', 'Fintech Compliance & Product Sense'],
    keyGuidance: {
      en: 'Routine syntax is increasingly automated; high value shifts to system design, AI output verification, security, and cross-border remote product engineering.',
      fr: 'La syntaxe routinière s’automatise ; la valeur se déplace vers l’architecture système, l’audit des modèles IA, la sécurité et l’ingénierie produit.',
      pt: 'A sintaxe rotineira é automatizada; o alto valor concentra-se em arquitetura de sistemas, verificação de modelos de IA, segurança e engenharia de produto.',
    },
  },
  {
    id: 'clean_energy_agritech',
    sector: {
      en: 'Clean Energy Grids & Climate-Smart AgriTech',
      fr: 'Réseaux d’Énergie Propre & AgriTech Climatique',
      pt: 'Redes de Energia Limpa e AgriTech Climática',
    },
    aiImpactProfile: 'Hybrid Field + AI Telemetry',
    automationExposurePct: 16,
    augmentationGrowthPct: 54,
    africanDemandUrgency: 'Critical',
    resilientHumanCapabilities: ['Physical Grid Diagnostics', 'IoT/AI Yield Telemetry', 'Rural Cooperative Leadership'],
    keyGuidance: {
      en: 'Physical engineering anchored in solar micro-grids and cold-chain agriculture is highly resilient to automation and accelerated by AI predictive maintenance.',
      fr: 'L’ingénierie des micro-réseaux solaires et chaînes du froid résiste fortement à l’automatisation tout en bénéficiant de la maintenance prédictive IA.',
      pt: 'A engenharia de microrredes solares e cadeias de frio é altamente resiliente à automação e potenciada por manutenção preditiva com IA.',
    },
  },
  {
    id: 'health_bioscience',
    sector: {
      en: 'Digital Health, Diagnostics & Human Services',
      fr: 'Santé Numérique, Diagnostics & Services Humains',
      pt: 'Saúde Digital, Diagnósticos e Serviços Humanos',
    },
    aiImpactProfile: 'Hybrid Field + AI Telemetry',
    automationExposurePct: 19,
    augmentationGrowthPct: 49,
    africanDemandUrgency: 'High',
    resilientHumanCapabilities: ['Clinical Empathy & Trust', 'Biomedical Informatics', 'Public Health Decision Governance'],
    keyGuidance: {
      en: 'AI accelerates triage and epidemiological modeling while amplifying demand for high-EQ clinicians, health-data analysts, and community leaders.',
      fr: 'L’IA accélère le triage et la veille épidémiologique tout en renforçant le besoin de profils à haute intelligence émotionnelle et analystes santé.',
      pt: 'A IA acelera a triagem e modelagem epidemiológica, ampliando a procura por profissionais com elevada empatia e analistas de dados clínicos.',
    },
  },
  {
    id: 'trade_logistics',
    sector: {
      en: 'AfCFTA Logistics, Supply Chain & Operations',
      fr: 'Logistique AfCFTA, Chaîne d’Approvisionnement & Opérations',
      pt: 'Logística AfCFTA, Cadeia de Abastecimento e Operações',
    },
    aiImpactProfile: 'Co-Pilot Restructuring',
    automationExposurePct: 41,
    augmentationGrowthPct: 37,
    africanDemandUrgency: 'High',
    resilientHumanCapabilities: ['Cross-Border Customs Strategy', 'AI Route & Inventory Orchestration', 'Vendor Negotiation'],
    keyGuidance: {
      en: 'Manual tracking gives way to AI-orchestrated demand forecasting; professionals combining supply-chain grit with analytics lead productivity.',
      fr: 'Le suivi manuel laisse place à la prévision de demande assistée par IA ; les profils alliant rigueur logistique et analytique dominent.',
      pt: 'O controlo manual dá lugar à previsão de procura assistida por IA; profissionais que combinam rigor operacional e analítica lideram.',
    },
  },
  {
    id: 'routine_clerical',
    sector: {
      en: 'Routine Clerical, Data Entry & Legacy Admin',
      fr: 'Bureautique Routinière, Saisie & Administration Classique',
      pt: 'Administrativo Rotineiro, Digitação e Gestão Clássica',
    },
    aiImpactProfile: 'Elevated Automation Exposure',
    automationExposurePct: 67,
    augmentationGrowthPct: -18,
    africanDemandUrgency: 'Moderate',
    resilientHumanCapabilities: ['AI Workflow Supervision', 'Stakeholder Diplomacy', 'Exception & Compliance Auditing'],
    keyGuidance: {
      en: 'High displacement pressure from generative AI and RPA; candidates must bridge quickly into AI-assisted operations, compliance QA, or client advisory.',
      fr: 'Forte exposition à l’automatisation par l’IA générative ; transition rapide recommandée vers la supervision de flux IA, l’audit ou le conseil.',
      pt: 'Forte pressão de substituição por IA generativa; recomenda-se transição rápida para supervisão de fluxos com IA, auditoria ou consultoria.',
    },
  },
];

/**
 * Generates an authoritative, concise macroeconomic & AI-industrial grounding string
 * for server-side Gemini & OpenAI prompts.
 */
export function buildLaborMarketGroundingPrompt(): string {
  return `GLOBAL & AFRICAN LABOR MARKET + AI INDUSTRIAL CONTEXT (2025-2026 BENCHMARKS):
1. Global Landscape (ILO & WEF Future of Jobs 2025): Global youth unemployment is ~13.0% (~20.4% NEET). ~22% of global formal jobs are undergoing structural transformation by 2030 driven by Artificial Intelligence, automation, and the green transition. Top surging skills are Analytical Thinking, AI & Big Data Fluency, Technological Literacy, Creative Thinking, Resilience/Agility, and Leadership & Social Influence.
2. African Youth Demographic & Employment Reality (AfDB, AU Agenda 2063, ILO): ~60% of Africa's population is under 25. Roughly 11.5 million young Africans enter the labor force annually, while African economies currently create ~3.2 million formal wage jobs per year — leaving an annual formal absorption deficit of >8M youth and driving ~78% informal-sector employment and high underemployment (~32.4% expanded continental youth underutilization; country youth unemployment rates range sharply from South Africa ~45.5% [59.7% expanded], Angola ~38.2%, and Morocco ~31.8% urban, to Nigeria ~42.5% expanded/informal, Kenya ~13.8%, Ghana ~14.7%, Egypt ~16.8%, Rwanda ~16.5%, Senegal ~18.5%, and Côte d'Ivoire ~9.8% formal / 79% informal).
3. Strategic AI Industrial Imperative: Artificial Intelligence rapidly automates routine clerical coding boilerplate and repetitive administration (~67% task exposure), while dramatically multiplying productivity and earnings for candidates who combine cognitive adaptability, critical verification of AI outputs ("human-in-the-loop"), digital/cloud fluency, and high Emotional & Social Intelligence (EQ). For African youth, AI-augmented capabilities unlock both domestic formal-sector deficits (fintech, agritech cold-chain, renewable micro-grids, health informatics, AfCFTA logistics) and borderless global remote engineering/data work.`;
}
