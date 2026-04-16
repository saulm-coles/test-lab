'use client';

import { useState } from 'react';
import type { ABTest } from '@/lib/types';
import Upvote from './Upvote';

const STATUS_LABEL: Record<ABTest['status'], string> = {
  proposed: 'Proposed',
  'in-progress': 'In progress',
  completed: 'Completed',
};
const OUTCOME_LABEL: Record<ABTest['outcome'], string> = {
  win: 'Win',
  loss: 'Loss',
  inconclusive: 'Inconclusive',
  pending: 'Pending',
};

function formatUplift(u: number | null) {
  if (u === null || Number.isNaN(u)) return null;
  const sign = u > 0 ? '+' : '';
  return `${sign}${u.toFixed(1)}%`;
}

export default function TestCard({
  test,
  onOpenImage,
}: {
  test: ABTest;
  onOpenImage: (src: string, alt?: string) => void;
}) {
  const [showExplore, setShowExplore] = useState(false);

  const control = test.images.control[0];
  const variant = test.images.variant[0];
  const uplift = formatUplift(test.upliftPercentage);
  const upliftNegative = (test.upliftPercentage || 0) < 0;

  return (
    <article className="card" aria-labelledby={`t-${test.id}-title`}>
      <div className="card-head">
        <div>
          <div className="card-section-label">{test.journeySection}</div>
          <h3 id={`t-${test.id}-title`} className="card-title">
            {test.name}
          </h3>
        </div>
        <div className="card-meta">
          <span className={`tag tag--status-${test.status}`}>
            {STATUS_LABEL[test.status]}
          </span>
          {test.status === 'completed' && (
            <span className={`tag tag--outcome-${test.outcome}`}>
              {OUTCOME_LABEL[test.outcome]}
            </span>
          )}
          {uplift && (
            <span className={`uplift-badge${upliftNegative ? ' negative' : ''}`}>
              {uplift}
            </span>
          )}
        </div>
      </div>

      <p className="card-hypothesis">{test.hypothesis}</p>

      <div className="card-compare">
        {control ? (
          <div
            className="card-compare-cell"
            onClick={() => onOpenImage(control.src, `${test.name} — control`)}
            role="button"
            tabIndex={0}
          >
            <span className="cell-label">Control</span>
            <img src={control.src} alt={`${test.name} control`} loading="lazy" />
          </div>
        ) : (
          <div className="card-compare-empty">No control image</div>
        )}
        {variant ? (
          <div
            className="card-compare-cell"
            onClick={() => onOpenImage(variant.src, `${test.name} — variant`)}
            role="button"
            tabIndex={0}
          >
            <span className="cell-label">Variant</span>
            <img src={variant.src} alt={`${test.name} variant`} loading="lazy" />
          </div>
        ) : (
          <div className="card-compare-empty">No variant image</div>
        )}
      </div>

      {test.metrics.length > 0 && (
        <div>
          {test.metrics.map((m, i) => (
            <div className="metric-row" key={`${m.name}-${i}`}>
              <span className="metric-name">{m.name}</span>
              <span className="metric-values">
                {m.baseline ?? '—'} → {m.variant ?? '—'}
                {m.delta && <span className="metric-delta">{m.delta}</span>}
              </span>
            </div>
          ))}
        </div>
      )}

      {test.recommendations.length > 0 && (
        <ul className="rec-list" aria-label="Recommendations">
          {test.recommendations.map((r, i) => {
            const live = r.liveInProduct;
            const status = live
              ? 'Live'
              : r.actioned
                ? 'Actioned'
                : 'Pending';
            const dotClass = live ? 'live' : r.actioned ? 'actioned' : '';
            return (
              <li className="rec-item" key={i}>
                <span className={`rec-dot ${dotClass}`} aria-hidden />
                <span className="rec-text">{r.text}</span>
                <span className={`rec-status${live ? ' live' : ''}`}>
                  {status}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {test.images.exploration.length > 0 && showExplore && (
        <div className="explorations">
          {test.images.exploration.map((img) => (
            <img
              key={img.src}
              src={img.src}
              alt={img.alt || `${test.name} exploration`}
              loading="lazy"
              onClick={() => onOpenImage(img.src, img.alt)}
            />
          ))}
        </div>
      )}

      <div className="card-foot">
        <Upvote testId={test.id} />
        {test.images.exploration.length > 0 && (
          <button
            type="button"
            className="explore-toggle"
            onClick={() => setShowExplore((v) => !v)}
            aria-expanded={showExplore}
          >
            {showExplore ? 'Hide' : 'Show'} {test.images.exploration.length}{' '}
            exploration{test.images.exploration.length === 1 ? '' : 's'}
          </button>
        )}
      </div>
    </article>
  );
}
