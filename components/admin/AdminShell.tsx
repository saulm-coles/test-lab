'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ABTest, TestOutcome, TestStatus } from '@/lib/types';
import { emptyTest } from '@/lib/types';
import ImageDropzone from './ImageDropzone';
import type { ImageSet } from './types';

type Toast = { kind: 'info' | 'error'; text: string } | null;

const STATUSES: TestStatus[] = ['proposed', 'in-progress', 'completed'];
const OUTCOMES: TestOutcome[] = ['win', 'loss', 'inconclusive', 'pending'];

async function api<T = unknown>(
  input: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(input, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export default function AdminShell() {
  const [tests, setTests] = useState<ABTest[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ABTest>(emptyTest());
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [rebuildLog, setRebuildLog] = useState('');
  const [rebuilding, setRebuilding] = useState(false);

  const flash = useCallback((t: Toast) => {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3000);
  }, []);

  const refreshList = useCallback(async () => {
    try {
      const data = await api<{ tests: ABTest[] }>('/api/admin/tests');
      setTests(data.tests);
      return data.tests;
    } catch (e) {
      flash({ kind: 'error', text: (e as Error).message });
      return [];
    }
  }, [flash]);

  useEffect(() => {
    refreshList();
  }, [refreshList]);

  const isNew = !selectedId;
  const canUpload = !isNew;

  const selectTest = useCallback(
    async (id: string) => {
      try {
        const { test } = await api<{ test: ABTest }>(`/api/admin/tests/${id}`);
        setSelectedId(id);
        setDraft(test);
      } catch (e) {
        flash({ kind: 'error', text: (e as Error).message });
      }
    },
    [flash],
  );

  const newTest = () => {
    setSelectedId(null);
    setDraft(emptyTest());
  };

  const save = async () => {
    if (!draft.name.trim()) {
      flash({ kind: 'error', text: 'Name is required.' });
      return;
    }
    setSaving(true);
    try {
      const body = JSON.stringify(draft);
      const endpoint = isNew
        ? '/api/admin/tests'
        : `/api/admin/tests/${selectedId}`;
      const method = isNew ? 'POST' : 'PUT';
      const { test } = await api<{ test: ABTest }>(endpoint, {
        method,
        headers: { 'content-type': 'application/json' },
        body,
      });
      await refreshList();
      setSelectedId(test.id);
      setDraft(test);
      flash({ kind: 'info', text: 'Saved.' });
    } catch (e) {
      flash({ kind: 'error', text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!selectedId) return;
    if (!confirm(`Delete ${draft.name || selectedId}? This cannot be undone.`)) return;
    try {
      await api(`/api/admin/tests/${selectedId}`, { method: 'DELETE' });
      await refreshList();
      newTest();
      flash({ kind: 'info', text: 'Deleted.' });
    } catch (e) {
      flash({ kind: 'error', text: (e as Error).message });
    }
  };

  const uploadFiles = async (files: File[], setName: ImageSet) => {
    if (!selectedId) return;
    const fd = new FormData();
    fd.append('set', setName);
    files.forEach((f) => fd.append('files', f));
    try {
      const res = await fetch(
        `/api/admin/tests/${selectedId}/images`,
        { method: 'POST', body: fd },
      );
      if (!res.ok) throw new Error((await res.json()).error);
      flash({ kind: 'info', text: `Uploaded ${files.length} image(s).` });
      await triggerIngest();
      await selectTest(selectedId);
    } catch (e) {
      flash({ kind: 'error', text: (e as Error).message });
    }
  };

  const removeImage = async (name: string, setName: ImageSet) => {
    if (!selectedId) return;
    try {
      const res = await fetch(
        `/api/admin/tests/${selectedId}/images?set=${setName}&file=${encodeURIComponent(name)}`,
        { method: 'DELETE' },
      );
      if (!res.ok) throw new Error((await res.json()).error);
      flash({ kind: 'info', text: 'Image removed.' });
      await triggerIngest();
      await selectTest(selectedId);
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

  // --- draft field helpers ----------------------------------------------
  const update = <K extends keyof ABTest>(key: K, value: ABTest[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const updateMetric = (i: number, patch: Partial<ABTest['metrics'][number]>) =>
    setDraft((d) => ({
      ...d,
      metrics: d.metrics.map((m, idx) => (idx === i ? { ...m, ...patch } : m)),
    }));
  const addMetric = () =>
    setDraft((d) => ({
      ...d,
      metrics: [...d.metrics, { name: '', baseline: '', variant: '', delta: '' }],
    }));
  const removeMetric = (i: number) =>
    setDraft((d) => ({ ...d, metrics: d.metrics.filter((_, idx) => idx !== i) }));

  const updateRec = (i: number, patch: Partial<ABTest['recommendations'][number]>) =>
    setDraft((d) => ({
      ...d,
      recommendations: d.recommendations.map((r, idx) =>
        idx === i ? { ...r, ...patch } : r,
      ),
    }));
  const addRec = () =>
    setDraft((d) => ({
      ...d,
      recommendations: [
        ...d.recommendations,
        { text: '', actioned: false, liveInProduct: false },
      ],
    }));
  const removeRec = (i: number) =>
    setDraft((d) => ({
      ...d,
      recommendations: d.recommendations.filter((_, idx) => idx !== i),
    }));

  const images = draft.images || { control: [], variant: [], exploration: [] };

  const groupedList = useMemo(() => {
    const by: Record<TestStatus, ABTest[]> = {
      proposed: [],
      'in-progress': [],
      completed: [],
    };
    tests.forEach((t) => by[t.status]?.push(t));
    return by;
  }, [tests]);

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar" aria-label="Tests">
        <div style={{ display: 'flex', gap: 8, padding: 4 }}>
          <button className="btn btn-primary" onClick={newTest} style={{ flex: 1 }}>
            + New test
          </button>
          <button className="btn" onClick={refreshList} title="Refresh list">
            ↻
          </button>
        </div>
        {STATUSES.map((st) => {
          const list = groupedList[st];
          if (!list.length) return null;
          return (
            <div key={st} style={{ marginTop: 12 }}>
              <div
                className="admin-list-status"
                style={{ padding: '6px 12px' }}
              >
                {st.replace('-', ' ')} · {list.length}
              </div>
              <ul className="admin-list">
                {list.map((t) => (
                  <li key={t.id}>
                    <button
                      onClick={() => selectTest(t.id)}
                      className={selectedId === t.id ? 'active' : ''}
                    >
                      {t.name || <em>Untitled</em>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {tests.length === 0 && (
          <div className="empty" style={{ margin: 8, padding: 16 }}>
            No tests yet. Create one →
          </div>
        )}
      </aside>

      {/* Editor */}
      <section className="admin-main" aria-label="Editor">
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <h2>{isNew ? 'New test' : `Edit · ${draft.name || draft.id}`}</h2>
          <div style={{ fontSize: 13, color: 'var(--coles-dark-2)' }}>
            ID: <code>{draft.id || '(generated on save)'}</code>
          </div>
        </div>

        <div className="admin-grid">
          <div className="field full">
            <label>Test name</label>
            <input
              value={draft.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="e.g. Sticky checkout CTA on cart page"
            />
          </div>
          <div className="field">
            <label>Journey section</label>
            <input
              value={draft.journeySection}
              onChange={(e) => update('journeySection', e.target.value)}
              placeholder="e.g. Cart & Checkout"
            />
          </div>
          <div className="field">
            <label>Tags (comma separated)</label>
            <input
              value={(draft.tags || []).join(', ')}
              onChange={(e) =>
                update(
                  'tags',
                  e.target.value
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean),
                )
              }
              placeholder="mobile, cart, cta"
            />
          </div>

          <div className="field">
            <label>Status</label>
            <select
              value={draft.status}
              onChange={(e) => update('status', e.target.value as TestStatus)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Outcome</label>
            <select
              value={draft.outcome}
              onChange={(e) => update('outcome', e.target.value as TestOutcome)}
            >
              {OUTCOMES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Uplift %</label>
            <input
              type="number"
              step="0.1"
              value={draft.upliftPercentage ?? ''}
              onChange={(e) =>
                update(
                  'upliftPercentage',
                  e.target.value === '' ? null : Number(e.target.value),
                )
              }
              placeholder="e.g. 4.8"
            />
          </div>
          <div className="field">
            <label>Contributor (name / squad)</label>
            <input
              value={draft.contributor?.name || ''}
              onChange={(e) =>
                update('contributor', {
                  ...(draft.contributor || {}),
                  name: e.target.value,
                })
              }
              placeholder="Checkout squad"
            />
          </div>

          <div className="field full">
            <label>Hypothesis</label>
            <textarea
              value={draft.hypothesis}
              onChange={(e) => update('hypothesis', e.target.value)}
              placeholder="We believe that …"
            />
          </div>

          {/* Metrics editor */}
          <div className="field full">
            <label>Metrics</label>
            <div className="metric-editor">
              {draft.metrics.map((m, i) => (
                <div className="metric-row-edit" key={i}>
                  <input
                    value={m.name}
                    onChange={(e) => updateMetric(i, { name: e.target.value })}
                    placeholder="Metric name"
                  />
                  <input
                    value={String(m.baseline ?? '')}
                    onChange={(e) => updateMetric(i, { baseline: e.target.value })}
                    placeholder="Baseline"
                  />
                  <input
                    value={String(m.variant ?? '')}
                    onChange={(e) => updateMetric(i, { variant: e.target.value })}
                    placeholder="Variant"
                  />
                  <button
                    className="btn btn-danger"
                    onClick={() => removeMetric(i)}
                    aria-label="Remove metric"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button className="btn" onClick={addMetric}>
                + Add metric
              </button>
            </div>
          </div>

          {/* Recommendations editor */}
          <div className="field full">
            <label>Recommendations</label>
            <div className="rec-editor">
              {draft.recommendations.map((r, i) => (
                <div className="rec-row" key={i}>
                  <input
                    value={r.text}
                    onChange={(e) => updateRec(i, { text: e.target.value })}
                    placeholder="Recommendation"
                  />
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
                    <input
                      type="checkbox"
                      checked={r.actioned}
                      onChange={(e) => updateRec(i, { actioned: e.target.checked })}
                    />
                    Actioned
                  </label>
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
                    <input
                      type="checkbox"
                      checked={!!r.liveInProduct}
                      onChange={(e) =>
                        updateRec(i, { liveInProduct: e.target.checked })
                      }
                    />
                    Live in product
                  </label>
                  <button
                    className="btn btn-danger"
                    onClick={() => removeRec(i)}
                    aria-label="Remove recommendation"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button className="btn" onClick={addRec}>
                + Add recommendation
              </button>
            </div>
          </div>

          {/* Image dropzones */}
          <div className="field full">
            <label style={{ marginBottom: 4 }}>Images</label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: 16,
              }}
            >
              <ImageDropzone
                label="Control"
                setName="control"
                onFiles={uploadFiles}
                existing={images.control.map((i) => ({ src: i.src, name: i.originalName }))}
                onRemove={removeImage}
                disabled={!canUpload}
              />
              <ImageDropzone
                label="Variant"
                setName="variant"
                onFiles={uploadFiles}
                existing={images.variant.map((i) => ({ src: i.src, name: i.originalName }))}
                onRemove={removeImage}
                disabled={!canUpload}
              />
              <ImageDropzone
                label="Exploration"
                setName="exploration"
                onFiles={uploadFiles}
                existing={images.exploration.map((i) => ({ src: i.src, name: i.originalName }))}
                onRemove={removeImage}
                disabled={!canUpload}
              />
            </div>
          </div>
        </div>

        <div className="admin-action-bar">
          <button
            className="btn btn-primary"
            onClick={save}
            disabled={saving}
          >
            {saving ? 'Saving…' : isNew ? 'Create test' : 'Save changes'}
          </button>
          {!isNew && (
            <button className="btn btn-danger" onClick={remove}>
              Delete
            </button>
          )}
          <div className="spacer" />
          <button
            className="btn"
            onClick={triggerIngest}
            disabled={rebuilding}
            title="Re-run ingestion so the public site reflects the latest data"
          >
            {rebuilding ? 'Rebuilding…' : 'Rebuild site data'}
          </button>
        </div>

        {rebuildLog && (
          <pre
            style={{
              marginTop: 16,
              padding: 12,
              background: 'var(--coles-surface-muted)',
              border: '1px solid var(--coles-stroke)',
              borderRadius: 6,
              fontSize: 12,
              whiteSpace: 'pre-wrap',
              maxHeight: 260,
              overflow: 'auto',
            }}
          >
            {rebuildLog}
          </pre>
        )}
      </section>

      {toast && (
        <div className={`toast${toast.kind === 'error' ? ' error' : ''}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}
