'use client';

import { useCallback, useEffect, useState } from 'react';
import { emptyTest } from '@/lib/types';
import type { ABTest, TestStatus } from '@/lib/types';

type TestEntry = Omit<ABTest, 'images'> & { folder: string };
type Toast = { kind: 'info' | 'error'; text: string } | null;

async function api<T = unknown>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export default function AdminShell() {
  const [tests, setTests] = useState<TestEntry[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyTest());
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [rebuildLog, setRebuildLog] = useState('');
  const [rebuilding, setRebuilding] = useState(false);

  const flash = useCallback((t: Toast) => {
    setToast(t);
    if (t) setTimeout(() => setToast(null), 3000);
  }, []);

  const refreshList = useCallback(async () => {
    try {
      const data = await api<{ tests: TestEntry[] }>('/api/admin/tests');
      setTests(data.tests);
    } catch (e) {
      flash({ kind: 'error', text: (e as Error).message });
    }
  }, [flash]);

  useEffect(() => { refreshList(); }, [refreshList]);

  const isNew = !selectedFolder;

  const selectTest = async (folder: string) => {
    try {
      const { test } = await api<{ test: Record<string, unknown> }>(`/api/admin/tests/${folder}`);
      setSelectedFolder(folder);
      setDraft(test as unknown as ReturnType<typeof emptyTest>);
    } catch (e) {
      flash({ kind: 'error', text: (e as Error).message });
    }
  };

  const newTest = () => { setSelectedFolder(null); setDraft(emptyTest()); };

  const save = async () => {
    if (!draft.testNumber || !draft.name) {
      flash({ kind: 'error', text: 'Test number and name are required.' });
      return;
    }
    setSaving(true);
    try {
      const endpoint = isNew ? '/api/admin/tests' : `/api/admin/tests/${selectedFolder}`;
      const method = isNew ? 'POST' : 'PUT';
      const result = await api<{ folder: string }>(endpoint, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(draft),
      });
      await refreshList();
      setSelectedFolder(result.folder);
      flash({ kind: 'info', text: 'Saved.' });
    } catch (e) {
      flash({ kind: 'error', text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!selectedFolder) return;
    if (!confirm(`Delete ${draft.name || selectedFolder}?`)) return;
    try {
      await api(`/api/admin/tests/${selectedFolder}`, { method: 'DELETE' });
      await refreshList();
      newTest();
      flash({ kind: 'info', text: 'Deleted.' });
    } catch (e) {
      flash({ kind: 'error', text: (e as Error).message });
    }
  };

  const uploadImage = async (name: string, file: File) => {
    if (!selectedFolder) return;
    const fd = new FormData();
    fd.append('name', name);
    fd.append('file', file);
    try {
      await fetch(`/api/admin/tests/${selectedFolder}/images`, { method: 'POST', body: fd });
      flash({ kind: 'info', text: `Uploaded ${name}.` });
    } catch (e) {
      flash({ kind: 'error', text: (e as Error).message });
    }
  };

  const triggerIngest = async () => {
    setRebuilding(true);
    setRebuildLog('');
    try {
      const res = await fetch('/api/admin/rebuild', { method: 'POST' });
      if (!res.body) return;
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        setRebuildLog((s) => s + dec.decode(value));
      }
    } catch (e) {
      flash({ kind: 'error', text: (e as Error).message });
    } finally {
      setRebuilding(false);
    }
  };

  const update = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const updateMetric = (i: number, patch: Partial<ABTest['metrics'][number]>) =>
    setDraft((d) => ({
      ...d,
      metrics: d.metrics.map((m, idx) => (idx === i ? { ...m, ...patch } : m)),
    }));
  const addMetric = () =>
    setDraft((d) => ({ ...d, metrics: [...d.metrics, { label: '', value: '' }] }));
  const removeMetric = (i: number) =>
    setDraft((d) => ({ ...d, metrics: d.metrics.filter((_, idx) => idx !== i) }));

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 flex gap-6">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 hidden lg:block">
        <div className="sticky top-[72px] border border-coles-stroke rounded-lg p-3">
          <button onClick={newTest} className="w-full mb-3 px-3 py-2 bg-coles-red text-white rounded-md text-sm font-semibold hover:bg-coles-red-hover">
            + New test
          </button>
          <div className="flex flex-col gap-0.5 max-h-[60vh] overflow-y-auto">
            {tests.map((t) => (
              <button
                key={t.folder}
                onClick={() => selectTest(t.folder)}
                className={`text-left px-3 py-2 rounded-md text-sm ${
                  selectedFolder === t.folder
                    ? 'bg-coles-surface text-coles-red font-medium'
                    : 'text-coles-dark hover:bg-coles-surface'
                }`}
              >
                <span className="block text-[11px] text-coles-dark-2 font-mono">{t.testNumber}</span>
                {t.name || 'Untitled'}
              </button>
            ))}
            {tests.length === 0 && (
              <p className="text-xs text-coles-dark-2 text-center py-4">No tests yet</p>
            )}
          </div>
        </div>
      </aside>

      {/* Editor */}
      <div className="flex-1 min-w-0 border border-coles-stroke rounded-lg p-6">
        <h2 className="text-lg font-bold mb-4">
          {isNew ? 'New test' : `Edit · ${draft.name || selectedFolder}`}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Test number" value={draft.testNumber} onChange={(v) => update('testNumber', v)} placeholder="GROW-1234" />
          <Field label="Name" value={draft.name} onChange={(v) => update('name', v)} placeholder="Sticky CTA on PDP" />
          <Field label="Product area" value={draft.productArea} onChange={(v) => update('productArea', v)} placeholder="Shop" />
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2">Status</label>
            <select value={draft.status} onChange={(e) => update('status', e.target.value as TestStatus)} className="px-3 py-2 border border-coles-stroke rounded-md text-sm">
              <option value="in-progress">In progress</option>
              <option value="completed">Completed</option>
              <option value="proposed">Proposed</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <Field label="Short blurb" value={draft.shortBlurb} onChange={(v) => update('shortBlurb', v)} placeholder="One-line summary for the card" />
          </div>
          <div className="sm:col-span-2">
            <Field label="Jira URL" value={draft.jiraUrl || ''} onChange={(v) => update('jiraUrl', v)} placeholder="https://jira.coles.com.au/browse/GROW-1234" />
          </div>
          <div className="sm:col-span-2">
            <TextArea label="Hypothesis" value={draft.hypothesis} onChange={(v) => update('hypothesis', v)} />
          </div>
          <div className="sm:col-span-2">
            <TextArea label="Description" value={draft.description} onChange={(v) => update('description', v)} />
          </div>

          {/* Metrics */}
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-2 block">Metrics</label>
            <div className="border border-coles-stroke rounded-md p-3 flex flex-col gap-2">
              {draft.metrics.map((m, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input value={m.label} onChange={(e) => updateMetric(i, { label: e.target.value })} placeholder="Label" className="flex-1 px-3 py-2 border border-coles-stroke rounded-md text-sm" />
                  <input value={m.value} onChange={(e) => updateMetric(i, { value: e.target.value })} placeholder="Value" className="w-32 px-3 py-2 border border-coles-stroke rounded-md text-sm" />
                  <button onClick={() => removeMetric(i)} className="text-coles-red text-sm font-semibold px-2">Remove</button>
                </div>
              ))}
              <button onClick={addMetric} className="text-sm text-coles-dark font-medium border border-coles-stroke rounded-md px-3 py-1.5 w-fit hover:bg-coles-surface">+ Add metric</button>
            </div>
          </div>

          <div className="sm:col-span-2"><TextArea label="Summary" value={draft.summary} onChange={(v) => update('summary', v)} /></div>
          <div className="sm:col-span-2"><TextArea label="Results" value={draft.results} onChange={(v) => update('results', v)} /></div>
          <div className="sm:col-span-2"><TextArea label="Recommendation" value={draft.recommendation} onChange={(v) => update('recommendation', v)} /></div>

          {/* Image uploads */}
          {selectedFolder && (
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-2 block">Images</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {['thumbnail', 'control', 'variant'].map((name) => (
                  <div key={name} className="border border-dashed border-coles-stroke rounded-md p-4 text-center">
                    <p className="text-xs font-semibold text-coles-dark-2 uppercase mb-2">{name}</p>
                    <input
                      type="file"
                      accept="image/*"
                      className="text-xs"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImage(name, f);
                        e.target.value = '';
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="border border-dashed border-coles-stroke rounded-md p-4 text-center mt-3">
                <p className="text-xs font-semibold text-coles-dark-2 uppercase mb-2">Exploration images</p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="text-xs"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    files.forEach((f, i) => uploadImage(`exploration-${i + 1}`, f));
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          )}
          {!selectedFolder && (
            <p className="sm:col-span-2 text-xs text-coles-dark-2">Save the test first to upload images.</p>
          )}
        </div>

        <div className="flex items-center gap-3 mt-6 pt-4 border-t border-coles-stroke">
          <button onClick={save} disabled={saving} className="px-4 py-2 bg-coles-red text-white rounded-md text-sm font-semibold hover:bg-coles-red-hover disabled:opacity-50">
            {saving ? 'Saving…' : isNew ? 'Create test' : 'Save changes'}
          </button>
          {!isNew && (
            <button onClick={remove} className="px-4 py-2 border border-coles-stroke rounded-md text-sm font-semibold text-coles-red hover:bg-red-50">
              Delete
            </button>
          )}
          <div className="flex-1" />
          <button onClick={triggerIngest} disabled={rebuilding} className="px-4 py-2 border border-coles-stroke rounded-md text-sm font-semibold text-coles-dark hover:bg-coles-surface disabled:opacity-50">
            {rebuilding ? 'Rebuilding…' : 'Rebuild site data'}
          </button>
        </div>

        {rebuildLog && (
          <pre className="mt-4 p-3 bg-coles-surface border border-coles-stroke rounded-md text-xs whitespace-pre-wrap max-h-64 overflow-auto">
            {rebuildLog}
          </pre>
        )}
      </div>

      {toast && (
        <div className={`fixed bottom-6 right-6 px-4 py-3 rounded-md text-sm text-white shadow-lg ${toast.kind === 'error' ? 'bg-coles-red' : 'bg-coles-dark'}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="px-3 py-2 border border-coles-stroke rounded-md text-sm focus:outline-none focus:border-coles-dark" />
    </div>
  );
}

function TextArea({ label, value, onChange }: {
  label: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2">{label}</label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} className="px-3 py-2 border border-coles-stroke rounded-md text-sm resize-y focus:outline-none focus:border-coles-dark" />
    </div>
  );
}
