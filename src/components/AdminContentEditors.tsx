import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  Pencil,
  X,
  ArrowUpRight,
  FileText,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext.tsx';
import {
  CapabilityPillar,
  CaseStudy,
  Certification,
  EngagementTier,
  ProfileContent,
  StartingPoint,
} from '../types/index.ts';

function slugId(prefix: string, seed: string): string {
  const clean = seed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${prefix}-${clean || Date.now()}`;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0f1117] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-colors';

const labelCls = 'block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5';

const categoryLabel: Record<CaseStudy['category'], string> = {
  migration: 'Delivery & Migrations',
  itsm: 'ITSM & Incident Ops',
  security: 'Governance & Licensing',
  multiclient: 'Multi-Client Architecture',
};

export const CaseStudiesEditor: React.FC<{ onSaved: (msg: string) => void }> = ({ onSaved }) => {
  const { caseStudies, saveCaseStudy, deleteCaseStudy } = useSiteData();
  const [editing, setEditing] = useState<CaseStudy | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const startNew = () => {
    const nextNum = String(caseStudies.length + 1).padStart(2, '0');
    setEditing({
      id: `case-${Date.now()}`,
      number: nextNum,
      category: 'migration',
      sector: { en: 'Enterprise Delivery', uk: 'Enterprise Delivery' },
      title: { en: '', uk: '' },
      context: { en: '', uk: '' },
      intervention: { en: '', uk: '' },
      outcome: { en: '', uk: '' },
      metric: { value: '', label: { en: '', uk: '' } },
      technicalHighlights: { en: [''], uk: [] },
      tools: ['Jira Cloud', 'Confluence'],
      sortOrder: caseStudies.length + 1,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await saveCaseStudy(editing, editing.sortOrder ?? caseStudies.length + 1);
      onSaved('Case study saved to Firestore.');
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Selected Work & Experience
          </h2>
          <p className="text-sm text-neutral-500 mt-0.5">
            Manage anonymized client engagements displayed on the portfolio (<span className="font-mono tabular-nums">{caseStudies.length}</span> entries).
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Case Study</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div
          className={`${
            editing ? 'xl:col-span-6' : 'xl:col-span-12'
          } border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#14171f] overflow-hidden`}
        >
          {caseStudies.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-neutral-500">No case studies configured yet.</p>
              <button
                type="button"
                onClick={startNew}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Case Study</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 bg-neutral-50/80 dark:bg-[#111319]">
                    <th className="py-2.5 px-4 w-14">#</th>
                    <th className="py-2.5 px-4">Engagement Title & Sector</th>
                    {!editing && <th className="py-2.5 px-4 hidden md:table-cell">Category</th>}
                    {!editing && <th className="py-2.5 px-4 hidden lg:table-cell text-right">Outcome Metric</th>}
                    <th className="py-2.5 px-4 text-right w-36">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-sm">
                  {caseStudies.map((cs, idx) => {
                    const isSelected = editing?.id === cs.id;
                    return (
                      <tr
                        key={cs.id}
                        className={`transition-colors ${
                          isSelected
                            ? 'bg-blue-50/60 dark:bg-blue-950/20'
                            : 'hover:bg-neutral-50/80 dark:hover:bg-neutral-900/40'
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-blue-600 dark:text-blue-400 font-semibold align-top">
                          {cs.number}
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-medium text-neutral-900 dark:text-neutral-100 leading-snug">
                            {cs.title.en}
                          </div>
                          <div className="text-xs text-neutral-500 mt-1 flex flex-wrap items-center gap-1.5">
                            <span>{cs.sector.en}</span>
                            {editing && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{categoryLabel[cs.category]}</span>
                              </>
                            )}
                          </div>
                        </td>
                        {!editing && (
                          <td className="py-3.5 px-4 hidden md:table-cell text-xs text-neutral-600 dark:text-neutral-400 align-top whitespace-nowrap">
                            {categoryLabel[cs.category]}
                          </td>
                        )}
                        {!editing && (
                          <td className="py-3.5 px-4 hidden lg:table-cell text-right font-mono tabular-nums text-xs text-neutral-700 dark:text-neutral-300 align-top whitespace-nowrap">
                            {cs.metric?.value || '—'}
                          </td>
                        )}
                        <td className="py-3.5 px-4 text-right align-top">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setEditing({ ...cs, sortOrder: cs.sortOrder ?? idx + 1 });
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-md hover:border-blue-500 text-neutral-700 dark:text-neutral-200 cursor-pointer whitespace-nowrap"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            {confirmDeleteId === cs.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteCaseStudy(cs.id);
                                  if (editing?.id === cs.id) setEditing(null);
                                  setConfirmDeleteId(null);
                                  onSaved('Case study deleted.');
                                }}
                                className="px-2.5 py-1.5 text-xs font-medium bg-red-600 hover:bg-red-700 text-white rounded-md cursor-pointer whitespace-nowrap"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(cs.id)}
                                className="p-1.5 text-neutral-400 hover:text-red-600 rounded-md cursor-pointer"
                                title="Delete case study"
                                aria-label="Delete case study"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="xl:col-span-6 xl:sticky xl:top-24 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {caseStudies.some((c) => c.id === editing.id) ? `Edit Case Study #${editing.number}` : 'New Case Study'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                aria-label="Close editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className={labelCls}>Number</label>
                <input
                  type="text"
                  required
                  value={editing.number}
                  onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div className="col-span-2 sm:col-span-2">
                <label className={labelCls}>Category</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as CaseStudy['category'] })}
                  className={inputCls}
                >
                  <option value="migration">Delivery & Migrations</option>
                  <option value="itsm">ITSM & Incident Ops</option>
                  <option value="security">Governance & Licensing</option>
                  <option value="multiclient">Multi-Client Architecture</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Sort Order</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={editing.sortOrder ?? 1}
                  onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Sector</label>
                <input
                  type="text"
                  required
                  value={editing.sector.en}
                  onChange={(e) => setEditing({ ...editing, sector: { ...editing.sector, en: e.target.value } })}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Title *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editing.title.en}
                  onChange={(e) => setEditing({ ...editing, title: { ...editing.title, en: e.target.value } })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className={labelCls}>Context *</label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  value={editing.context.en}
                  onChange={(e) => setEditing({ ...editing, context: { ...editing.context, en: e.target.value } })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Intervention *</label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  value={editing.intervention.en}
                  onChange={(e) => setEditing({ ...editing, intervention: { ...editing.intervention, en: e.target.value } })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Outcome *</label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  value={editing.outcome.en}
                  onChange={(e) => setEditing({ ...editing, outcome: { ...editing.outcome, en: e.target.value } })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Metric Value</label>
                <input
                  type="text"
                  placeholder="-40%"
                  value={editing.metric?.value || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      metric: { value: e.target.value, label: editing.metric?.label || { en: '', uk: '' } },
                    })
                  }
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Metric Label</label>
                <input
                  type="text"
                  value={editing.metric?.label.en || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      metric: { value: editing.metric?.value || '', label: { en: e.target.value, uk: editing.metric?.label.uk || '' } },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Tools (comma separated)</label>
              <input
                type="text"
                value={editing.tools.join(', ')}
                onChange={(e) =>
                  setEditing({ ...editing, tools: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
                }
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Technical Highlights (one per line)</label>
              <textarea
                rows={3}
                value={editing.technicalHighlights.en.join('\n')}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    technicalHighlights: {
                      ...editing.technicalHighlights,
                      en: e.target.value.split('\n'),
                    },
                  })
                }
                className={inputCls}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Case Study'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export const ExpertiseEditor: React.FC<{ onSaved: (msg: string) => void }> = ({ onSaved }) => {
  const { pillars, startingPoints, savePillar, deletePillar, saveStartingPoint, deleteStartingPoint } = useSiteData();
  const [editingPillar, setEditingPillar] = useState<(CapabilityPillar & { id: string }) | null>(null);
  const [editingPoint, setEditingPoint] = useState<StartingPoint | null>(null);
  const [confirmDeletePillarId, setConfirmDeletePillarId] = useState<string | null>(null);
  const [confirmDeletePointId, setConfirmDeletePointId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
          Expertise & Starting Points
        </h2>
        <p className="text-sm text-neutral-500 mt-0.5">
          Manage your core capability pillars alongside common client starting points and remedies.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Capability Pillars */}
        <section className="xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Capability Pillars (<span className="font-mono tabular-nums">{pillars.length}</span>)
              </h3>
              <p className="text-xs text-neutral-500">Core expertise domains shown in the Expertise grid.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingPillar({
                  id: `pillar-0${pillars.length + 1}`,
                  number: String(pillars.length + 1).padStart(2, '0'),
                  title: { en: '', uk: '' },
                  description: { en: '', uk: '' },
                  items: { en: [''], uk: [] },
                  sortOrder: pillars.length + 1,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Pillar</span>
            </button>
          </div>

          {editingPillar && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                try {
                  await savePillar(editingPillar, editingPillar.sortOrder ?? pillars.length + 1);
                  onSaved('Capability pillar saved.');
                  setEditingPillar(null);
                } finally {
                  setSaving(false);
                }
              }}
              className="p-5 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-[#14171f] space-y-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  {pillars.some((p) => (p.id || `pillar-${p.number}`) === editingPillar.id)
                    ? `Edit Pillar ${editingPillar.number}`
                    : 'New Capability Pillar'}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingPillar(null)}
                  className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Number</label>
                  <input
                    type="text"
                    required
                    value={editingPillar.number}
                    onChange={(e) => setEditingPillar({ ...editingPillar, number: e.target.value })}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Pillar Title *</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={editingPillar.title.en}
                    onChange={(e) =>
                      setEditingPillar({ ...editingPillar, title: { ...editingPillar.title, en: e.target.value } })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Description *</label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  value={editingPillar.description.en}
                  onChange={(e) =>
                    setEditingPillar({
                      ...editingPillar,
                      description: { ...editingPillar.description, en: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Bullet Points (one per line)</label>
                <textarea
                  rows={3}
                  value={editingPillar.items.en.join('\n')}
                  onChange={(e) =>
                    setEditingPillar({
                      ...editingPillar,
                      items: { ...editingPillar.items, en: e.target.value.split('\n') },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPillar(null)}
                  className="px-3 py-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Pillar'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#14171f]">
            {pillars.map((p, idx) => {
              const pid = p.id || `pillar-${p.number}`;
              return (
                <div key={pid} className="p-4 flex items-center justify-between gap-3 hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40 transition-colors">
                  <div className="min-w-0">
                    <div className="text-xs font-mono tabular-nums text-neutral-500">
                      Pillar {p.number} · {p.items.en.length} focus areas
                    </div>
                    <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate mt-0.5">
                      {p.title.en}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeletePillarId(null);
                        setEditingPillar({ ...p, id: pid, sortOrder: p.sortOrder ?? idx + 1 });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-md hover:border-blue-500 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    {confirmDeletePillarId === pid ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await deletePillar(pid);
                          setConfirmDeletePillarId(null);
                          onSaved('Capability pillar deleted.');
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded-md cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeletePillarId(pid)}
                        className="p-1.5 text-neutral-400 hover:text-red-500 rounded-md cursor-pointer"
                        title="Delete pillar"
                        aria-label="Delete pillar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Typical Starting Points */}
        <section className="xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Typical Starting Points (<span className="font-mono tabular-nums">{startingPoints.length}</span>)
              </h3>
              <p className="text-xs text-neutral-500">Common symptoms and remedies shown in the Expertise accordion.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingPoint({
                  id: `point-${Date.now()}`,
                  title: { en: '', uk: '' },
                  description: { en: '', uk: '' },
                  remedy: { en: '', uk: '' },
                  sortOrder: startingPoints.length + 1,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Starting Point</span>
            </button>
          </div>

          {editingPoint && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                try {
                  await saveStartingPoint(editingPoint, editingPoint.sortOrder ?? startingPoints.length + 1);
                  onSaved('Starting point saved.');
                  setEditingPoint(null);
                } finally {
                  setSaving(false);
                }
              }}
              className="p-5 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-[#14171f] space-y-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  {startingPoints.some((sp) => sp.id === editingPoint.id)
                    ? 'Edit Starting Point'
                    : 'New Starting Point'}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingPoint(null)}
                  className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className={labelCls}>Symptom Title *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editingPoint.title.en}
                  onChange={(e) => setEditingPoint({ ...editingPoint, title: { ...editingPoint.title, en: e.target.value } })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Symptom Description *</label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  value={editingPoint.description.en}
                  onChange={(e) =>
                    setEditingPoint({ ...editingPoint, description: { ...editingPoint.description, en: e.target.value } })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Architectural Remedy *</label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  value={editingPoint.remedy.en}
                  onChange={(e) =>
                    setEditingPoint({ ...editingPoint, remedy: { ...editingPoint.remedy, en: e.target.value } })
                  }
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPoint(null)}
                  className="px-3 py-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Starting Point'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#14171f]">
            {startingPoints.map((sp, idx) => (
              <div key={sp.id} className="p-4 flex items-center justify-between gap-3 hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40 transition-colors">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                    {sp.title.en}
                  </div>
                  <div className="text-xs text-neutral-500 truncate mt-0.5">{sp.description.en}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeletePointId(null);
                      setEditingPoint({ ...sp, sortOrder: sp.sortOrder ?? idx + 1 });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-md hover:border-blue-500 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  {confirmDeletePointId === sp.id ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteStartingPoint(sp.id);
                        setConfirmDeletePointId(null);
                        onSaved('Starting point deleted.');
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded-md cursor-pointer"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePointId(sp.id)}
                      className="p-1.5 text-neutral-400 hover:text-red-500 rounded-md cursor-pointer"
                      title="Delete starting point"
                      aria-label="Delete starting point"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export const EngagementTiersEditor: React.FC<{ onSaved: (msg: string) => void }> = ({ onSaved }) => {
  const { engagementTiers, saveEngagementTier, deleteEngagementTier } = useSiteData();
  const [editing, setEditing] = useState<(EngagementTier & { id: string }) | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Engagement Models
          </h2>
          <p className="text-sm text-neutral-500 mt-0.5">
            Manage service formats, target teams, and deliverables (<span className="font-mono tabular-nums">{engagementTiers.length}</span> formats).
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: `tier-0${engagementTiers.length + 1}`,
              number: String(engagementTiers.length + 1).padStart(2, '0'),
              title: { en: '', uk: '' },
              description: { en: '', uk: '' },
              idealFor: { en: '', uk: '' },
              deliverables: { en: [''], uk: [] },
              sortOrder: engagementTiers.length + 1,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Engagement Format</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div
          className={`${
            editing ? 'xl:col-span-6' : 'xl:col-span-12'
          } divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#14171f]`}
        >
          {engagementTiers.map((tier, idx) => {
            const tid = tier.id || `tier-${tier.number}`;
            const isSelected = editing?.id === tid;
            return (
              <div
                key={tid}
                className={`p-4 sm:px-5 flex items-center justify-between gap-4 transition-colors ${
                  isSelected ? 'bg-blue-50/60 dark:bg-blue-950/20' : 'hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-mono tabular-nums text-neutral-500">
                    Format {tier.number} · {tier.deliverables.en.length} deliverables
                  </div>
                  <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate mt-0.5">
                    {tier.title.en}
                  </div>
                  {tier.description.en && (
                    <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">{tier.description.en}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null);
                      setEditing({ ...tier, id: tid, sortOrder: tier.sortOrder ?? idx + 1 });
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-md hover:border-blue-500 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  {confirmDeleteId === tid ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteEngagementTier(tid);
                        if (editing?.id === tid) setEditing(null);
                        setConfirmDeleteId(null);
                        onSaved('Engagement tier deleted.');
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded-md cursor-pointer"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(tid)}
                      className="p-1.5 text-neutral-400 hover:text-red-500 rounded-md cursor-pointer"
                      title="Delete engagement format"
                      aria-label="Delete engagement format"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {editing && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                await saveEngagementTier(editing, editing.sortOrder ?? engagementTiers.length + 1);
                onSaved('Engagement tier saved.');
                setEditing(null);
              } finally {
                setSaving(false);
              }
            }}
            className="xl:col-span-6 xl:sticky xl:top-24 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {engagementTiers.some((t) => (t.id || `tier-${t.number}`) === editing.id)
                  ? `Edit Format ${editing.number}`
                  : 'New Engagement Format'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                aria-label="Close editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Format #</label>
                <input
                  type="text"
                  required
                  value={editing.number}
                  onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Title *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editing.title.en}
                  onChange={(e) => setEditing({ ...editing, title: { ...editing.title, en: e.target.value } })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Description *</label>
              <textarea
                rows={2}
                required
                minLength={5}
                value={editing.description.en}
                onChange={(e) => setEditing({ ...editing, description: { ...editing.description, en: e.target.value } })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Ideal For</label>
              <input
                type="text"
                value={editing.idealFor.en}
                onChange={(e) => setEditing({ ...editing, idealFor: { ...editing.idealFor, en: e.target.value } })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Deliverables (one per line)</label>
              <textarea
                rows={4}
                value={editing.deliverables.en.join('\n')}
                onChange={(e) =>
                  setEditing({ ...editing, deliverables: { ...editing.deliverables, en: e.target.value.split('\n') } })
                }
                className={inputCls}
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Tier'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export const CredentialsEditor: React.FC<{ onSaved: (msg: string) => void }> = ({ onSaved }) => {
  const { certifications, saveCertification, deleteCertification } = useSiteData();
  const [editing, setEditing] = useState<Certification | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Atlassian Certifications
          </h2>
          <p className="text-sm text-neutral-500 mt-0.5">
            Manage credential listings and CertMetrics verification links (<span className="font-mono tabular-nums">{certifications.length}</span> credentials).
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: slugId('cert', String(Date.now())),
              number: String(certifications.length + 1).padStart(2, '0'),
              title: '',
              code: '',
              verifyUrl: '',
              issuedBy: 'Atlassian',
              skills: ['Jira Cloud', 'Governance'],
              sortOrder: certifications.length + 1,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Certification</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div
          className={`${
            editing ? 'xl:col-span-6' : 'xl:col-span-12'
          } border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#14171f] overflow-hidden`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 bg-neutral-50/80 dark:bg-[#111319]">
                  <th className="py-2.5 px-4 w-14">#</th>
                  <th className="py-2.5 px-4">Certification</th>
                  <th className="py-2.5 px-4 hidden sm:table-cell">Code</th>
                  <th className="py-2.5 px-4 hidden md:table-cell">Verification</th>
                  <th className="py-2.5 px-4 text-right w-32">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-sm">
                {certifications.map((cert, idx) => {
                  const isSelected = editing?.id === cert.id;
                  return (
                    <tr
                      key={cert.id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-blue-50/60 dark:bg-blue-950/20'
                          : 'hover:bg-neutral-50/80 dark:hover:bg-neutral-900/40'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-neutral-500 align-top">
                        {cert.number}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-neutral-900 dark:text-neutral-100 align-top">
                        {cert.title}
                      </td>
                      <td className="py-3.5 px-4 hidden sm:table-cell font-mono text-xs text-neutral-600 dark:text-neutral-400 align-top whitespace-nowrap">
                        {cert.code || '—'}
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell text-xs align-top whitespace-nowrap">
                        {cert.verifyUrl ? (
                          <a
                            href={cert.verifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            <span>CertMetrics</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-neutral-500">
                            <FileText className="w-3 h-3" />
                            <span>File on record</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right align-top">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              setEditing({ ...cert, sortOrder: cert.sortOrder ?? idx + 1 });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-md hover:border-blue-500 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          {confirmDeleteId === cert.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteCertification(cert.id);
                                if (editing?.id === cert.id) setEditing(null);
                                setConfirmDeleteId(null);
                                onSaved('Certification deleted.');
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded-md cursor-pointer"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(cert.id)}
                              className="p-1.5 text-neutral-400 hover:text-red-500 rounded-md cursor-pointer"
                              title="Delete certification"
                              aria-label="Delete certification"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {editing && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                await saveCertification(editing, editing.sortOrder ?? certifications.length + 1);
                onSaved('Certification saved.');
                setEditing(null);
              } finally {
                setSaving(false);
              }
            }}
            className="xl:col-span-6 xl:sticky xl:top-24 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {certifications.some((c) => c.id === editing.id) ? 'Edit Certification' : 'New Certification'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                aria-label="Close editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className={labelCls}>Number</label>
                <input
                  type="text"
                  required
                  value={editing.number}
                  onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Code (e.g. ACP-JCA)</label>
                <input
                  type="text"
                  value={editing.code || ''}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Issued By</label>
                <input
                  type="text"
                  required
                  value={editing.issuedBy}
                  onChange={(e) => setEditing({ ...editing, issuedBy: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Certification Title *</label>
              <input
                type="text"
                required
                minLength={3}
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Verify URL (blank if file-only)</label>
                <input
                  type="url"
                  value={editing.verifyUrl || ''}
                  onChange={(e) => setEditing({ ...editing, verifyUrl: e.target.value })}
                  placeholder="https://cp.certmetrics.com/..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Skills (comma separated)</label>
                <input
                  type="text"
                  value={editing.skills.join(', ')}
                  onChange={(e) =>
                    setEditing({ ...editing, skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Certification'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export const ProfileContentEditor: React.FC<{ onSaved: (msg: string) => void }> = ({ onSaved }) => {
  const { profileContent, saveProfileContent } = useSiteData();
  const [draft, setDraft] = useState<ProfileContent>(profileContent);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(profileContent);
  }, [profileContent]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfileContent(draft);
      onSaved('Hero metrics and About section updated.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Hero & About Copy
          </h2>
          <p className="text-sm text-neutral-500 mt-0.5">
            Update experience counters, About headline, consultant bio, and operating principles.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Hero & About'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Hero Metrics & About Copy */}
        <div className="xl:col-span-5 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-5">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 pb-3 border-b border-neutral-200 dark:border-neutral-800">
            Hero Stats & Bio Narrative
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Experience Years</label>
              <input
                type="text"
                required
                value={draft.heroYears}
                onChange={(e) => setDraft({ ...draft, heroYears: e.target.value })}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Certification Count</label>
              <input
                type="text"
                required
                value={draft.heroCertCount}
                onChange={(e) => setDraft({ ...draft, heroCertCount: e.target.value })}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>About Headline</label>
            <input
              type="text"
              required
              value={draft.aboutHeadlineEn}
              onChange={(e) => setDraft({ ...draft, aboutHeadlineEn: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>About Lead Bio</label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={draft.aboutLeadEn}
              onChange={(e) => setDraft({ ...draft, aboutLeadEn: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        {/* Right: Operating Principles */}
        <div className="xl:col-span-7 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Operating Principles (<span className="font-mono tabular-nums">{draft.principles.length}</span>)
              </h3>
              <p className="text-xs text-neutral-500">Up to 6 core engineering principles shown in the About grid.</p>
            </div>
            {draft.principles.length < 6 && (
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    principles: [
                      ...draft.principles,
                      { titleEn: '', titleUk: '', descEn: '', descUk: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 hover:border-blue-500 rounded-md text-neutral-700 dark:text-neutral-200 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Principle</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {draft.principles.map((p, idx) => (
              <div key={idx} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono tabular-nums text-neutral-500">
                    Principle 0{idx + 1}
                  </span>
                  {draft.principles.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          principles: draft.principles.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-neutral-400 hover:text-red-500 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="Principle Title"
                  value={p.titleEn}
                  onChange={(e) => {
                    const next = [...draft.principles];
                    next[idx] = { ...next[idx], titleEn: e.target.value };
                    setDraft({ ...draft, principles: next });
                  }}
                  className={inputCls}
                />
                <textarea
                  rows={2}
                  required
                  placeholder="Description"
                  value={p.descEn}
                  onChange={(e) => {
                    const next = [...draft.principles];
                    next[idx] = { ...next[idx], descEn: e.target.value };
                    setDraft({ ...draft, principles: next });
                  }}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
};
