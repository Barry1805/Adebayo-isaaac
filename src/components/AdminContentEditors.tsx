import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  Pencil,
  X,
  ArrowUpRight,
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
      sector: { en: 'Enterprise Delivery', uk: 'Корпоративні системи' },
      title: { en: '', uk: '' },
      context: { en: '', uk: '' },
      intervention: { en: '', uk: '' },
      outcome: { en: '', uk: '' },
      metric: { value: '', label: { en: '', uk: '' } },
      technicalHighlights: { en: [''], uk: [''] },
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Selected Work & Experience ({caseStudies.length})
          </h3>
          <p className="text-xs text-neutral-500">
            Manage anonymized client engagements displayed in the Selected Work section.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Case Study</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="p-5 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50/30 dark:bg-blue-950/15 space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
            <span className="text-xs font-mono uppercase text-blue-600 dark:text-blue-400">
              {caseStudies.some((c) => c.id === editing.id) ? 'Edit Case Study' : 'New Case Study'}
            </span>
            <button type="button" onClick={() => setEditing(null)} className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Number</label>
              <input
                type="text"
                required
                value={editing.number}
                onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Category</label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value as CaseStudy['category'] })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              >
                <option value="migration">Delivery & Migrations</option>
                <option value="itsm">ITSM & Incident Ops</option>
                <option value="security">Governance & Licensing</option>
                <option value="multiclient">Multi-Client Architecture</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Sector (EN)</label>
              <input
                type="text"
                required
                value={editing.sector.en}
                onChange={(e) => setEditing({ ...editing, sector: { ...editing.sector, en: e.target.value } })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Sort Order</label>
              <input
                type="number"
                min={0}
                max={999}
                value={editing.sortOrder ?? 1}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Title (EN) *</label>
              <input
                type="text"
                required
                minLength={3}
                value={editing.title.en}
                onChange={(e) => setEditing({ ...editing, title: { ...editing.title, en: e.target.value } })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Title (UK)</label>
              <input
                type="text"
                value={editing.title.uk}
                onChange={(e) => setEditing({ ...editing, title: { ...editing.title, uk: e.target.value } })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Context (EN) *</label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={editing.context.en}
                onChange={(e) => setEditing({ ...editing, context: { ...editing.context, en: e.target.value } })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Intervention (EN) *</label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={editing.intervention.en}
                onChange={(e) => setEditing({ ...editing, intervention: { ...editing.intervention, en: e.target.value } })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Outcome (EN) *</label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={editing.outcome.en}
                onChange={(e) => setEditing({ ...editing, outcome: { ...editing.outcome, en: e.target.value } })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Metric Value (e.g. -40%)</label>
              <input
                type="text"
                value={editing.metric?.value || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    metric: { value: e.target.value, label: editing.metric?.label || { en: '', uk: '' } },
                  })
                }
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Metric Label (EN)</label>
              <input
                type="text"
                value={editing.metric?.label.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    metric: { value: editing.metric?.value || '', label: { en: e.target.value, uk: editing.metric?.label.uk || '' } },
                  })
                }
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Tools (comma separated)</label>
              <input
                type="text"
                value={editing.tools.join(', ')}
                onChange={(e) =>
                  setEditing({ ...editing, tools: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
                }
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">
              Technical Highlights (EN, one per line)
            </label>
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
              className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-1.5 text-xs text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Case Study'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#161619]">
        {caseStudies.map((cs, idx) => (
          <div key={cs.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-500">
                <span className="font-semibold text-blue-600 dark:text-blue-400">{cs.number}</span>
                <span>·</span>
                <span>{cs.category}</span>
                <span>·</span>
                <span>{cs.sector.en}</span>
              </div>
              <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate mt-0.5">
                {cs.title.en}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing({ ...cs, sortOrder: cs.sortOrder ?? idx + 1 })}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700 rounded hover:border-blue-500 text-neutral-700 dark:text-neutral-300 cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit</span>
              </button>
              {confirmDeleteId === cs.id ? (
                <button
                  type="button"
                  onClick={async () => {
                    await deleteCaseStudy(cs.id);
                    setConfirmDeleteId(null);
                    onSaved('Case study deleted.');
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded cursor-pointer"
                >
                  Confirm Delete
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(cs.id)}
                  className="p-1.5 text-neutral-400 hover:text-red-500 rounded cursor-pointer"
                  title="Delete case study"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ExpertiseEditor: React.FC<{ onSaved: (msg: string) => void }> = ({ onSaved }) => {
  const { pillars, startingPoints, savePillar, deletePillar, saveStartingPoint, deleteStartingPoint } = useSiteData();
  const [editingPillar, setEditingPillar] = useState<(CapabilityPillar & { id: string }) | null>(null);
  const [editingPoint, setEditingPoint] = useState<StartingPoint | null>(null);
  const [confirmDeletePointId, setConfirmDeletePointId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <div className="space-y-8">
      {/* Capability Pillars */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Expertise Capability Pillars ({pillars.length})
            </h3>
            <p className="text-xs text-neutral-500">Edit the core expertise domains shown in the Expertise grid.</p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditingPillar({
                id: `pillar-0${pillars.length + 1}`,
                number: String(pillars.length + 1).padStart(2, '0'),
                title: { en: '', uk: '' },
                description: { en: '', uk: '' },
                items: { en: [''], uk: [''] },
                sortOrder: pillars.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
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
            className="p-5 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50/30 dark:bg-blue-950/15 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Number</label>
                <input
                  type="text"
                  required
                  value={editingPillar.number}
                  onChange={(e) => setEditingPillar({ ...editingPillar, number: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Pillar Title (EN) *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editingPillar.title.en}
                  onChange={(e) =>
                    setEditingPillar({ ...editingPillar, title: { ...editingPillar.title, en: e.target.value } })
                  }
                  className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Description (EN) *</label>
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
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">
                Bullet Points (EN, one per line)
              </label>
              <textarea
                rows={3}
                value={editingPillar.items.en.join('\n')}
                onChange={(e) =>
                  setEditingPillar({
                    ...editingPillar,
                    items: { ...editingPillar.items, en: e.target.value.split('\n') },
                  })
                }
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingPillar(null)} className="px-3 py-1.5 text-xs text-neutral-500">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Pillar'}
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#161619]">
          {pillars.map((p, idx) => {
            const pid = p.id || `pillar-${p.number}`;
            return (
              <div key={pid} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-neutral-500">PILLAR {p.number}</div>
                  <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">{p.title.en}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingPillar({ ...p, id: pid, sortOrder: p.sortOrder ?? idx + 1 })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700 rounded hover:border-blue-500 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deletePillar(pid);
                      onSaved('Capability pillar deleted.');
                    }}
                    className="p-1.5 text-neutral-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Typical Starting Points */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Typical Starting Points ({startingPoints.length})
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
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
            className="p-5 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50/30 dark:bg-blue-950/15 space-y-3"
          >
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Symptom Title (EN) *</label>
              <input
                type="text"
                required
                minLength={3}
                value={editingPoint.title.en}
                onChange={(e) => setEditingPoint({ ...editingPoint, title: { ...editingPoint.title, en: e.target.value } })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Symptom Description (EN) *</label>
              <textarea
                rows={2}
                required
                minLength={5}
                value={editingPoint.description.en}
                onChange={(e) =>
                  setEditingPoint({ ...editingPoint, description: { ...editingPoint.description, en: e.target.value } })
                }
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Architectural Remedy (EN) *</label>
              <textarea
                rows={2}
                required
                minLength={5}
                value={editingPoint.remedy.en}
                onChange={(e) =>
                  setEditingPoint({ ...editingPoint, remedy: { ...editingPoint.remedy, en: e.target.value } })
                }
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingPoint(null)} className="px-3 py-1.5 text-xs text-neutral-500">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Starting Point'}
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#161619]">
          {startingPoints.map((sp, idx) => (
            <div key={sp.id} className="p-4 flex items-center justify-between gap-3">
              <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">{sp.title.en}</div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingPoint({ ...sp, sortOrder: sp.sortOrder ?? idx + 1 })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700 rounded hover:border-blue-500 cursor-pointer"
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
                    className="px-2.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded cursor-pointer"
                  >
                    Confirm
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePointId(sp.id)}
                    className="p-1.5 text-neutral-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const EngagementTiersEditor: React.FC<{ onSaved: (msg: string) => void }> = ({ onSaved }) => {
  const { engagementTiers, saveEngagementTier, deleteEngagementTier } = useSiteData();
  const [editing, setEditing] = useState<(EngagementTier & { id: string }) | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Engagement Models ({engagementTiers.length})
          </h3>
          <p className="text-xs text-neutral-500">Manage service packages and deliverables.</p>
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
              deliverables: { en: [''], uk: [''] },
              sortOrder: engagementTiers.length + 1,
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Engagement Format</span>
        </button>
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
          className="p-5 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50/30 dark:bg-blue-950/15 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Format #</label>
              <input
                type="text"
                required
                value={editing.number}
                onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Title (EN) *</label>
              <input
                type="text"
                required
                minLength={3}
                value={editing.title.en}
                onChange={(e) => setEditing({ ...editing, title: { ...editing.title, en: e.target.value } })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Description (EN) *</label>
            <textarea
              rows={2}
              required
              minLength={5}
              value={editing.description.en}
              onChange={(e) => setEditing({ ...editing, description: { ...editing.description, en: e.target.value } })}
              className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Deliverables (EN, one per line)</label>
            <textarea
              rows={3}
              value={editing.deliverables.en.join('\n')}
              onChange={(e) =>
                setEditing({ ...editing, deliverables: { ...editing.deliverables, en: e.target.value.split('\n') } })
              }
              className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-1.5 text-xs text-neutral-500">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Tier'}
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#161619]">
        {engagementTiers.map((tier, idx) => {
          const tid = tier.id || `tier-${tier.number}`;
          return (
            <div key={tid} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-neutral-500">FORMAT {tier.number}</div>
                <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">{tier.title.en}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing({ ...tier, id: tid, sortOrder: tier.sortOrder ?? idx + 1 })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700 rounded hover:border-blue-500 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteEngagementTier(tid);
                    onSaved('Engagement tier deleted.');
                  }}
                  className="p-1.5 text-neutral-400 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const CredentialsEditor: React.FC<{ onSaved: (msg: string) => void }> = ({ onSaved }) => {
  const { certifications, saveCertification, deleteCertification } = useSiteData();
  const [editing, setEditing] = useState<Certification | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Atlassian Certifications ({certifications.length})
          </h3>
          <p className="text-xs text-neutral-500">Manage credential badges and CertMetrics verification links.</p>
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
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Certification</span>
        </button>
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
          className="p-5 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50/30 dark:bg-blue-950/15 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Number</label>
              <input
                type="text"
                required
                value={editing.number}
                onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Code (e.g. ACP-JCA)</label>
              <input
                type="text"
                value={editing.code || ''}
                onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Issued By</label>
              <input
                type="text"
                required
                value={editing.issuedBy}
                onChange={(e) => setEditing({ ...editing, issuedBy: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Certification Title *</label>
            <input
              type="text"
              required
              minLength={3}
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Verify URL (leave blank if file-only)</label>
              <input
                type="url"
                value={editing.verifyUrl || ''}
                onChange={(e) => setEditing({ ...editing, verifyUrl: e.target.value })}
                placeholder="https://cp.certmetrics.com/..."
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Skills (comma separated)</label>
              <input
                type="text"
                value={editing.skills.join(', ')}
                onChange={(e) =>
                  setEditing({ ...editing, skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
                }
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-1.5 text-xs text-neutral-500">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Certification'}
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#161619]">
        {certifications.map((cert, idx) => (
          <div key={cert.id} className="p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-500">
                <span>{cert.number}</span>
                {cert.code && <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">{cert.code}</span>}
                {cert.verifyUrl && (
                  <a
                    href={cert.verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Link <ArrowUpRight className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate mt-0.5">{cert.title}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing({ ...cert, sortOrder: cert.sortOrder ?? idx + 1 })}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700 rounded hover:border-blue-500 cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteCertification(cert.id);
                  onSaved('Certification deleted.');
                }}
                className="p-1.5 text-neutral-400 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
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
      <div>
        <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          Hero Metrics, About Copy & Operating Principles
        </h3>
        <p className="text-xs text-neutral-500">
          Update experience counters, headline, consultant bio, and principles displayed on the portfolio.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Hero Experience Years</label>
          <input
            type="text"
            required
            value={draft.heroYears}
            onChange={(e) => setDraft({ ...draft, heroYears: e.target.value })}
            className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Hero Certification Count</label>
          <input
            type="text"
            required
            value={draft.heroCertCount}
            onChange={(e) => setDraft({ ...draft, heroCertCount: e.target.value })}
            className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">About Headline (EN)</label>
          <input
            type="text"
            required
            value={draft.aboutHeadlineEn}
            onChange={(e) => setDraft({ ...draft, aboutHeadlineEn: e.target.value })}
            className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">About Headline (UK)</label>
          <input
            type="text"
            required
            value={draft.aboutHeadlineUk}
            onChange={(e) => setDraft({ ...draft, aboutHeadlineUk: e.target.value })}
            className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">About Lead Bio (EN)</label>
        <textarea
          rows={3}
          required
          minLength={10}
          value={draft.aboutLeadEn}
          onChange={(e) => setDraft({ ...draft, aboutLeadEn: e.target.value })}
          className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase text-neutral-500">Operating Principles</span>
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
              className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Principle
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {draft.principles.map((p, idx) => (
            <div key={idx} className="p-3.5 rounded border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161619] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-neutral-400">PRINCIPLE 0{idx + 1}</span>
                {draft.principles.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        principles: draft.principles.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-neutral-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <input
                type="text"
                required
                placeholder="Principle Title (EN)"
                value={p.titleEn}
                onChange={(e) => {
                  const next = [...draft.principles];
                  next[idx] = { ...next[idx], titleEn: e.target.value };
                  setDraft({ ...draft, principles: next });
                }}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
              <textarea
                rows={2}
                required
                placeholder="Description (EN)"
                value={p.descEn}
                onChange={(e) => {
                  const next = [...draft.principles];
                  next[idx] = { ...next[idx], descEn: e.target.value };
                  setDraft({ ...draft, principles: next });
                }}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer disabled:opacity-50"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Hero & About'}</span>
        </button>
      </div>
    </form>
  );
};
