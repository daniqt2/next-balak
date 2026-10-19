/**
 * Elevation profile utilities: turn raw GPX track points into a smoothed,
 * evenly-sampled profile with stats (descent, max, min) and per-sample grade.
 *
 * Raw GPX elevation is noisy (GPS / barometer jitter), so summing every
 * point-to-point difference inflates climbing totals by 20–40%. We resample
 * to a fixed spacing, smooth with a moving average and only count
 * climbs/descents once they exceed a hysteresis threshold.
 */

export type RawTrackPoint = { lat: number; lng: number; ele: number | null };

export type ProfilePoint = {
  /** Distance from start in metres */
  d: number;
  /** Smoothed elevation in metres */
  ele: number;
  lat: number;
  lng: number;
  /** Grade in percent (positive = uphill) */
  grade: number;
};

export type ElevationProfile = {
  points: ProfilePoint[];
  distance: number;
  gain: number;
  loss: number;
  max: number;
  min: number;
};

/** Spacing between resampled points, in metres */
const SAMPLE_SPACING = 50;
/** Moving-average half window, in samples (2 → 5 samples ≈ 200 m) */
const SMOOTH_HALF_WINDOW = 2;
/** Grade is measured over ±GRADE_HALF_WINDOW samples (2 → 200 m) */
const GRADE_HALF_WINDOW = 2;
/** Minimum elevation change (m) before a climb/descent is counted */
const HYSTERESIS = 5;

const EARTH_RADIUS = 6371000;

function haversine(a: RawTrackPoint, b: RawTrackPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(h));
}

function resample(
  points: (RawTrackPoint & { ele: number })[],
  dist: number[]
): Omit<ProfilePoint, 'grade'>[] {
  const total = dist[dist.length - 1];
  const out: Omit<ProfilePoint, 'grade'>[] = [];
  let j = 0;
  for (let d = 0; d <= total; d += SAMPLE_SPACING) {
    while (j < dist.length - 2 && dist[j + 1] < d) j++;
    const span = dist[j + 1] - dist[j];
    const t = span > 0 ? (d - dist[j]) / span : 0;
    const a = points[j];
    const b = points[j + 1];
    out.push({
      d,
      ele: a.ele + (b.ele - a.ele) * t,
      lat: a.lat + (b.lat - a.lat) * t,
      lng: a.lng + (b.lng - a.lng) * t,
    });
  }
  // Always include the exact end point so the profile spans the full route
  const last = points[points.length - 1];
  if (out[out.length - 1].d < total) {
    out.push({ d: total, ele: last.ele, lat: last.lat, lng: last.lng });
  }
  return out;
}

function smooth(values: number[], halfWindow: number): number[] {
  return values.map((_, i) => {
    const from = Math.max(0, i - halfWindow);
    const to = Math.min(values.length - 1, i + halfWindow);
    let sum = 0;
    for (let k = from; k <= to; k++) sum += values[k];
    return sum / (to - from + 1);
  });
}

function hysteresisTotals(values: number[]): { gain: number; loss: number } {
  let gain = 0;
  let loss = 0;
  let ref = values[0];
  for (const v of values) {
    const diff = v - ref;
    if (diff >= HYSTERESIS) {
      gain += diff;
      ref = v;
    } else if (diff <= -HYSTERESIS) {
      loss -= diff;
      ref = v;
    }
  }
  return { gain, loss };
}

/** Returns null when the track has fewer than 2 points with elevation */
export function buildElevationProfile(raw: RawTrackPoint[]): ElevationProfile | null {
  const points = raw.filter(
    (p): p is RawTrackPoint & { ele: number } =>
      p.ele != null && Number.isFinite(p.ele)
  );
  if (points.length < 2) return null;

  const dist = [0];
  for (let i = 1; i < points.length; i++) {
    dist.push(dist[i - 1] + haversine(points[i - 1], points[i]));
  }
  if (dist[dist.length - 1] < SAMPLE_SPACING) return null;

  const sampled = resample(points, dist);
  const smoothed = smooth(
    sampled.map((p) => p.ele),
    SMOOTH_HALF_WINDOW
  );

  const profile: ProfilePoint[] = sampled.map((p, i) => {
    const from = Math.max(0, i - GRADE_HALF_WINDOW);
    const to = Math.min(sampled.length - 1, i + GRADE_HALF_WINDOW);
    const run = sampled[to].d - sampled[from].d;
    const grade = run > 0 ? ((smoothed[to] - smoothed[from]) / run) * 100 : 0;
    return { ...p, ele: smoothed[i], grade };
  });

  const { gain, loss } = hysteresisTotals(smoothed);

  return {
    points: profile,
    distance: dist[dist.length - 1],
    gain,
    loss,
    max: Math.max(...smoothed),
    min: Math.min(...smoothed),
  };
}

/** Grade buckets used to colour the profile, from flat to steep */
export const GRADE_BUCKETS = [
  { max: 3, color: '#bfe23a', label: '< 3%' }, // balak-500
  { max: 6, color: '#f8c174', label: '3–6%' }, // balak-orange-300
  { max: 9, color: '#ECA74B', label: '6–9%' }, // balak-orange-500
  { max: 12, color: '#C37474', label: '9–12%' }, // balak-red-500
  { max: Infinity, color: '#924d4d', label: '> 12%' }, // balak-red-700
] as const;

/** Bucket index for a grade; descents count as flat */
export function gradeBucket(grade: number): number {
  return GRADE_BUCKETS.findIndex((b) => grade < b.max);
}
