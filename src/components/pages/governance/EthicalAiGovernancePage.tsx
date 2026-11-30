/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Ethical AI & Psychometric Governance Page
 * Full dedicated webpage for ethical AI charter, algorithmic transparency, and ITC compliance.
 */

import React from 'react';
import { useI18n } from '../../../services/i18nContext';

interface EthicalAiGovernancePageProps {
  onNavigate: (view: string) => void;
  onStartAssessment?: () => void;
}

export const EthicalAiGovernancePage: React.FC<EthicalAiGovernancePageProps> = ({
  onNavigate,
}) => {
  const { tr } = useI18n();

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-12 space-y-12">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <button onClick={() => onNavigate('landing')} className="hover:text-white transition-colors">
          {tr('Home', 'Accueil', 'Início')}
        </button>
        <span aria-hidden="true">/</span>
        <span>{tr('Governance & Standards', 'Gouvernance et normes', 'Governança e padrões')}</span>
        <span aria-hidden="true">/</span>
        <span className="text-teal-400 font-medium">
          {tr(
            'Psychometric Governance & Ethics',
            'Gouvernance et éthique psychométriques',
            'Governança e ética psicométricas'
          )}
        </span>
      </div>

      {/* Header Banner */}
      <div className="space-y-4">
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          {tr(
            'Psychometric Governance & Algorithmic Integrity Charter',
            'Charte de gouvernance psychométrique et d’intégrité algorithmique',
            'Carta de governança psicométrica e integridade algorítmica'
          )}
        </h1>
        <p className="text-base sm:text-lg text-slate-300 max-w-4xl leading-relaxed">
          {tr(
            'Psychometrics measure human potential, cognitive capacity, and vocational aspirations. Vantage operates under a strict constitutional governance framework designed to eliminate systemic bias, enforce algorithmic transparency, and prohibit deterministic exclusion across African and global workforce ecosystems.',
            'La psychométrie mesure le potentiel humain, les capacités cognitives et les aspirations professionnelles. Vantage opère selon un cadre de gouvernance strict conçu pour éliminer les biais systémiques, garantir la transparence algorithmique et interdire toute exclusion déterministe dans les écosystèmes professionnels africains et mondiaux.',
            'A psicometria mede o potencial humano, a capacidade cognitiva e as aspirações vocacionais. A Vantage opera sob uma estrutura rigorosa de governança desenhada para eliminar vieses sistêmicos, garantir transparência algorítmica e proibir exclusões determinísticas em ecossistemas profissionais africanos e globais.'
          )}
        </p>
      </div>

      {/* Core Governance Principles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <h2 className="text-lg font-bold text-white">
            {tr(
              'Non-Deterministic Decision Standard',
              'Norme de décision non déterministe',
              'Padrão de decisão não determinístico'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'In compliance with international psychometric standards and Section 8 of South Africa’s Employment Equity Act, no automated score or algorithmic match on Vantage may serve as the sole deterministic basis for hiring, promotion, school admission, or exclusion. Assessments represent developmental indicators, not binary gatekeepers.',
              'Conformément aux normes psychométriques internationales et à l’article 8 de la loi sud-africaine sur l’équité en matière d’emploi, aucun score automatisé ni correspondance algorithmique sur Vantage ne peut servir de base déterministe unique pour le recrutement, la promotion, l’admission scolaire ou l’exclusion. Les évaluations sont des indicateurs de développement, et non des filtres binaires.',
              'Em conformidade com os padrões psicométricos internacionais e com a Seção 8 da Lei de Equidade no Emprego da África do Sul, nenhuma pontuação automatizada ou correspondência algorítmica na Vantage pode servir como única base determinística para contratação, promoção, admissão escolar ou exclusão. As avaliações representam indicadores de desenvolvimento, não barreiras binárias.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <h2 className="text-lg font-bold text-white">
            {tr(
              'Transparent Algorithmic Traceability',
              'Traçabilité algorithmique transparente',
              'Rastreabilidade algorítmica transparente'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'Every career recommendation, congruence score, and development milestone generated by Vantage is 100% traceable to empirical psychometric evidence (Costa & McCrae Big Five, Holland RIASEC, GCAT cognitive metrics, and ISCO-08 occupational taxonomy). Black-box models are strictly prohibited.',
              'Chaque recommandation de carrière, score de congruence et jalon de développement produit par Vantage est traçable à 100 % vers des preuves psychométriques empiriques (Big Five de Costa & McCrae, RIASEC de Holland, métriques cognitives GCAT et taxonomie professionnelle CITP-08). Les modèles boîte noire sont strictement interdits.',
              'Cada recomendação de carreira, pontuação de congruência e marco de desenvolvimento gerado pela Vantage é 100% rastreável a evidências psicométricas empíricas (Big Five de Costa & McCrae, RIASEC de Holland, métricas cognitivas GCAT e taxonomia ocupacional CIUO-08). Modelos de caixa-preta são estritamente proibidos.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <h2 className="text-lg font-bold text-white">
            {tr(
              'Human-in-the-Loop Oversight',
              'Supervision humaine systématique',
              'Supervisão humana contínua'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'Institutional cut-off thresholds and campaign configurations require qualified academic or human capital professional oversight. Automated system rules automatically flag adverse impact anomalies for review by chartered occupational psychologists.',
              'Les seuils institutionnels et configurations de campagne exigent la supervision de professionnels qualifiés du secteur académique ou des ressources humaines. Les règles système signalent automatiquement les anomalies d’impact négatif aux psychologues du travail agréés.',
              'Os limites institucionais de corte e as configurações de campanha exigem supervisão qualificada de profissionais acadêmicos ou de capital humano. Regras automatizadas sinalizam anomalias de impacto adverso para revisão por psicólogos ocupacionais credenciados.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-teal-400 font-bold block">
            {tr('04 / PRINCIPLE', '04 / PRINCIPE', '04 / PRINCÍPIO')}
          </span>
          <h2 className="text-lg font-bold text-white">
            {tr(
              'Cultural & Linguistic Invariance',
              'Invariance culturelle et linguistique',
              'Invariância cultural e linguística'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'Instruments are calibrated against Sub-Saharan normative samples spanning Anglophone, Francophone, and Swahili-speaking cohorts. Continuous Differential Item Functioning (DIF) monitoring ensures questions measure the construct rather than linguistic familiarity.',
              'Les instruments sont étalonnés sur des échantillons normatifs subsahariens couvrant des cohortes anglophones, francophones, lusophones et swahiliphones. Le suivi continu du fonctionnement différentiel des items (DIF) garantit que les questions mesurent le construit plutôt que la maîtrise linguistique.',
              'Os instrumentos são calibrados com amostras normativas subsaarianas abrangendo coortes anglófonas, francófonas, lusófonas e falantes de suaíli. O monitoramento contínuo do Funcionamento Diferencial do Item (DIF) garante que as perguntas meçam o construto, e não a familiaridade linguística.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-teal-400 font-bold block">
            {tr('05 / PRINCIPLE', '05 / PRINCIPE', '05 / PRINCÍPIO')}
          </span>
          <h2 className="text-lg font-bold text-white">
            {tr(
              'Candidate Data Ownership',
              'Propriété des données du candidat',
              'Propriedade dos dados pelo candidato'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'Candidates hold unassailable ownership over their psychometric profiles. Data is never sold or brokered to commercial third parties. Candidate results are only visible to recruiting institutions when explicit, affirmative consent is granted for a specific campaign.',
              'Les candidats conservent la pleine propriété de leurs profils psychométriques. Aucune donnée n’est vendue ni transmise à des tiers commerciaux. Les résultats ne sont visibles par les institutions recruteuses qu’avec un consentement explicite et positif accordé pour une campagne donnée.',
              'Os candidatos mantêm propriedade inalienável sobre seus perfis psicométricos. Os dados nunca são vendidos nem repassados a terceiros comerciais. Os resultados só ficam visíveis para instituições recrutadoras mediante consentimento explícito e afirmativo para uma campanha específica.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-teal-400 font-bold block">
            {tr('06 / PRINCIPLE', '06 / PRINCIPE', '06 / PRINCÍPIO')}
          </span>
          <h2 className="text-lg font-bold text-white">
            {tr(
              'Psychological Safety & Anti-Stigma',
              'Sécurité psychologique et anti-stigmatisation',
              'Segurança psicológica e antiestigma'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'Vantage measures occupational traits, cognitive styles, and workplace values—not psychiatric conditions or clinical pathology. Feedback reports are framed in developmental and aspirational terms, equipping individuals with actionable paths to mastery.',
              'Vantage mesure les traits professionnels, les styles cognitifs et les valeurs au travail — jamais les troubles psychiatriques ni la pathologie clinique. Les rapports sont formulés dans une perspective de développement et d’épanouissement, offrant des pistes concrètes de progression.',
              'A Vantage mede traços ocupacionais, estilos cognitivos e valores profissionais — nunca condições psiquiátricas ou patologia clínica. Os relatórios são redigidos com foco desenvolvimentista e construtivo, oferecendo caminhos acionáveis para a evolução profissional.'
            )}
          </p>
        </div>
      </div>

      {/* International Standards Compliance Section */}
      <div className="bg-slate-900 p-8 sm:p-10 rounded-2xl space-y-8">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            {tr(
              'International Psychometric & Regulatory Alignments',
              'Alignements psychométriques et réglementaires internationaux',
              'Alinhamentos psicométricos e regulatórios internacionais'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {tr(
              'Our platform architecture strictly adheres to established global testing frameworks and regional statutory mandates.',
              'L’architecture de notre plateforme respecte strictement les référentiels mondiaux d’évaluation et les lois régionales en vigueur.',
              'A arquitetura da nossa plataforma segue rigorosamente os referenciais globais de testagem e os mandatos legais regionais.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs sm:text-sm text-slate-300">
          <div className="space-y-4">
            <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
              <strong className="text-white text-sm block">
                {tr(
                  'International Test Commission (ITC) Guidelines',
                  'Lignes directrices de la Commission internationale des tests (ITC)',
                  'Diretrizes da Comissão Internacional de Testes (ITC)'
                )}
              </strong>
              <p className="text-slate-400 leading-relaxed">
                {tr(
                  'Adherence to the ITC Guidelines for Computer-Based and Internet-Delivered Testing, ensuring test security, standardized delivery environments, validity across devices, and empirical score equivalence.',
                  'Conformité aux directives de l’ITC pour les tests informatisés et en ligne, garantissant la sécurité des épreuves, la standardisation des conditions de passation, la validité multi-appareils et l’équivalence empirique des scores.',
                  'Conformidade com as diretrizes da ITC para testes computadorizados e pela internet, garantindo segurança das provas, ambientes padronizados, validade entre dispositivos e equivalência empírica de pontuações.'
                )}
              </p>
            </div>

            <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
              <strong className="text-white text-sm block">
                {tr(
                  'South Africa Employment Equity Act (Act 55 of 1998, Section 8)',
                  'Loi sud-africaine sur l’équité en matière d’emploi (Loi 55 de 1998, art. 8)',
                  'Lei de Equidade no Emprego da África do Sul (Lei 55 de 1998, Seção 8)'
                )}
              </strong>
              <p className="text-slate-400 leading-relaxed">
                {tr(
                  'Mandates that psychological tests must be scientifically valid and reliable, can be applied fairly to all employees without cultural bias, and do not unfairly discriminate against any employee or applicant.',
                  'Exige que les tests psychologiques soient scientifiquement valides et fiables, appliqués équitablement à tous les employés sans biais culturel et exempts de toute discrimination injustifiée envers un employé ou candidat.',
                  'Determina que os testes psicológicos sejam cientificamente válidos e confiáveis, aplicados com equidade a todos os colaboradores sem viés cultural e sem discriminação injusta contra qualquer funcionário ou candidato.'
                )}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
              <strong className="text-white text-sm block">
                {tr(
                  'American Psychological Association (APA) & SIOP Standards',
                  'Normes de l’American Psychological Association (APA) et de la SIOP',
                  'Padrões da American Psychological Association (APA) e SIOP'
                )}
              </strong>
              <p className="text-slate-400 leading-relaxed">
                {tr(
                  'Conformance to the Standards for Educational and Psychological Testing, including Classical Test Theory (CTT) reliability verification (α > 0.80) and Item Response Theory (IRT) parameter calibration.',
                  'Conformité aux Standards pour les tests éducatifs et psychologiques, incluant la vérification de fidélité selon la théorie classique des tests (TCT, α > 0,80) et le calibrage des paramètres selon la théorie de réponse à l’item (TRI).',
                  'Conformidade com os Padrões para Testes Educacionais e Psicológicos, incluindo verificação de confiabilidade pela Teoria Clássica dos Testes (TCT, α > 0,80) e calibração pela Teoria de Resposta ao Item (TRI).'
                )}
              </p>
            </div>

            <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
              <strong className="text-white text-sm block">
                {tr(
                  'African Data Sovereignty Protocols',
                  'Protocoles africains de souveraineté des données',
                  'Protocolos africanos de soberania de dados'
                )}
              </strong>
              <p className="text-slate-400 leading-relaxed">
                {tr(
                  'Full compliance with Nigeria’s NDPA 2023, Kenya’s Data Protection Act 2019, South Africa’s POPIA, and the African Union Convention on Cyber Security and Personal Data Protection (Malabo Convention).',
                  'Conformité totale avec la loi nigériane NDPA 2023, le Data Protection Act 2019 du Kenya, la loi sud-africaine POPIA et la Convention de l’Union africaine sur la cybersécurité et la protection des données personnelles (Convention de Malabo).',
                  'Conformidade total com a NDPA 2023 da Nigéria, a Lei de Proteção de Dados de 2019 do Quênia, a POPIA da África do Sul e a Convenção da União Africana sobre Segurança Cibernética e Proteção de Dados Pessoais (Convenção de Malabo).'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Governance Board & Audit Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 p-8 rounded-2xl space-y-4">
          <h2 className="text-lg font-bold text-white">
            {tr(
              'Independent Scientific Advisory Oversight',
              'Supervision scientifique consultative indépendante',
              'Supervisão científica consultiva independente'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tr(
              'The Vantage Scientific Governance Board convenes quarterly to audit item discrimination, inspect DIF indices across newly sampled demographics, and adjudicate candidate dispute escalations. The board operates independently of commercial sales teams to maintain unconditional psychometric integrity.',
              'Le Conseil de gouvernance scientifique de Vantage se réunit chaque trimestre pour auditer la discrimination des items, examiner les indices DIF sur les nouveaux groupes démographiques et statuer sur les réclamations des candidats. Il opère indépendamment des équipes commerciales afin de préserver une intégrité psychométrique absolue.',
              'O Conselho Científico de Governança da Vantage reúne-se trimestralmente para auditar a discriminação dos itens, inspecionar índices DIF em novos grupos demográficos e deliberar sobre contestações de candidatos. O conselho atua de forma independente das equipes comerciais para manter a integridade psicométrica incondicional.'
            )}
          </p>
          <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-400">
            <span className="p-3 bg-slate-950/60 rounded-lg">
              {tr(
                'Chief Psychometrician & ITC Compliance Lead',
                'Psychométricien en chef et responsable conformité ITC',
                'Psicometrista-chefe e líder de conformidade ITC'
              )}
            </span>
            <span className="p-3 bg-slate-950/60 rounded-lg">
              {tr(
                'Chartered Occupational Psychology Reviewer',
                'Réviseur agréé en psychologie du travail',
                'Revisor credenciado em psicologia ocupacional'
              )}
            </span>
            <span className="p-3 bg-slate-950/60 rounded-lg">
              {tr(
                'Statutory Data Protection & Compliance Counsel',
                'Conseiller juridique en protection des données et conformité',
                'Consultor jurídico de proteção de dados e conformidade'
              )}
            </span>
          </div>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl flex flex-col justify-between">
          <div>
            <span className="text-xs font-mono text-teal-400 uppercase tracking-wider block mb-1">
              {tr('Action', 'Action', 'Ação')}
            </span>
            <h3 className="text-lg font-bold text-white mb-2">
              {tr(
                'Request an Instrument Audit',
                'Demander un audit d’instrument',
                'Solicitar auditoria de instrumento'
              )}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr(
                'Institutional HR teams and government analysts can request confidential psychometric technical manuals and fairness documentation.',
                'Les équipes RH institutionnelles et les analystes gouvernementaux peuvent demander les manuels techniques psychométriques confidentiels et la documentation d’équité.',
                'Equipes institucionais de RH e analistas governamentais podem solicitar manuais técnicos psicométricos confidenciais e documentação de equidade.'
              )}
            </p>
          </div>

          <div className="pt-6 space-y-2">
            <button
              onClick={() => onNavigate('gov_dif_standards')}
              className="w-full py-2.5 px-4 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors text-center"
            >
              {tr('Review DIF Standards →', 'Consulter les normes DIF →', 'Consultar padrões DIF →')}
            </button>
            <button
              onClick={() => onNavigate('gov_privacy_framework')}
              className="w-full py-2.5 px-4 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-lg transition-colors text-center"
            >
              {tr('View Privacy Framework →', 'Voir le cadre de confidentialité →', 'Ver estrutura de privacidade →')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
