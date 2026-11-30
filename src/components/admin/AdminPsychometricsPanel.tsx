/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Admin Psychometric Engine, Assessment Sections & 2PL-IRT Item Bank Manager
 */

import React, { useState } from 'react';
import { useI18n } from '../../services/i18nContext';
import { AssessmentSection, AssessmentQuestion, QuestionFormat } from '../../types';
import { ASSESSMENT_METADATA_LIST } from '../../data/assessments';
import { Sliders, Plus, Edit3, Trash2, ArrowLeft } from 'lucide-react';

interface AdminPsychometricsPanelProps {
  sections: AssessmentSection[];
  onSaveQuestion: (sectionId: string, question: AssessmentQuestion, isNew: boolean) => Promise<void>;
  onDeleteQuestion: (sectionId: string, questionId: string) => Promise<void>;
  onUpdateSectionMeta: (section: AssessmentSection) => Promise<void>;
  compactTables?: boolean;
}

export const AdminPsychometricsPanel: React.FC<AdminPsychometricsPanelProps> = ({
  sections,
  onSaveQuestion,
  onDeleteQuestion,
  onUpdateSectionMeta,
  compactTables = false,
}) => {
  const { tr } = useI18n();
  const [activeSectionId, setActiveSectionId] = useState<string>(sections[0]?.id || 'sec_big_five');
  const [editingQuestion, setEditingQuestion] = useState<AssessmentQuestion | null>(null);
  const [isNewQuestion, setIsNewQuestion] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const selectedSection = sections.find((s) => s.id === activeSectionId) || sections[0];

  const difStatusLabel = (status?: string) => {
    const val = status || 'Invariant (Zero Bias)';
    if (val === 'Invariant (Zero Bias)') return tr('Invariant (Zero Bias)', 'Invariant (zéro biais)', 'Invariante (viés zero)');
    if (val === 'Under Review') return tr('Under Review', 'En révision', 'Em revisão');
    if (val === 'Quarantined') return tr('Quarantined', 'En quarantaine', 'Em quarentena');
    return val;
  };

  const openNewQuestionForm = () => {
    if (!selectedSection) return;
    setIsNewQuestion(true);
    setEditingQuestion({
      id: `item_${Date.now()}`,
      sectionId: selectedSection.id,
      category: selectedSection.category,
      dimension: selectedSection.questions[0]?.dimension || 'openness',
      facet: 'custom_calibrated',
      prompt: '',
      format: selectedSection.category === 'cognitive_aptitude' ? 'multiple_choice' : 'likert_5',
      options:
        selectedSection.category === 'cognitive_aptitude'
          ? [
              { id: 'opt1', text: 'Option A (Correct)', scoreValue: 1, isCorrect: true },
              { id: 'opt2', text: 'Option B', scoreValue: 0, isCorrect: false },
              { id: 'opt3', text: 'Option C', scoreValue: 0, isCorrect: false },
            ]
          : [
              { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
              { id: '2', text: 'Disagree', scoreValue: 2 },
              { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
              { id: '4', text: 'Agree', scoreValue: 4 },
              { id: '5', text: 'Strongly Agree', scoreValue: 5 },
            ],
      isReverseScored: false,
      difficultyLevel: 'moderate',
      irtDiscriminationA: 1.25,
      irtDifficultyB: 0.0,
      difStatus: 'Invariant (Zero Bias)',
    });
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion || !editingQuestion.prompt.trim()) return;
    setIsSaving(true);
    await onSaveQuestion(editingQuestion.sectionId, editingQuestion, isNewQuestion);
    setIsSaving(false);
    setEditingQuestion(null);
  };

  if (editingQuestion) {
    return (
      <div className="max-w-3xl space-y-6">
        <button
          type="button"
          onClick={() => setEditingQuestion(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{tr('Back to 2PL-IRT Item Bank', 'Retour à la banque d’items 2PL-TRI', 'Voltar ao banco de itens 2PL-TRI')}</span>
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white">
              {isNewQuestion
                ? tr('Add Psychometric Item', 'Ajouter un item psychométrique', 'Adicionar item psicométrico')
                : tr(`Calibrate Item: ${editingQuestion.id}`, `Calibrer l’item : ${editingQuestion.id}`, `Calibrar item: ${editingQuestion.id}`)}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'Tune 2PL-IRT discrimination (a), difficulty (b), reverse scoring, and DIF fairness classification.',
                'Ajustez la discrimination 2PL-TRI (a), la difficulté (b), l’inversion de score et la classification d’équité DIF.',
                'Ajuste discriminação 2PL-TRI (a), dificuldade (b), pontuação reversa e classificação de equidade DIF.'
              )}
            </p>
          </div>

          <form onSubmit={handleSaveQuestion} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {tr('Question Prompt', 'Énoncé de l’item', 'Enunciado da questão')}
              </label>
              <textarea
                rows={3}
                required
                value={editingQuestion.prompt}
                onChange={(e) => setEditingQuestion({ ...editingQuestion, prompt: e.target.value })}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Dimension', 'Dimension', 'Dimensão')}
                </label>
                <input
                  type="text"
                  required
                  value={editingQuestion.dimension}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, dimension: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Format', 'Format', 'Formato')}
                </label>
                <select
                  value={editingQuestion.format}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, format: e.target.value as QuestionFormat })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="likert_5">{tr('Likert 5-Point', 'Échelle de Likert 5 points', 'Likert 5 pontos')}</option>
                  <option value="likert_7">{tr('Likert 7-Point', 'Échelle de Likert 7 points', 'Likert 7 pontos')}</option>
                  <option value="multiple_choice">{tr('Multiple Choice', 'Choix multiple', 'Múltipla escolha')}</option>
                  <option value="numerical_problem">{tr('Numerical Problem', 'Problème numérique', 'Problema numérico')}</option>
                  <option value="abstract_pattern">{tr('Abstract Pattern', 'Raisonnement abstrait', 'Padrão abstrato')}</option>
                  <option value="scenario_judgement">{tr('Scenario Judgement', 'Jugement situationnel', 'Julgamento situacional')}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('IRT Discrimination (a)', 'Discrimination TRI (a)', 'Discriminação TRI (a)')}
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.2"
                  max="3.0"
                  value={editingQuestion.irtDiscriminationA ?? 1.2}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      irtDiscriminationA: parseFloat(e.target.value) || 1.2,
                    })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('IRT Difficulty (b)', 'Difficulté TRI (b)', 'Dificuldade TRI (b)')}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="-3.0"
                  max="3.0"
                  value={editingQuestion.irtDifficultyB ?? 0.0}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      irtDifficultyB: parseFloat(e.target.value) || 0.0,
                    })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('DIF Status', 'Statut DIF', 'Status DIF')}
                </label>
                <select
                  value={editingQuestion.difStatus || 'Invariant (Zero Bias)'}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, difStatus: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="Invariant (Zero Bias)">{tr('Invariant (Zero Bias)', 'Invariant (zéro biais)', 'Invariante (viés zero)')}</option>
                  <option value="Under Review">{tr('Under Review', 'En révision', 'Em revisão')}</option>
                  <option value="Quarantined">{tr('Quarantined', 'En quarantaine', 'Em quarentena')}</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editingQuestion.isReverseScored)}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, isReverseScored: e.target.checked })
                }
                className="rounded bg-slate-950 border-none text-teal-400"
              />
              <span>{tr('Reverse-scored psychometric item', 'Item psychométrique à cotation inversée', 'Item psicométrico com pontuação reversa')}</span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                {tr('Cancel', 'Annuler', 'Cancelar')}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
              >
                {isSaving
                  ? tr('Calibrating...', 'Calibrage...', 'Calibrando...')
                  : tr('Save Item', 'Enregistrer l’item', 'Salvar item')}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            {tr('Assessment Engine & 2PL-IRT Item Bank', 'Moteur d’évaluation et banque d’items 2PL-TRI', 'Motor de avaliação e banco de itens 2PL-TRI')}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {tr(
              'Calibrate live psychometric sections, add/edit test items, tune 2PL-IRT parameters (a, b), and verify DIF status.',
              'Calibrez les sections psychométriques, ajoutez ou modifiez les items, ajustez les paramètres 2PL-TRI (a, b) et vérifiez l’équité DIF.',
              'Calibre seções psicométricas, adicione ou edite itens, ajuste parâmetros 2PL-TRI (a, b) e verifique o status DIF.'
            )}
          </p>
        </div>

        <button
          onClick={openNewQuestionForm}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{tr('Add Calibrated Item', 'Ajouter un item calibré', 'Adicionar item calibrado')}</span>
        </button>
      </div>

      {/* Instrument Version & Reliability Registry */}
      <div className="bg-slate-900 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-white mb-4">
          {tr(
            'Published Instrument Batteries & Reliability Norms',
            'Batteries d’instruments publiées et normes de fidélité',
            'Baterias de instrumentos publicadas e normas de confiabilidade'
          )}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-2.5 px-3 font-medium">{tr('Instrument', 'Instrument', 'Instrumento')}</th>
                <th className="py-2.5 px-3 font-medium">{tr('Version', 'Version', 'Versão')}</th>
                <th className="py-2.5 px-3 font-medium">{tr('Scientific Model', 'Modèle scientifique', 'Modelo científico')}</th>
                <th className="py-2.5 px-3 font-medium text-right">{tr('Cronbach’s α', 'Alpha de Cronbach', 'Alfa de Cronbach')}</th>
                <th className="py-2.5 px-3 font-medium text-right">{tr('Est. Time', 'Durée est.', 'Tempo est.')}</th>
              </tr>
            </thead>
            <tbody>
              {ASSESSMENT_METADATA_LIST.map((inst) => (
                <tr key={inst.id} className="hover:bg-slate-850/40">
                  <td className="py-3 px-3 font-semibold text-white">{inst.title}</td>
                  <td className="py-3 px-3 font-mono text-slate-400">{inst.version}</td>
                  <td className="py-3 px-3 text-slate-300">{inst.scientificModel}</td>
                  <td className="py-3 px-3 font-mono text-right text-teal-400 tabular-nums font-semibold">
                    α = {inst.reliabilityAlpha.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 font-mono text-right text-slate-300 tabular-nums">
                    {inst.targetMinutes} min
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section Switcher & Timing Toggle */}
      <div className="flex flex-wrap items-center gap-2">
        {sections.map((sec) => (
          <button
            key={sec.id}
            onClick={() => setActiveSectionId(sec.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors tabular-nums ${
              selectedSection?.id === sec.id
                ? 'bg-slate-800 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            {sec.title} ({sec.questions.length})
          </button>
        ))}
      </div>

      {/* Selected Section Metadata Bar */}
      {selectedSection && (
        <div className="bg-slate-900 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-bold text-white">{selectedSection.title}</span>
            </div>
            <p className="text-xs text-slate-400">{selectedSection.scientificFoundation}</p>
          </div>

          <div className="flex items-center gap-4 shrink-0 text-xs">
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedSection.isTimed}
                onChange={(e) =>
                  onUpdateSectionMeta({ ...selectedSection, isTimed: e.target.checked })
                }
                className="rounded bg-slate-950 border-none text-teal-400"
              />
              <span>{tr('Strict Timer', 'Minuteur strict', 'Cronômetro estrito')}</span>
            </label>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">{tr('Minutes:', 'Minutes :', 'Minutos:')}</span>
              <input
                type="number"
                min={1}
                max={45}
                value={selectedSection.estimatedMinutes}
                onChange={(e) =>
                  onUpdateSectionMeta({
                    ...selectedSection,
                    estimatedMinutes: Number(e.target.value) || 5,
                  })
                }
                className="w-16 bg-slate-950 rounded-lg px-2 py-1 text-xs text-white font-mono tabular-nums focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* Question Bank Table */}
      {selectedSection && (
        <div className="bg-slate-900 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-slate-400 bg-slate-950/50">
                  <th className="py-3 px-4 font-medium">{tr('Item ID & Dimension', 'ID et dimension', 'ID e dimensão')}</th>
                  <th className="py-3 px-4 font-medium">{tr('Prompt', 'Énoncé', 'Enunciado')}</th>
                  <th className="py-3 px-4 font-medium">{tr('Format', 'Format', 'Formato')}</th>
                  <th className="py-3 px-4 font-medium text-right">{tr('2PL-IRT (a / b)', '2PL-TRI (a / b)', '2PL-TRI (a / b)')}</th>
                  <th className="py-3 px-4 font-medium">{tr('DIF Status', 'Statut DIF', 'Status DIF')}</th>
                  <th className="py-3 px-4 font-medium text-right">{tr('Actions', 'Actions', 'Ações')}</th>
                </tr>
              </thead>
              <tbody>
                {selectedSection.questions.map((q) => {
                  const cellPad = compactTables ? 'py-2' : 'py-3';
                  return (
                    <tr key={q.id} className="hover:bg-slate-850/40">
                      <td className={`${cellPad} px-4`}>
                        <div className="font-mono text-white font-semibold">{q.id}</div>
                        <div className="text-[11px] text-teal-400 capitalize">{q.dimension}</div>
                      </td>
                      <td className={`${cellPad} px-4 text-slate-200 max-w-md`}>
                        <div className="line-clamp-2">{q.prompt}</div>
                        {q.isReverseScored && (
                          <span className="text-[10px] font-mono text-amber-400">
                            {tr('Reverse-Scored', 'Cotation inversée', 'Pontuação reversa')}
                          </span>
                        )}
                      </td>
                      <td className={`${cellPad} px-4 font-mono text-slate-400 text-[11px]`}>{q.format}</td>
                      <td className={`${cellPad} px-4 text-right font-mono tabular-nums text-slate-300`}>
                        a={(q.irtDiscriminationA ?? 1.2).toFixed(2)} · b={(q.irtDifficultyB ?? 0).toFixed(2)}
                      </td>
                      <td className={`${cellPad} px-4`}>
                        <span
                          className={`font-mono text-[11px] ${
                            (q.difStatus || '').includes('Quarantined')
                              ? 'text-rose-400'
                              : (q.difStatus || '').includes('Review')
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          {difStatusLabel(q.difStatus)}
                        </span>
                      </td>
                      <td className={`${cellPad} px-4 text-right`}>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setIsNewQuestion(false);
                              setEditingQuestion({ ...q });
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-950"
                            title={tr('Edit psychometric item', 'Modifier l’item', 'Editar item psicométrico')}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteQuestion(selectedSection.id, q.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-950"
                            title={tr('Delete item', 'Supprimer l’item', 'Excluir item')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
