/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Personal Career Development Roadmap
 * Full persistence via /api/platform/roadmaps, Supabase career_roadmaps, and localStorage fallback.
 */

import React, { useState, useEffect } from 'react';
import { CareerMatch, RoadmapMilestone, UserProfile, UserPlatformSettings } from '../../types';
import {
  fetchPlatformRoadmap,
  savePlatformRoadmap,
  saveRoadmapMilestonesToSupabase,
} from '../../services/supabase';
import { getTranslator, SupportedLanguage } from '../../services/i18n';
import { useI18n } from '../../services/i18nContext';

interface CareerRoadmapViewProps {
  targetCareer: CareerMatch | null;
  userProfile?: UserProfile | null;
  settings?: UserPlatformSettings;
  language?: SupportedLanguage;
  aiSeedMilestones?: RoadmapMilestone[] | null;
  onBrowseCareers: () => void;
  onOpenReport: () => void;
  onPracticeInterview?: (career: CareerMatch) => void;
}

type TrFn = (en: string, fr: string, pt: string) => string;

function translatePhase(phase: RoadmapMilestone['phase'], tr: TrFn): string {
  switch (phase) {
    case '0-3 Months (Immediate Skills)':
      return tr('0-3 Months (Immediate Skills)', '0-3 Mois (Compétences immédiates)', '0-3 Meses (Competências Imediatas)');
    case '3-12 Months (Accreditation)':
      return tr('3-12 Months (Accreditation)', '3-12 Mois (Accréditation)', '3-12 Meses (Acreditação)');
    case '1-2 Years (Practical Mastery)':
      return tr('1-2 Years (Practical Mastery)', '1-2 Ans (Maîtrise pratique)', '1-2 Anos (Domínio Prático)');
    case '2-5 Years (Leadership & Impact)':
      return tr('2-5 Years (Leadership & Impact)', '2-5 Ans (Leadership & Impact)', '2-5 Anos (Liderança e Impacto)');
    default:
      return phase;
  }
}

function translateCategory(category: RoadmapMilestone['category'], tr: TrFn): string {
  switch (category) {
    case 'Skill Acquisition':
      return tr('Skill Acquisition', 'Acquisition de compétences', 'Aquisição de Competências');
    case 'Mentorship':
      return tr('Mentorship', 'Mentorat', 'Mentoria');
    case 'Certification':
      return tr('Certification', 'Certification', 'Certificação');
    case 'Project / Internship':
      return tr('Project / Internship', 'Projet / Stage', 'Projeto / Estágio');
    case 'Academic / Degree':
      return tr('Academic / Degree', 'Académique / Diplôme', 'Académico / Licenciatura');
    default:
      return category;
  }
}

function buildDefaultMilestones(
  targetCareer: CareerMatch,
  userProfile?: UserProfile | null,
  tr: TrFn = (en) => en
): RoadmapMilestone[] {
  return [
    {
      id: `${targetCareer.id}_m1`,
      phase: '0-3 Months (Immediate Skills)',
      title: tr(
        'Targeted Technical Foundation & Micro-credentials',
        'Bases techniques ciblées & micro-certifications',
        'Base Técnica Direcionada e Microcredenciais'
      ),
      description: tr(
        `Complete introductory coursework in ${targetCareer.essentialSkills?.[0] || 'core technical competencies'} and ${targetCareer.essentialSkills?.[1] || 'domain methodologies'}. Build a public Git repository showcasing a working prototype.`,
        `Suivez une formation d’introduction en ${targetCareer.essentialSkills?.[0] || 'compétences techniques clés'} et ${targetCareer.essentialSkills?.[1] || 'méthodologies métier'}. Créez un dépôt Git public présentant un prototype fonctionnel.`,
        `Conclua cursos introdutórios em ${targetCareer.essentialSkills?.[0] || 'competências técnicas essenciais'} e ${targetCareer.essentialSkills?.[1] || 'metodologias da área'}. Crie um repositório Git público com um protótipo funcional.`
      ),
      category: 'Skill Acquisition',
      completed: false,
    },
    {
      id: `${targetCareer.id}_m2`,
      phase: '0-3 Months (Immediate Skills)',
      title: tr(
        'Psychometric Profile Alignment & Mentorship Onboarding',
        'Alignement du profil psychométrique & mentorat',
        'Alinhamento do Perfil Psicométrico e Integração em Mentoria'
      ),
      description: tr(
        'Connect with a senior industry mentor registered through accredited professional bodies or national engineering and occupational councils.',
        'Connectez-vous avec un mentor senior inscrit auprès d’organismes professionnels accrédités ou de conseils nationaux d’ingénierie et de métiers.',
        'Ligue-se a um mentor sénior registado em ordens profissionais acreditadas ou conselhos nacionais de engenharia e ocupações.'
      ),
      category: 'Mentorship',
      completed: false,
    },
    {
      id: `${targetCareer.id}_m3`,
      phase: '3-12 Months (Accreditation)',
      title: tr(
        'Formal Professional Certification Examination',
        'Examen officiel de certification professionnelle',
        'Exame Formal de Certificação Profissional'
      ),
      description: tr(
        `Prepare for and pass ${targetCareer.globalCertifications?.[0] || 'the primary industry accreditation credential'}.`,
        `Préparez et obtenez ${targetCareer.globalCertifications?.[0] || 'la certification sectorielle principale'}.`,
        `Prepare-se e obtenha aprovação em ${targetCareer.globalCertifications?.[0] || 'a principal credencial de acreditação da indústria'}.`
      ),
      category: 'Certification',
      completed: false,
    },
    {
      id: `${targetCareer.id}_m4`,
      phase: '3-12 Months (Accreditation)',
      title: tr(
        'Applied Industrial Residency or Fellowship',
        'Résidence industrielle appliquée ou bourse pratique',
        'Residência Industrial Aplicada ou Bolsa Prática'
      ),
      description: tr(
        'Undertake a 6-month hands-on fellowship or commercial apprenticeship focused on enterprise architecture and scalable deployments.',
        'Réalisez une immersion pratique ou un apprentissage commercial de 6 mois axé sur l’architecture d’entreprise et les déploiements évolutifs.',
        'Realize uma bolsa prática ou estágio comercial de 6 meses focado em arquitetura empresarial e implementações escaláveis.'
      ),
      category: 'Project / Internship',
      completed: false,
    },
    {
      id: `${targetCareer.id}_m5`,
      phase: '1-2 Years (Practical Mastery)',
      title: tr(
        'Lead Production Rollout in Target Market',
        'Diriger un déploiement en production sur le marché cible',
        'Liderar Implementação em Produção no Mercado-Alvo'
      ),
      description: tr(
        `Execute a multi-stakeholder deployment adhering to regional data sovereignty (POPIA/NDPA) and infrastructure requirements in ${userProfile?.country || 'your target jurisdiction'}.`,
        `Pilotez un déploiement multipartite conforme aux exigences régionales de souveraineté des données (POPIA/NDPA) et d’infrastructure dans ${userProfile?.country || 'votre juridiction cible'}.`,
        `Execute uma implementação multipartidária em conformidade com a soberania regional de dados (POPIA/NDPA) e requisitos de infraestrutura em ${userProfile?.country || 'a sua jurisdição-alvo'}.`
      ),
      category: 'Project / Internship',
      completed: false,
    },
    {
      id: `${targetCareer.id}_m6`,
      phase: '2-5 Years (Leadership & Impact)',
      title: tr(
        'Executive Technical & Strategic Leadership',
        'Leadership technique et stratégique exécutif',
        'Liderança Técnica e Estratégica Executiva'
      ),
      description: tr(
        'Scale engineering or product teams, participate in national policy consultations, and sponsor junior development cohorts.',
        'Faites évoluer des équipes d’ingénierie ou produit, participez aux consultations publiques nationales et parrainez de jeunes cohortes.',
        'Escale equipas de engenharia ou produto, participe em consultas de política nacional e oriente coortes júniores em desenvolvimento.'
      ),
      category: 'Academic / Degree',
      completed: false,
    },
  ];
}

export const CareerRoadmapView: React.FC<CareerRoadmapViewProps> = ({
  targetCareer,
  userProfile,
  settings,
  language: propLanguage,
  aiSeedMilestones,
  onBrowseCareers,
  onOpenReport,
  onPracticeInterview,
}) => {
  const { language: ctxLanguage, tr } = useI18n();
  const language = propLanguage || ctxLanguage;
  const t = getTranslator(language);
  const showForecasts = settings?.showPredictiveForecasts ?? true;
  const userId = userProfile?.id || 'usr_guest';

  const [milestones, setMilestones] = useState<RoadmapMilestone[]>(() =>
    targetCareer ? buildDefaultMilestones(targetCareer, userProfile, tr) : []
  );
  const [syncBadge, setSyncBadge] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newPhase, setNewPhase] = useState<RoadmapMilestone['phase']>('0-3 Months (Immediate Skills)');

  const persistMilestones = async (updated: RoadmapMilestone[]) => {
    if (!targetCareer) return;
    const cacheKey = `vantage_roadmap_${userId}_${targetCareer.id}`;
    try {
      localStorage.setItem(cacheKey, JSON.stringify(updated));
    } catch {
      // ignore local cache write error
    }
    setSyncBadge(tr('Saving...', 'Enregistrement...', 'A guardar...'));
    const ok = await savePlatformRoadmap(userId, targetCareer.id, updated);
    if (userProfile?.id) {
      await saveRoadmapMilestonesToSupabase(userProfile.id, targetCareer.id, updated);
    }
    setSyncBadge(ok ? tr('Synced', 'Synchronisé', 'Sincronizado') : tr('Saved locally', 'Enregistré localement', 'Guardado localmente'));
    setTimeout(() => setSyncBadge(null), 2500);
  };

  useEffect(() => {
    if (!targetCareer) {
      setMilestones([]);
      return;
    }

    let cancelled = false;
    const cacheKey = `vantage_roadmap_${userId}_${targetCareer.id}`;

    const hydrate = async () => {
      const defaults = buildDefaultMilestones(targetCareer, userProfile, tr);
      let loaded: RoadmapMilestone[] | null = null;

      if (userProfile?.id) {
        loaded = await fetchPlatformRoadmap(userProfile.id, targetCareer.id);
      }
      if (!loaded || loaded.length === 0) {
        try {
          const cached = localStorage.getItem(cacheKey);
          if (cached) loaded = JSON.parse(cached);
        } catch {
          // ignore
        }
      }

      let baseList = loaded && loaded.length > 0 ? loaded : defaults;
      if (aiSeedMilestones && aiSeedMilestones.length > 0) {
        const existingTitles = new Set(baseList.map((m) => m.title.toLowerCase()));
        const additions = aiSeedMilestones.filter((m) => !existingTitles.has(m.title.toLowerCase()));
        if (additions.length > 0) {
          baseList = [...additions, ...baseList];
          await persistMilestones(baseList);
        }
      }

      if (!cancelled) {
        setMilestones(baseList);
      }
    };

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [targetCareer?.id, userId, aiSeedMilestones, language]);

  if (!targetCareer) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-20 flex items-center justify-center">
        <div className="w-full max-w-xl bg-slate-900 rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-teal-400/15 text-teal-300 flex items-center justify-center text-xl font-bold mx-auto font-mono">
            03
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-mono text-teal-400 uppercase tracking-widest font-bold block">
              {tr('Career Roadmap Empty', 'Feuille de route vide', 'Roteiro de Carreira Vazio')}
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {tr('No Target Career Selected Yet', 'Aucun métier cible sélectionné', 'Nenhuma Carreira-Alvo Selecionada')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {tr(
                'Select a matched occupation from the Occupational Matching Engine to generate a phased 0–5 year milestone roadmap tailored to your psychometric profile.',
                'Sélectionnez un métier correspondant dans le moteur professionnel pour générer une feuille de route sur 0 à 5 ans adaptée à votre profil psychométrique.',
                'Selecione uma ocupação correspondente no Motor de Correspondência para gerar um roteiro faseado de 0 a 5 anos adaptado ao seu perfil psicométrico.'
              )}
            </p>
          </div>
          <button
            onClick={onBrowseCareers}
            className="px-6 py-3 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm"
          >
            {tr('Browse Occupational Matches →', 'Parcourir les métiers correspondants →', 'Explorar Correspondências Ocupacionais →')}
          </button>
        </div>
      </div>
    );
  }

  const toggleMilestone = (id: string) => {
    const updated = milestones.map((m) => (m.id === id ? { ...m, completed: !m.completed } : m));
    setMilestones(updated);
    persistMilestones(updated);
  };

  const deleteMilestone = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = milestones.filter((m) => m.id !== id);
    setMilestones(updated);
    persistMilestones(updated);
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newM: RoadmapMilestone = {
      id: `m_${Date.now()}`,
      phase: newPhase,
      title: newTitle.trim(),
      description: tr(
        'User-defined strategic action milestone.',
        'Jalon d’action stratégique défini par l’utilisateur.',
        'Marco de ação estratégica definido pelo utilizador.'
      ),
      category: 'Skill Acquisition',
      completed: false,
    };

    const updated = [...milestones, newM];
    setMilestones(updated);
    setNewTitle('');
    persistMilestones(updated);
  };

  const completedCount = milestones.filter((m) => m.completed).length;
  const progressPct = milestones.length > 0 ? Math.round((completedCount / milestones.length) * 100) : 0;

  const phases: RoadmapMilestone['phase'][] = [
    '0-3 Months (Immediate Skills)',
    '3-12 Months (Accreditation)',
    '1-2 Years (Practical Mastery)',
    '2-5 Years (Leadership & Impact)',
  ];

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8">
      {/* Top Banner */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl w-full">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
            <span>{t.roadmap}</span>
            <span aria-hidden="true">·</span>
            <span>{tr('ISCO', 'CITP', 'CIUO')} {targetCareer.iscoCode}</span>
            <span aria-hidden="true">·</span>
            <span className="text-teal-400 font-medium">{targetCareer.demandTier}</span>
            {syncBadge && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-mono">{syncBadge}</span>
              </>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-2">
            {targetCareer.title}
          </h1>

          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            {tr(
              'Personalized Career Progression Roadmap tailored for ',
              'Feuille de route de progression professionnelle personnalisée pour ',
              'Roteiro Personalizado de Progressão na Carreira adaptado para '
            )}
            <strong className="text-white">{userProfile?.fullName || tr('the Candidate', 'le candidat', 'o Candidato')}</strong>
            {userProfile?.city || userProfile?.country
              ? ` (${[userProfile.city, userProfile.country].filter(Boolean).join(', ')})`
              : ''}
            {tr(
              '. Track completion of critical skills, university credits, and professional certifications.',
              '. Suivez l’acquisition des compétences critiques, crédits universitaires et certifications professionnelles.',
              '. Acompanhe a conclusão de competências críticas, créditos académicos e certificações profissionais.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onPracticeInterview && (
            <button
              onClick={() => onPracticeInterview(targetCareer)}
              className="px-4 py-2.5 text-xs font-semibold text-teal-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              {tr('Practice Mock Interview', 'Entretien Simulé IA', 'Entrevista Simulada')}
            </button>
          )}
          <button
            onClick={onBrowseCareers}
            className="px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-950 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {tr('Switch Target Track', 'Changer de parcours cible', 'Mudar Percurso-Alvo')}
          </button>
          <button
            onClick={onOpenReport}
            className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {t.printReport}
          </button>
        </div>
      </div>

      {/* Progress & Predictive Trajectory Card */}
      <div className={`grid grid-cols-1 ${showForecasts ? 'md:grid-cols-2' : ''} gap-6 w-full`}>
        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              {tr('Execution Velocity', 'Vélocité d’exécution', 'Velocidade de Execução')}
            </span>
            <div className="text-xl font-bold text-white font-mono tabular-nums mb-4">
              {tr(
                `${completedCount} of ${milestones.length} Milestones Achieved (${progressPct}%)`,
                `${completedCount} sur ${milestones.length} jalons atteints (${progressPct}%)`,
                `${completedCount} de ${milestones.length} marcos concluídos (${progressPct}%)`
              )}
            </div>
          </div>

          <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden">
            <div
              className="bg-teal-400 h-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {showForecasts && (
          <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-teal-400 uppercase tracking-wider">
                  {tr('Predictive Success Trajectory', 'Trajectoire prédictive de réussite', 'Trajetória Preditiva de Sucesso')}
                </span>
                {targetCareer.predictiveForecast && (
                  <span className="text-xs font-mono font-bold text-teal-300">
                    {targetCareer.predictiveForecast.educationalSuccessProbability}%{' '}
                    {tr('Completion Likelihood', 'Probabilité de réussite', 'Probabilidade de Conclusão')}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {targetCareer.predictiveForecast?.growthCatalyst ||
                  tr(
                    `Calibrated trajectory toward ${targetCareer.title}.`,
                    `Trajectoire calibrée vers ${targetCareer.title}.`,
                    `Trajetória calibrada para ${targetCareer.title}.`
                  )}
              </p>
            </div>

            <div className="pt-3 grid grid-cols-2 gap-3 text-xs text-slate-400">
              <div className="p-2.5 bg-slate-950/60 rounded-lg">
                <span className="text-[10px] text-slate-500 block uppercase">
                  {tr('Mastery Horizon', 'Horizon de maîtrise', 'Horizonte de Domínio')}
                </span>
                <strong className="text-white font-mono">
                  ~{targetCareer.predictiveForecast?.projectedMasteryMonths || 18}{' '}
                  {tr('Months', 'Mois', 'Meses')}
                </strong>
              </div>
              <div className="p-2.5 bg-slate-950/60 rounded-lg">
                <span className="text-[10px] text-slate-500 block uppercase">
                  {tr('Trajectory Alignment', 'Alignement de trajectoire', 'Alinhamento da Trajetória')}
                </span>
                <strong className="text-teal-400 font-mono">
                  {targetCareer.predictiveForecast?.harmonicResonanceScore || 88}%
                </strong>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Phased Roadmap Timeline */}
      <div className="space-y-6 w-full">
        {phases.map((phase) => {
          const phaseMilestones = milestones.filter((m) => m.phase === phase);
          if (phaseMilestones.length === 0) return null;

          return (
            <div key={phase} className="bg-slate-900/60 rounded-2xl p-6 sm:p-8 w-full">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-6 flex items-center justify-between">
                <span>{translatePhase(phase, tr)}</span>
                <span className="text-xs text-slate-500 font-mono font-normal">
                  {phaseMilestones.filter((m) => m.completed).length}/{phaseMilestones.length}{' '}
                  {tr('Done', 'Terminé', 'Concluído')}
                </span>
              </h2>

              <div className="space-y-3.5">
                {phaseMilestones.map((m) => {
                  return (
                    <div
                      key={m.id}
                      onClick={() => toggleMilestone(m.id)}
                      className={`p-5 rounded-xl transition-all cursor-pointer flex items-start gap-4 ${
                        m.completed
                          ? 'bg-slate-950/50 text-slate-500'
                          : 'bg-slate-950 text-slate-200 hover:bg-slate-950/70'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={m.completed}
                        onChange={() => {}}
                        className="mt-1 h-4 w-4 rounded text-teal-400 cursor-pointer"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`text-sm font-semibold ${
                              m.completed ? 'line-through text-slate-500' : 'text-white'
                            }`}
                          >
                            {m.title}
                          </span>
                          <span className="text-[11px] text-slate-500">· {translateCategory(m.category, tr)}</span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {m.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => deleteMilestone(e, m.id)}
                        className="text-[11px] text-slate-500 hover:text-rose-400 px-2 py-1 rounded transition-colors"
                        title={tr('Remove milestone', 'Supprimer le jalon', 'Remover marco')}
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Milestone Form */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 w-full">
        <h3 className="text-sm font-semibold text-white mb-3">
          {tr('Add Custom Milestone', 'Ajouter un jalon personnalisé', 'Adicionar Marco Personalizado')}
        </h3>
        <form onSubmit={handleAddMilestone} className="flex flex-col sm:flex-row gap-3">
          <select
            value={newPhase}
            onChange={(e) => setNewPhase(e.target.value as any)}
            className="bg-slate-950 text-xs text-slate-300 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-teal-400"
          >
            {phases.map((p) => (
              <option key={p} value={p}>
                {translatePhase(p, tr)}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={tr(
              'e.g. Complete AWS Certified Solutions Architect exam',
              'ex. Réussir l’examen AWS Certified Solutions Architect',
              'ex. Concluir o exame AWS Certified Solutions Architect'
            )}
            className="flex-1 bg-slate-950 text-xs text-white rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-teal-400"
          />

          <button
            type="submit"
            className="px-6 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {tr('Add Milestone', 'Ajouter le jalon', 'Adicionar Marco')}
          </button>
        </form>
      </div>
    </div>
  );
};
