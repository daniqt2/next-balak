'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  GRADE_BUCKETS,
  gradeBucket,
  type ElevationProfile as Profile,
} from '@/lib/elevation-profile';

const HEIGHT = 240;
const MARGIN = { top: 16, right: 8, bottom: 30, left: 56 };

// Same hand-cut block shapes as the KM / MD+ stats on the route page
const STAT_CLIP_PATHS = [
  'polygon(10% 10%, 95% 0%, 100% 98%, 8% 100%, 0% 40%)',
  'polygon(12% 10%, 100% 2%, 98% 95%, 12% 100%, 0% 15%)',
  'polygon(4% 0%, 96% 8%, 100% 100%, 10% 94%, 0% 55%)',
  'polygon(8% 4%, 100% 0%, 94% 92%, 0% 100%, 3% 30%)',
];

interface ElevationProfileProps {
  profile: Profile;
  /** Uphill from Contentful; falls back to the GPX-computed gain */
  elevationGain?: number | null;
  /** Index into profile.points currently highlighted (shared with the map) */
  activeIndex: number | null;
  onActiveIndexChange: (index: number | null) => void;
  className?: string;
}

/** Picks a "nice" tick step (1, 2, 5 × 10^n) for roughly `count` ticks */
function niceStep(range: number, count: number): number {
  const raw = range / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / pow;
  const nice = norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10;
  return nice * pow;
}

function formatMeters(value: number): string {
  return `${Math.round(value).toLocaleString('es-ES')} m`;
}

function formatKm(meters: number, decimals = 0): string {
  return `${(meters / 1000).toLocaleString('es-ES', {
    maximumFractionDigits: decimals,
  })} km`;
}

export default function ElevationProfile({
  profile,
  elevationGain,
  activeIndex,
  onActiveIndexChange,
  className = '',
}: ElevationProfileProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // useId may contain characters that break url(#id) references
  const gradientId = `elev-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { points, distance } = profile;
  const innerW = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;

  const chart = useMemo(() => {
    if (innerW <= 0) return null;

    const yStep = Math.max(50, niceStep(profile.max - profile.min || 100, 3));
    const yMin = Math.floor(profile.min / yStep) * yStep;
    const yMax = Math.max(yMin + yStep, Math.ceil(profile.max / yStep) * yStep);
    const yTicks: number[] = [];
    for (let v = yMin; v <= yMax; v += yStep) yTicks.push(v);

    const xStep = niceStep(distance, innerW < 400 ? 3 : 5);
    const xTicks: number[] = [];
    for (let v = 0; v < distance - xStep * 0.4; v += xStep) xTicks.push(v);
    xTicks.push(distance);

    const x = (d: number) => (d / distance) * innerW;
    const y = (ele: number) => innerH - ((ele - yMin) / (yMax - yMin)) * innerH;

    const toPath = (pts: typeof points) =>
      pts
        .map((p, k) => `${k ? 'L' : 'M'}${x(p.d).toFixed(1)},${y(p.ele).toFixed(1)}`)
        .join('');

    const silhouette = `${toPath(points)}L${innerW},${innerH}L0,${innerH}Z`;

    // Split the ridge line into runs of the same grade bucket so each run
    // gets its own colour. Runs share their boundary point.
    const runs: { bucket: number; line: string }[] = [];
    let start = 0;
    for (let i = 1; i <= points.length; i++) {
      const bucket = gradeBucket(points[start].grade);
      if (i < points.length && gradeBucket(points[i].grade) === bucket) continue;
      const end = Math.min(i, points.length - 1);
      runs.push({ bucket, line: toPath(points.slice(start, end + 1)) });
      start = end;
    }

    return { yTicks, xTicks, x, y, silhouette, runs };
  }, [points, distance, profile.max, profile.min, innerW, innerH]);

  function handlePointer(e: React.PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const target = ratio * distance;
    // Binary search for the first point at or past the target distance,
    // then pick whichever neighbour is closer
    let lo = 0;
    let hi = points.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (points[mid].d < target) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0 && target - points[lo - 1].d < points[lo].d - target) lo--;
    onActiveIndexChange(lo);
  }

  const active = activeIndex != null ? points[activeIndex] : null;
  // gain − loss always equals end − start elevation, so derive descent from
  // the Contentful gain to keep both numbers consistent with each other
  const netChange = points[points.length - 1].ele - points[0].ele;
  const stats = [
    { label: 'Subida', value: elevationGain ?? profile.gain },
    {
      label: 'Bajada',
      value:
        elevationGain != null
          ? Math.max(0, elevationGain - netChange)
          : profile.loss,
    },
    { label: 'Punto más alto', value: profile.max },
    { label: 'Punto más bajo', value: profile.min },
  ];

  return (
    <div className={className}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mb-3">
        <h3 className="font-anton uppercase text-2xl text-charcoal-900">
          Perfil
        </h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {GRADE_BUCKETS.map((b) => (
            <span
              key={b.label}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-charcoal-600"
            >
              <span
                className="inline-block h-3 w-4"
                style={{
                  backgroundColor: b.color,
                  clipPath: 'polygon(8% 10%, 100% 0%, 92% 100%, 0% 88%)',
                }}
              />
              {b.label}
            </span>
          ))}
        </div>
      </div>

      <div ref={containerRef} className="relative w-full" style={{ height: HEIGHT }}>
        {chart && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`Perfil de elevación: ${formatKm(distance, 1)}, de ${formatMeters(profile.min)} a ${formatMeters(profile.max)}`}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1f2226" />
                <stop offset="100%" stopColor="#3f444b" />
              </linearGradient>
            </defs>
            <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
              {chart.yTicks.map((v) => (
                <g key={`y-${v}`}>
                  <line
                    x1={0}
                    x2={innerW}
                    y1={chart.y(v)}
                    y2={chart.y(v)}
                    stroke="#7d848e"
                    strokeOpacity={0.35}
                    strokeDasharray="2 6"
                  />
                  <text
                    x={-10}
                    y={chart.y(v)}
                    textAnchor="end"
                    dominantBaseline="middle"
                    className="fill-charcoal-600 text-xs font-semibold"
                  >
                    {formatMeters(v)}
                  </text>
                </g>
              ))}

              <path d={chart.silhouette} fill={`url(#${gradientId})`} />

              {/* Vertical km guides cut through the silhouette */}
              {chart.xTicks.slice(1, -1).map((v) => (
                <line
                  key={`g-${v}`}
                  x1={chart.x(v)}
                  x2={chart.x(v)}
                  y1={0}
                  y2={innerH}
                  stroke="#a9aeb6"
                  strokeOpacity={0.25}
                  strokeDasharray="2 6"
                />
              ))}

              {chart.runs.map((r, i) => (
                <path
                  key={`l-${i}`}
                  d={r.line}
                  fill="none"
                  stroke={GRADE_BUCKETS[r.bucket].color}
                  strokeWidth={3.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}

              <line x1={0} x2={innerW} y1={innerH} y2={innerH} stroke="#16181b" strokeWidth={2} />

              {chart.xTicks.map((v, i) => {
                const isLast = i === chart.xTicks.length - 1;
                return (
                  <text
                    key={`x-${v}`}
                    x={chart.x(v)}
                    y={innerH + 20}
                    textAnchor={isLast ? 'end' : i === 0 ? 'start' : 'middle'}
                    className="fill-charcoal-600 text-xs font-semibold uppercase"
                  >
                    {i === 0 ? '0 km' : formatKm(v, isLast ? 1 : 0)}
                  </text>
                );
              })}

              {active && (
                <g pointerEvents="none">
                  <line
                    x1={chart.x(active.d)}
                    x2={chart.x(active.d)}
                    y1={0}
                    y2={innerH}
                    stroke="#bfe23a"
                    strokeWidth={1.5}
                  />
                  <circle
                    cx={chart.x(active.d)}
                    cy={chart.y(active.ele)}
                    r={6}
                    fill="#bfe23a"
                    stroke="#16181b"
                    strokeWidth={2.5}
                  />
                </g>
              )}

              <rect
                width={innerW}
                height={innerH}
                fill="transparent"
                style={{ touchAction: 'pan-y', cursor: 'crosshair' }}
                onPointerMove={handlePointer}
                onPointerDown={handlePointer}
                onPointerLeave={() => onActiveIndexChange(null)}
              />
            </g>
          </svg>
        )}

        {chart && active && (
          <div
            className="pointer-events-none absolute -top-2 -translate-x-1/2 bg-balak-500 px-4 py-1.5 whitespace-nowrap text-charcoal-900"
            style={{
              left: Math.min(
                Math.max(MARGIN.left + chart.x(active.d), 80),
                width - 80
              ),
              clipPath: 'polygon(4% 8%, 100% 0%, 97% 100%, 0% 92%)',
            }}
          >
            <span className="font-anton text-base">{formatMeters(active.ele)}</span>
            <span className="ml-2 text-xs font-semibold uppercase">
              {formatKm(active.d, 1)} · {Math.round(active.grade)}%
            </span>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className="bg-charcoal-800 px-5 py-4 text-center"
            style={{ clipPath: STAT_CLIP_PATHS[i] }}
          >
            <p className="text-2xl md:text-3xl font-bold text-white">
              {formatMeters(s.value)}
            </p>
            <p className="text-white/80 text-xs uppercase tracking-wide">
              {s.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
