/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage B2C Individual Career Pass Commercial Page
 * Full dedicated commercial webpage for individual learners, graduates, and professionals.
 */

import React from 'react';
import { useI18n } from '../../../services/i18nContext';

interface B2CIndividualPassPageProps {
  onNavigate: (view: string) => void;
  onStartAssessment: () => void;
}

export const B2CIndividualPassPage: React.FC<B2CIndividualPassPageProps> = ({
  onNavigate,
}) => {
  const { tr } = useI18n();

  const faqs = [
    {
      q: tr(
        'How long does the assessment take to complete?',
        'Combien de temps faut-il pour compléter l’évaluation ?',
        'Quanto tempo leva para concluir a avaliação?'
      ),
      a: tr(
        'The full battery requires approximately 20–25 minutes. It includes personality preferences, emotional competencies, career interests, and timed cognitive problem-solving scenarios. You can pause and resume at any time.',
        'La batterie complète dure environ 20 à 25 minutes. Elle comprend les préférences de personnalité, les compétences émotionnelles, les intérêts professionnels et des scénarios cognitifs chronométrés. Vous pouvez mettre en pause et reprendre à tout moment.',
        'A bateria completa demora cerca de 20–25 minutos. Inclui preferências de personalidade, competências emocionais, interesses de carreira e cenários cognitivos cronometrados. Pode pausar e retomar a qualquer momento.'
      ),
    },
    {
      q: tr(
        'How are career matches calculated?',
        'Comment les correspondances de carrière sont-elles calculées ?',
        'Como são calculadas as correspondências de carreira?'
      ),
      a: tr(
        'Our engine computes multi-attribute congruence matching your Holland 3-letter code and cognitive percentile against verified ISCO-08 occupational profiles calibrated specifically to regional and international labor market demand.',
        'Notre moteur calcule une congruence multi-attributs associant votre code Holland à 3 lettres et votre percentile cognitif aux profils professionnels ISCO-08 vérifiés et calibrés sur la demande régionale et internationale.',
        'O nosso motor calcula a congruência multiatributo combinando o seu código Holland de 3 letras e percentil cognitivo com perfis ocupacionais ISCO-08 verificados e calibrados à procura regional e internacional.'
      ),
    },
    {
      q: tr(
        'Will my current employer or university see my results?',
        'Mon employeur ou mon université verra-t-il mes résultats ?',
        'O meu empregador ou universidade verá os meus resultados?'
      ),
      a: tr(
        'No. Individual Career Pass results are 100% private to you. They are never shared with or sold to third-party employers without your explicit prior authorization.',
        'Non. Les résultats du Passe Carrière Individuel restent 100 % privés. Ils ne sont jamais partagés ni vendus à des employeurs tiers sans votre autorisation préalable explicite.',
        'Não. Os resultados do Passe de Carreira Individual são 100% privados. Nunca são partilhados nem vendidos a empregadores terceiros sem a sua autorização prévia explícita.'
      ),
    },
    {
      q: tr(
        'Can I download an official report for job applications or bursaries?',
        'Puis-je télécharger un rapport officiel pour mes candidatures ou bourses ?',
        'Posso transferir um relatório oficial para candidaturas ou bolsas de estudo?'
      ),
      a: tr(
        'Yes. Upon completion, you receive an official, printable ITC-compliant PDF Executive Report containing your full Sten scores, percentile ranks, and verified psychometric synthesis.',
        'Oui. Une fois l’évaluation terminée, vous recevez un rapport exécutif PDF officiel et imprimable conforme aux normes ITC, contenant vos scores Sten, rangs percentiles et synthèse psychométrique vérifiée.',
        'Sim. Após a conclusão, recebe um Relatório Executivo oficial em PDF, imprimível e conforme às normas ITC, com as suas pontuações Sten completas, percentis e síntese psicométrica verificada.'
      ),
    },
  ];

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
          {tr('B2C Individual Career Pass', 'Passe Carrière Individuel B2C', 'Passe de Carreira Individual B2C')}
        </span>
      </div>

      {/* Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center gap-2 text-xs font-mono text-teal-400 uppercase tracking-widest">
            <span>{tr('B2C Candidate Pass', 'Passe Candidat B2C', 'Passe Candidato B2C')}</span>
            <span aria-hidden="true">·</span>
            <span>{tr('100% Free · Lifetime Access', '100 % Gratuit · Accès à vie', '100% Gratuito · Acesso Vitalício')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            {tr(
              'Professional Psychometric Career Intelligence Pass',
              'Passe Professionnel d’Intelligence de Carrière Psychométrique',
              'Passe Profissional de Inteligência Psicométrica de Carreira'
            )}
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
            {tr(
              'Stop guessing your degree choices, job transitions, and workplace strengths. Gain scientific certainty with a 25-minute validated psychometric assessment calibrated to high-growth African and global economies.',
              'Ne laissez plus vos choix d’études, transitions professionnelles et atouts au hasard. Obtenez une certitude scientifique grâce à une évaluation psychométrique validée de 25 minutes, calibrée pour les économies africaines et mondiales à forte croissance.',
              'Deixe de adivinhar as suas escolhas académicas, transições de emprego e forças profissionais. Obtenha certeza científica com uma avaliação psicométrica validada de 25 minutos, calibrada para economias africanas e globais de alto crescimento.'
            )}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('auth_signup')}
              className="px-8 py-4 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-all shadow-lg hover:shadow-teal-500/20 active:scale-[0.98]"
            >
              {tr('Get Assessed Now (100% Free) →', 'Passer l’évaluation (100 % Gratuit) →', 'Fazer Avaliação Agora (100% Gratuito) →')}
            </button>
            <button
              onClick={() => onNavigate('careers')}
              className="px-6 py-4 text-xs font-semibold text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-850 rounded-xl transition-all"
            >
              {tr('Explore Occupational Database', 'Explorer la base des métiers', 'Explorar Base Ocupacional')}
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400 pt-2">
            <span>✓ {tr('25-Min Battery', 'Batterie 25 min', 'Bateria de 25 min')}</span>
            <span aria-hidden="true">·</span>
            <span>✓ {tr('Instant PDF Report', 'Rapport PDF instantané', 'Relatório PDF Imediato')}</span>
            <span aria-hidden="true">·</span>
            <span>✓ {tr('100% Free Access', 'Accès 100 % gratuit', 'Acesso 100% Gratuito')}</span>
          </div>
        </div>

        {/* Pricing Card */}
        <div className="lg:col-span-5 bg-slate-900 rounded-2xl p-8 space-y-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-teal-400 font-bold">
              {tr('Standard Single License', 'Licence Individuelle Standard', 'Licença Individual Padrão')}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-teal-500/10 text-teal-400 font-mono text-[11px] font-bold">
              {tr('COMMUNITY BENEFIT', 'AVANTAGE COMMUNAUTAIRE', 'BENEFÍCIO COMUNITÁRIO')}
            </span>
          </div>

          <div>
            <div className="text-4xl font-extrabold text-teal-400 font-mono tracking-tight">
              {tr('FREE', 'GRATUIT', 'GRATUITO')}
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {tr(
                '100% Free Lifetime Access · No payment or credit card required',
                'Accès à vie 100 % gratuit · Aucun paiement ni carte bancaire requis',
                'Acesso Vitalício 100% Gratuito · Sem pagamento ou cartão de crédito'
              )}
            </p>
          </div>

          <div className="space-y-3 text-xs text-slate-300 pt-2">
            <div className="flex items-center gap-2">
              <span className="text-teal-400 font-bold">✓</span>
              <span>{tr('Full Five-Factor (Costa & McCrae) Personality Profile', 'Profil complet de personnalité à cinq facteurs (Costa & McCrae)', 'Perfil Completo de Personalidade dos Cinco Fatores (Costa & McCrae)')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-teal-400 font-bold">✓</span>
              <span>{tr('Holland RIASEC Vocational Profile & 3-Letter Code', 'Profil professionnel RIASEC de Holland & code à 3 lettres', 'Perfil Vocacional Holland RIASEC e Código de 3 Letras')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-teal-400 font-bold">✓</span>
              <span>{tr('Timed GCAT General Cognitive Aptitude Battery', 'Batterie chronométrée d’aptitudes cognitives générales GCAT', 'Bateria Cronometrada de Aptidão Cognitiva Geral GCAT')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-teal-400 font-bold">✓</span>
              <span>{tr('Top 10 High-Congruence African & Global Careers', 'Top 10 des carrières africaines et mondiales à haute congruence', 'Top 10 Carreiras Africanas e Globais de Alta Congruência')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-teal-400 font-bold">✓</span>
              <span>{tr('Multi-Currency Compensation Benchmarks (USD, ZAR, KES, NGN)', 'Référentiels salariaux multidevises (USD, ZAR, KES, NGN)', 'Referenciais Salariais Multimoeda (USD, ZAR, KES, NGN)')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-teal-400 font-bold">✓</span>
              <span>{tr('Official Printable ITC-Compliant PDF Executive Report', 'Rapport exécutif PDF officiel imprimable conforme ITC', 'Relatório Executivo Oficial em PDF Imprimível conforme ITC')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-teal-400 font-bold">✓</span>
              <span>{tr('Personalized 4-Phase Career Milestone Development Roadmap', 'Feuille de route personnalisée de carrière en 4 phases', 'Roteiro Personalizado de Desenvolvimento de Carreira em 4 Fases')}</span>
            </div>
          </div>

          <button
            onClick={() => onNavigate('auth_signup')}
            className="w-full py-3.5 px-4 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors text-center shadow-md active:scale-[0.99]"
          >
            {tr('Launch Assessment Now', 'Lancer l’évaluation maintenant', 'Iniciar Avaliação Agora')}
          </button>

          <p className="text-[11px] text-slate-400 text-center">
            {tr(
              'Sign up in 30 seconds to begin your assessment immediately.',
              'Inscrivez-vous en 30 secondes pour commencer votre évaluation immédiatement.',
              'Registe-se em 30 segundos para iniciar a sua avaliação de imediato.'
            )}
          </p>
        </div>
      </div>

      {/* Deliverables Breakdown */}
      <div className="space-y-6 pt-6">
        <div>
          <h2 className="text-2xl font-bold text-white">
            {tr('What You Receive in Your Dossier', 'Ce que contient votre dossier', 'O que recebe no seu Dossiê')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {tr(
              'Scientifically validated psychometric insights translated into practical career direction.',
              'Des analyses psychométriques validées scientifiquement, traduites en orientation professionnelle concrète.',
              'Análises psicométricas validadas cientificamente, traduzidas em orientação prática de carreira.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900 p-6 rounded-2xl space-y-3">
            <span className="text-xs font-mono text-teal-400 font-bold block">{tr('PART 01', 'PARTIE 01', 'PARTE 01')}</span>
            <h3 className="text-base font-bold text-white">
              {tr('Five-Factor Personality Profile', 'Profil de personnalité à cinq facteurs', 'Perfil de Personalidade dos Cinco Fatores')}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr(
                'Standardized Sten scores (1-10) across Openness, Conscientiousness, Extraversion, Agreeableness, and Emotional Stability calibrated to Sub-Saharan norms.',
                'Scores Sten standardisés (1–10) sur l’Ouverture, la Conscienciosité, l’Extraversion, l’Agréabilité et la Stabilité émotionnelle, calibrés aux normes subsahariennes.',
                'Pontuações Sten padronizadas (1–10) em Abertura, Conscienciosidade, Extroversão, Amabilidade e Estabilidade Emocional calibradas às normas subsaarianas.'
              )}
            </p>
          </div>

          <div className="bg-slate-900 p-6 rounded-2xl space-y-3">
            <span className="text-xs font-mono text-cyan-400 font-bold block">{tr('PART 02', 'PARTIE 02', 'PARTE 02')}</span>
            <h3 className="text-base font-bold text-white">
              {tr('Holland RIASEC Vocational Profile', 'Profil professionnel RIASEC de Holland', 'Perfil Vocacional Holland RIASEC')}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr(
                'Discover your primary, secondary, and tertiary interest archetypes (Realistic, Investigative, Artistic, Social, Enterprising, Conventional) mapped to occupational environments.',
                'Découvrez vos archétypes d’intérêts primaire, secondaire et tertiaire (Réaliste, Investigateur, Artistique, Social, Entreprenant, Conventionnel) liés aux environnements professionnels.',
                'Descubra os seus arquétipos de interesse primário, secundário e terciário (Realista, Investigativo, Artístico, Social, Empreendedor, Convencional) mapeados para ambientes ocupacionais.'
              )}
            </p>
          </div>

          <div className="bg-slate-900 p-6 rounded-2xl space-y-3">
            <span className="text-xs font-mono text-emerald-400 font-bold block">{tr('PART 03', 'PARTIE 03', 'PARTE 03')}</span>
            <h3 className="text-base font-bold text-white">
              {tr('GCAT Cognitive Percentile', 'Percentile cognitif GCAT', 'Percentil Cognitivo GCAT')}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr(
                'Timed evaluation of numerical problem-solving, verbal deductive logic, and abstract pattern reasoning measuring cognitive learning speed and complexity handling.',
                'Évaluation chronométrée de résolution numérique, logique déductive verbale et raisonnement abstrait mesurant la vitesse d’apprentissage et la gestion de la complexité.',
                'Avaliação cronometrada de resolução numérica, lógica dedutiva verbal e raciocínio abstrato de padrões, medindo a velocidade de aprendizagem e gestão da complexidade.'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Candidate FAQs */}
      <div className="bg-slate-900 p-8 sm:p-10 rounded-2xl space-y-6">
        <h2 className="text-xl font-bold text-white">
          {tr('Frequently Asked Questions', 'Questions fréquentes', 'Perguntas Frequentes')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {faqs.map((faq) => (
            <div key={faq.q} className="p-5 bg-slate-950/70 rounded-xl space-y-2 text-xs">
              <strong className="text-white text-sm block">{faq.q}</strong>
              <p className="text-slate-400 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
