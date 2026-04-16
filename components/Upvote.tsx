'use client';

import { useEffect, useState } from 'react';

/**
 * localStorage-backed "useful insight" pill. No backend – flags insights per
 * browser. See PLAN.md decision #1.
 */
const KEY = 'coles-ab-test-lab:upvotes:v1';

function load(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

function save(state: Record<string, boolean>) {
  window.localStorage.setItem(KEY, JSON.stringify(state));
}

// Very lightweight pub/sub so every card updates its baseline count when any
// card is toggled.
type Listener = () => void;
const listeners = new Set<Listener>();
function notify() {
  listeners.forEach((l) => l());
}

export default function Upvote({ testId, baseline = 0 }: { testId: string; baseline?: number }) {
  const [, bump] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const state = load();
    setActive(!!state[testId]);
    const l: Listener = () => bump((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, [testId]);

  const toggle = () => {
    const state = load();
    const next = !state[testId];
    if (next) state[testId] = true;
    else delete state[testId];
    save(state);
    setActive(next);
    notify();
  };

  // Derive the count on every render from localStorage so it stays in sync.
  const state = load();
  const mineCount = state[testId] ? 1 : 0;
  const count = baseline + mineCount;

  return (
    <button
      type="button"
      className={`upvote${active ? ' active' : ''}`}
      onClick={toggle}
      aria-pressed={active}
      title={active ? 'You flagged this as useful' : 'Flag as useful insight'}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5" />
        <path d="M5 12l7-7 7 7" />
      </svg>
      <span className="upvote-count">{count}</span>
      <span style={{ fontWeight: 500, color: 'var(--coles-dark-2)' }}>
        useful
      </span>
    </button>
  );
}
