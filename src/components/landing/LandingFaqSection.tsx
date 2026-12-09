/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Landing FAQ Section
 * Dedicated interactive FAQ covering privacy, psychometric validity, and career matching methodology.
 */

import React, { useState } from 'react';
import { useI18n } from '../../services/i18nContext';

interface FaqItem {
  id: string;
  category: 'privacy' | 'validity' | 'matching' | 'enterprise';
  question: string;
  answer: string;
  highlight?: string;
}

interface LandingFaqSectionProps {
  onNavigate?: (view: string) => void;
}

export const LandingFaqSection: React.FC<LandingFaqSectionProps> = ({ onNavigate }) => {
  const { tr } = useI18n();
  const [activeCategory, setActiveCategory] = useState<'all' | 'privacy' | 'validity' | 'matching' | 'enterprise'>('all');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq_1');

  const faqData: FaqItem[] = [
    {
      id: 'faq_1',
      category: 'privacy',
      question: tr(
        'How is candidate psychometric data protected under POPIA, NDPA, and Kenyan data privacy laws?',
        'Comment les données psychométriques des candidats sont-elles protégées selon le POPIA, la NDPA et la loi kényane ?',
        'Como são protegidos os dados psicométricos ao abrigo da POPIA, NDPA e das leis de proteção de dados?'
      ),
      answer: tr(
        'Psychometric and cognitive assessment records are treated as special personal information. Vantage enforces cryptographic AES-256 encryption at rest and strict TLS 1.3 in transit. Under South Africa’s POPIA (Section 11), Nigeria’s NDPA 2023, Kenya’s Data Protection Act 2019, and the EU GDPR, data is processed solely under explicit affirmative consent. We maintain an unconditional zero-commercial-selling policy: your personal evaluation is never sold, brokered, or used to train third-party advertising models.',
        'Les dossiers psychométriques et cognitifs sont traités comme des données personnelles sensibles. Vantage applique un chiffrement AES-256 au repos et TLS 1.3 en transit. Conformément au POPIA (Section 11), à la NDPA 2023, au Data Protection Act kényan et au RGPD, les données sont traitées uniquement avec consentement explicite et ne sont jamais vendues ni exploitées commercialement.',
        'Os registos psicométricos e cognitivos são tratados como dados pessoais especiais. A Vantage aplica encriptação AES-256 em repouso e TLS 1.3 em trânsito. Em conformidade com a POPIA, NDPA 2023, DPA do Quénia e RGPD, os dados são tratados apenas mediante consentimento explícito e nunca são comercializados.'
      ),
      highlight: tr(
        'POPIA & NDPA compliant with encrypted data sovereignty and zero commercial selling.',
        'Conformité POPIA & NDPA avec souveraineté chiffrée et zéro revente commerciale.',
        'Conformidade POPIA e NDPA com soberania encriptada e zero venda comercial.'
      ),
    },
    {
      id: 'faq_2',
      category: 'privacy',
      question: tr(
        'Will my current employer, university, or third-party recruiters see my individual scores without permission?',
        'Mon employeur, mon université ou des recruteurs tiers verront-ils mes scores individuels sans mon accord ?',
        'O meu empregador, universidade ou recrutadores terceiros verão as minhas pontuações individuais sem permissão?'
      ),
      answer: tr(
        'Absolutely not. Individual Career Pass assessments are 100% confidential and private to you. In institutional university settings or corporate recruitment campaigns, employers only see candidates who specifically apply to a designated campaign with explicit authorization. Furthermore, institutional dashboards strictly enforce an aggregation threshold (N ≥ 15) to guarantee individual youth anonymity in reporting.',
        'Jamais. Les bilans individuels Career Pass sont strictement confidentiels. Dans le cadre des campagnes universitaires ou d’entreprise, seuls les candidats ayant explicitement postulé avec autorisation sont visibles. Les tableaux de bord institutionnels appliquent un seuil minimal d’agrégation (N ≥ 15) pour garantir l’anonymat.',
        'Nunca. As avaliações individuais são 100% confidenciais e privadas. Em campanhas universitárias ou empresariais, apenas candidatos que se inscrevam explicitamente com autorização ficam visíveis. Os painéis institucionais aplicam ainda um limiar mínimo de agregação (N ≥ 15) para preservar o anonimato.'
      ),
      highlight: tr(
        'Strict confidentiality: results are never disclosed without your prior affirmative authorization.',
        'Confidentialité stricte : aucun résultat n’est divulgué sans autorisation explicite préalable.',
        'Confidencialidade estrita: nenhum resultado é divulgado sem autorização prévia explícita.'
      ),
    },
    {
      id: 'faq_3',
      category: 'privacy',
      question: tr(
        'Can I exercise my statutory Right to Explanation and Right to Erasure (data purging)?',
        'Puis-je exercer mon droit légal à l’explication et mon droit à l’effacement (suppression des données) ?',
        'Posso exercer o meu direito legal à explicação e o direito ao apagamento dos dados?'
      ),
      answer: tr(
        'Yes. In accordance with GDPR Article 17/22, POPIA Section 24, and NDPA regulations, candidates can request instant machine-readable JSON data exports, full mathematical explanations of recommendation criteria, or permanent cryptographic purging of their entire psychometric record directly from the platform settings or via privacy@vantage-talent.org.',
        'Oui. Conformément aux articles 17/22 du RGPD, à la section 24 du POPIA et à la NDPA, vous pouvez exporter vos données au format JSON, consulter les critères mathématiques de recommandation ou demander l’effacement cryptographique permanent depuis les paramètres ou privacy@vantage-talent.org.',
        'Sim. Nos termos dos artigos 17 e 22 do RGPD, Secção 24 da POPIA e normas NDPA, os candidatos podem exportar dados JSON, consultar explicações matemáticas das recomendações ou solicitar o apagamento definitivo nas definições ou via privacy@vantage-talent.org.'
      ),
    },
    {
      id: 'faq_4',
      category: 'validity',
      question: tr(
        'How can a 25-minute assessment be as scientifically valid as traditional 3-to-4 hour tests?',
        'Comment une évaluation de 25 minutes peut-elle être aussi valide scientifiquement que des tests de 3 à 4 heures ?',
        'Como pode uma avaliação de 25 minutos ser tão válida cientificamente quanto testes tradicionais de 3 a 4 horas?'
      ),
      answer: tr(
        'Legacy corporate testing relied on Classical Test Theory (CTT) item-summation, which required excessive questions to achieve statistical reliability but caused severe cognitive fatigue and random straightlining after 40 minutes. Vantage utilizes modern 2-Parameter Logistic (2PL) Item Response Theory (IRT). By selecting items with maximized discrimination parameters (a) and calibrated difficulty thresholds (b), our 25-minute battery achieves internal consistency reliability of Cronbach’s α = 0.86 to 0.91—matching or exceeding 3-hour tests without test fatigue.',
        'Les tests traditionnels reposaient sur une simple sommation d’items générant une fatigue cognitive sévère après 40 minutes. Vantage utilise la théorie de réponse aux items logistique à 2 paramètres (TRI 2PL), sélectionnant des items à forte discrimination (a) et difficulté calibrée (b) pour atteindre une fiabilité α de Cronbach de 0,86 à 0,91 en 25 minutes.',
        'Os testes clássicos acumulavam questões excessivas que causavam fadiga cognitiva após 40 minutos. A Vantage aplica a Teoria de Resposta ao Item logística de 2 parâmetros (TRI 2PL), selecionando itens de elevada discriminação (a) e dificuldade calibrada (b) para alcançar α de Cronbach entre 0,86 e 0,91 em 25 minutos.'
      ),
      highlight: tr(
        '2PL Item Response Theory delivers Cronbach’s α > 0.85 without testing exhaustion.',
        'La TRI 2PL garantit un α de Cronbach > 0,85 sans épuisement cognitif.',
        'A TRI 2PL garante α de Cronbach > 0,85 sem exaustão cognitiva.'
      ),
    },
    {
      id: 'faq_5',
      category: 'validity',
      question: tr(
        'What are Sten scores (1 to 10) and how are they calibrated to African demographic norms?',
        'Que sont les scores Sten (1 à 10) et comment sont-ils étalonnés aux normes démographiques africaines ?',
        'O que são pontuações Sten (1 a 10) e como são calibradas para normas demográficas africanas?'
      ),
      answer: tr(
        'Standard Ten (Sten) scores divide a normal distribution into 10 standard units with a mean of 5.5 and a standard deviation of 2.0. Unlike raw test scores, Sten scores are non-stigmatizing and relative to representative normative groups. Vantage norm tables are specifically calibrated against Pan-African tertiary, secondary, and early-career cohorts across Anglophone, Francophone, and Swahili-speaking demographics, avoiding Western cultural bias.',
        'Les scores Sten (Standard Ten) répartissent une distribution normale en 10 unités standards (moyenne 5,5 ; écart-type 2,0). Ils situent le profil de manière non stigmatisante par rapport à des groupes normatifs panafricains anglophones, francophones et swahiliphones.',
        'As pontuações Sten (Standard Ten) dividem uma distribuição normal em 10 unidades padrão (média 5,5 e desvio-padrão 2,0). As tabelas normativas da Vantage são calibradas para coortes africanas anglófonas, francófonas, lusófonas e suailis, evitando enviesamentos culturais externos.'
      ),
    },
    {
      id: 'faq_6',
      category: 'validity',
      question: tr(
        'How does Vantage eliminate cultural, linguistic, and gender bias in question batteries?',
        'Comment Vantage élimine-t-il les biais culturels, linguistiques et de genre dans ses batteries ?',
        'Como elimina a Vantage enviesamentos culturais, linguísticos e de género nas baterias de questões?'
      ),
      answer: tr(
        'We execute automated Differential Item Functioning (DIF) audits utilizing the Mantel-Haenszel Delta statistic and Multi-Group Confirmatory Factor Analysis (MGCFA). Items exhibiting differential probability of endorsement across linguistic or gender subgroups of identical underlying aptitude (MH Delta > 1.5) are automatically quarantined from scoring algorithms pending expert psychometric panel review.',
        'Nous exécutons des audits automatisés de fonctionnement différentiel des items (DIF) selon le Delta de Mantel-Haenszel et l’analyse factorielle confirmatoire multigroupe. Tout item dépassant le seuil (Delta MH > 1,5) est automatiquement mis en quarantaine pour révision scientifique.',
        'Executamos auditorias automáticas de Funcionamento Diferencial do Item (DIF) com a estatística Delta de Mantel-Haenszel e Análise Fatorial Confirmatória Multigrupo. Qualquer item com Delta MH > 1,5 é colocado em quarentena automática para revisão especializada.'
      ),
      highlight: tr(
        'Continuous statistical DIF monitoring ensures absolute measurement invariance.',
        'Le suivi statistique continu du DIF garantit une stricte invariance de mesure.',
        'A monitorização estatística contínua de DIF garante invariância de medição rigorosa.'
      ),
    },
    {
      id: 'faq_7',
      category: 'matching',
      question: tr(
        'How does the Occupational Matching Engine calculate congruence percentages?',
        'Comment le moteur d’appariement professionnel calcule-t-il les pourcentages de congruence ?',
        'Como calcula o Motor de Alinhamento Ocupacional as percentagens de congruência?'
      ),
      answer: tr(
        'Our engine applies a multi-attribute utility calculation combining: (1) Holland RIASEC hexagonal distance calculus across the vocational circumplex, (2) Five-Factor Euclidean disposition vector fitting, (3) GCAT cognitive fluid reasoning complexity floors, and (4) Real-time labor market growth tiers. This produces an explainable congruence percentage with traceable psychometric evidence.',
        'Notre moteur combine quatre calculs traçables : (1) distance hexagonale Holland RIASEC, (2) adéquation vectorielle des cinq facteurs, (3) seuils cognitifs GCAT et (4) dynamique de croissance sectorielle en temps réel.',
        'O nosso motor combina quatro cálculos rastreáveis: (1) distância hexagonal RIASEC de Holland, (2) ajuste vetorial dos Cinco Fatores, (3) patamares cognitivos GCAT e (4) procura setorial em tempo real.'
      ),
      highlight: tr(
        'Multi-attribute mathematical congruence replacing opaque black-box algorithms.',
        'Une congruence mathématique multi-attributs qui remplace les boîtes noires opaques.',
        'Congruência matemática multiatributo transparente em vez de algoritmos caixa-preta.'
      ),
    },
    {
      id: 'faq_8',
      category: 'matching',
      question: tr(
        'Where do the salary ranges and regional economic demand figures originate?',
        'D’où proviennent les fourchettes salariales et les indicateurs de demande économique régionale ?',
        'Qual é a origem das faixas salariais e dos indicadores regionais de procura económica?'
      ),
      answer: tr(
        'All occupations are standardized under the International Standard Classification of Occupations (ISCO-08). Compensation benchmarks are calibrated to local enterprise and multinational wage indices across four primary currencies: South African Rand (ZAR), Kenyan Shillings (KES), Nigerian Naira (NGN), and US Dollars (USD). Labor demand tiers are updated dynamically as verified records are published.',
        'Tous les métiers suivent la classification internationale CITP-08 (ISCO-08). Les fourchettes salariales sont calibrées sur les indices locaux et multinationaux en ZAR, KES, NGN et USD, avec mise à jour dynamique selon les publications vérifiées.',
        'Todas as profissões seguem a classificação internacional ISCO-08. As referências salariais são calibradas para índices locais e multinacionais em ZAR, KES, NGN e USD, atualizados dinamicamente conforme os registos verificados.'
      ),
    },
    {
      id: 'faq_9',
      category: 'enterprise',
      question: tr(
        'How do universities and enterprise HR teams deploy Vantage at scale?',
        'Comment les universités et équipes RH déploient-elles Vantage à grande échelle ?',
        'Como implementam universidades e equipas de RH empresariais a Vantage em grande escala?'
      ),
      answer: tr(
        'Universities and corporate HR deploy the Institutional Talent Console to dispatch bulk candidate campaigns with customized cut-off Sten requirements, analyze departmental skill gaps, and integrate directly with Learning Management Systems (Moodle, Canvas, Blackboard via LTI 1.3) or HRIS platforms.',
        'Les universités et directions RH utilisent la console institutionnelle pour lancer des campagnes groupées avec seuils Sten personnalisés, analyser les déficits par département et s’intégrer aux LMS (Moodle, Canvas, Blackboard via LTI 1.3) ou SIRH.',
        'Universidades e equipas de RH utilizam a Consola Institucional para lançar campanhas em massa com limiares Sten personalizados, analisar lacunas departamentais e integrar via LTI 1.3 com LMS (Moodle, Canvas, Blackboard) ou HRIS.'
      ),
      highlight: tr(
        'Native LMS/HRIS integrations and bulk testing campaigns with custom cut-off gates.',
        'Intégrations natives LMS/SIRH et campagnes groupées avec seuils de sélection personnalisés.',
        'Integrações nativas LMS/HRIS e campanhas em massa com critérios de corte personalizados.'
      ),
    },
    {
      id: 'faq_10',
      category: 'enterprise',
      question: tr(
        'Can government ministries and national TVET authorities deploy sovereign instances?',
        'Les ministères et agences nationales EFTP peuvent-ils déployer des instances souveraines ?',
        'Os ministérios e autoridades nacionais de ensino técnico podem implementar instâncias soberanas?'
      ),
      answer: tr(
        'Yes. Under B2G National Deployment Agreements, Vantage provides in-country sovereign cloud hosting or air-gapped on-premise installations to satisfy national state security and data localization laws.',
        'Oui. Dans le cadre d’accords nationaux B2G, Vantage propose un hébergement cloud souverain dans le pays ou une installation isolée sur site conforme aux exigences nationales de localisation des données.',
        'Sim. Ao abrigo de acordos nacionais B2G, a Vantage disponibiliza alojamento cloud soberano no país ou instalações on-premise isoladas em conformidade com as leis locais de soberania de dados.'
      ),
    },
  ];

  const filteredFaqs = faqData.filter((item) => {
    if (activeCategory === 'all') return true;
    return item.category === activeCategory;
  });

  const toggleFaq = (id: string) => {
    setOpenFaqId(openFaqId === id ? null : id);
  };

  return (
    <section className="px-6 sm:px-10 w-full text-left space-y-10">
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          {tr('Frequently Asked Questions', 'Foire Aux Questions', 'Perguntas Frequentes')}
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          {tr(
            'Everything you need to know about our psychometric test theory, data privacy protections under African statutory law, and career matching algorithms.',
            'Tout savoir sur notre théorie psychométrique, la protection des données sous les cadres légaux africains et nos algorithmes d’appariement.',
            'Tudo o que precisa saber sobre a nossa teoria psicométrica, proteção legal de dados em África e algoritmos de alinhamento profissional.'
          )}
        </p>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
          {[
            { id: 'all', label: tr('All Questions', 'Toutes les questions', 'Todas as Perguntas') },
            { id: 'privacy', label: tr('Privacy & Sovereignty', 'Confidentialité & Souveraineté', 'Privacidade e Soberania') },
            { id: 'validity', label: tr('Psychometric Science', 'Science Psychométrique', 'Ciência Psicométrica') },
            { id: 'matching', label: tr('Career Matching', 'Appariement Métiers', 'Alinhamento de Carreiras') },
            { id: 'enterprise', label: tr('Institutions & Gov', 'Institutions & État', 'Instituições e Governo') },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id as 'all' | 'privacy' | 'validity' | 'matching' | 'enterprise')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors ${
                activeCategory === cat.id
                  ? 'bg-teal-400 text-slate-950 shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Accordion List */}
      <div className="w-full space-y-4 max-w-5xl mx-auto">
        {filteredFaqs.map((faq) => {
          const isOpen = openFaqId === faq.id;
          return (
            <div
              key={faq.id}
              className={`rounded-2xl transition-colors ${
                isOpen ? 'bg-slate-900' : 'bg-slate-900/60 hover:bg-slate-900/80'
              } p-6`}
            >
              <button
                onClick={() => toggleFaq(faq.id)}
                className="w-full flex items-start justify-between gap-4 text-left focus:outline-none"
                aria-expanded={isOpen}
              >
                <div className="space-y-1 pr-4">
                  <span className="text-[10px] font-mono uppercase text-teal-400 block tracking-wider">
                    {faq.category === 'privacy' && tr('Data Protection & Law', 'Protection des Données & Droit', 'Proteção de Dados e Lei')}
                    {faq.category === 'validity' && tr('Psychometric Measurement', 'Mesure Psychométrique', 'Medição Psicométrica')}
                    {faq.category === 'matching' && tr('Matching Algorithms', 'Algorithmes d’Appariement', 'Algoritmos de Alinhamento')}
                    {faq.category === 'enterprise' && tr('Enterprise & Public Sector', 'Entreprises & Secteur Public', 'Empresas e Setor Público')}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                    {faq.question}
                  </h3>
                </div>

                <div
                  className={`w-7 h-7 rounded-lg bg-slate-950 flex items-center justify-center text-slate-400 shrink-0 transition-transform duration-300 ${
                    isOpen ? 'rotate-180 text-teal-400' : ''
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>

              {isOpen && (
                <div className="pt-4 mt-4 border-none text-xs sm:text-sm text-slate-300 leading-relaxed space-y-3">
                  <p>{faq.answer}</p>
                  {faq.highlight && (
                    <div className="p-3 bg-slate-950/70 rounded-xl text-teal-300 text-xs font-medium">
                      💡 {faq.highlight}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Helpful links strip */}
      <div className="p-6 bg-slate-900/40 rounded-2xl max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <span>
          {tr(
            'Still have statutory or technical questions?',
            'D’autres questions réglementaires ou techniques ?',
            'Ainda tem questões regulamentares ou técnicas?'
          )}
        </span>
        <div className="flex items-center gap-4">
          {onNavigate && (
            <>
              <a
                href="/governance/privacy-framework"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    onNavigate('gov_privacy_framework');
                  }
                }}
                className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
              >
                {tr('Read Privacy Framework →', 'Lire le cadre de confidentialité →', 'Ler Quadro de Privacidade →')}
              </a>
              <a
                href="/governance/dif-standards"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    onNavigate('gov_dif_standards');
                  }
                }}
                className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
              >
                {tr('Inspect DIF Standards →', 'Consulter les normes DIF →', 'Inspecionar Normas DIF →')}
              </a>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

