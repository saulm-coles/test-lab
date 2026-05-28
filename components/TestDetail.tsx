'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ABTest } from '@/lib/types';
import StatusPill from './StatusPill';
import ProductAreaBadge from './ProductAreaBadge';
import Lightbox from './Lightbox';

export default function TestDetail({ test }: { test: ABTest }) {
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [showExplore, setShowExplore] = useState(false);

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-coles-dark-2 hover:text-coles-dark mb-6 no-underline"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        Back to tests
      </Link>

      <div className="flex items-center gap-3 flex-wrap mb-2">
        <span className="text-sm font-mono text-coles-dark-2">{test.testNumber}</span>
        <StatusPill status={test.status} />
        <ProductAreaBadge area={test.productArea} />
      </div>

      <h1 className="text-2xl font-bold text-coles-dark mb-2">{test.name}</h1>

      {test.jiraUrl && (
        <a
          href={test.jiraUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-coles-red font-medium mb-6 no-underline hover:underline"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          View in Jira
        </a>
      )}

      {/* Hypothesis */}
      {test.hypothesis && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-2">
            Hypothesis
          </h2>
          <p className="text-sm text-coles-dark leading-relaxed">{test.hypothesis}</p>
        </section>
      )}

      {/* Description */}
      {test.description && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-2">
            Description
          </h2>
          <p className="text-sm text-coles-dark leading-relaxed">{test.description}</p>
        </section>
      )}

      {/* Control vs Variant */}
      {(test.images.control || test.images.variant) && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-3">
            Control vs Variant
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {test.images.control ? (
              <div
                className="relative aspect-[4/3] bg-coles-surface rounded-lg overflow-hidden border border-coles-stroke cursor-zoom-in"
                onClick={() => setLightbox(test.images.control!)}
              >
                <span className="absolute top-2 left-2 bg-coles-dark/85 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Control
                </span>
                <img src={test.images.control} alt="Control" className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="aspect-[4/3] bg-coles-surface rounded-lg border border-coles-stroke flex items-center justify-center text-coles-dark-2 text-xs">
                No control image
              </div>
            )}
            {test.images.variant ? (
              <div
                className="relative aspect-[4/3] bg-coles-surface rounded-lg overflow-hidden border border-coles-stroke cursor-zoom-in"
                onClick={() => setLightbox(test.images.variant!)}
              >
                <span className="absolute top-2 left-2 bg-coles-dark/85 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Variant
                </span>
                <img src={test.images.variant} alt="Variant" className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="aspect-[4/3] bg-coles-surface rounded-lg border border-coles-stroke flex items-center justify-center text-coles-dark-2 text-xs">
                No variant image
              </div>
            )}
          </div>
        </section>
      )}

      {/* Explorations */}
      {test.images.explorations.length > 0 && (
        <section className="mb-8">
          <button
            onClick={() => setShowExplore(!showExplore)}
            className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-3 flex items-center gap-1 hover:text-coles-dark"
          >
            Exploration designs ({test.images.explorations.length})
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={`transition-transform ${showExplore ? 'rotate-180' : ''}`}
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          {showExplore && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {test.images.explorations.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt={`Exploration ${i + 1}`}
                  className="w-full aspect-[4/3] object-cover rounded-lg border border-coles-stroke cursor-zoom-in"
                  onClick={() => setLightbox(src)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Metrics */}
      {test.metrics.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-3">
            Metrics
          </h2>
          <div className="border border-coles-stroke rounded-lg divide-y divide-coles-stroke">
            {test.metrics.map((m) => (
              <div key={m.label} className="flex justify-between items-center px-4 py-3">
                <span className="text-sm text-coles-dark-2">{m.label}</span>
                <span className="text-sm font-semibold text-coles-dark">{m.value}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Summary */}
      {test.summary && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-2">
            Summary
          </h2>
          <p className="text-sm text-coles-dark leading-relaxed">{test.summary}</p>
        </section>
      )}

      {/* Results */}
      {test.results && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-2">
            Results
          </h2>
          <p className="text-sm text-coles-dark leading-relaxed">{test.results}</p>
        </section>
      )}

      {/* Recommendation */}
      {test.recommendation && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-2">
            Recommendation
          </h2>
          <p className="text-sm text-coles-dark leading-relaxed">{test.recommendation}</p>
        </section>
      )}

      <Lightbox src={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}
