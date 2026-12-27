/**
 * Tracing geometry, independent of React. Guides are drawn in a 0–1 box (x right,
 * y down) so they scale to any screen. A guide is a list of strokes in writing order;
 * each stroke is a list of points in the direction it should be traced.
 */

export type Pt = readonly [number, number];
export type GuideStroke = Pt[];

// ---------- Builders ----------

/** Straight line from a to b. */
export const line = (a: Pt, b: Pt): Pt[] => [a, b];

/** A polyline through the points. */
export const poly = (...pts: Pt[]): Pt[] => pts;

/**
 * Elliptical arc. Angles in degrees: 0 = right, 90 = bottom, -90 = top (y is down),
 * so increasing angles go clockwise on screen. Use from > to for anticlockwise.
 */
export function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Pt[] {
  const steps = Math.max(6, Math.ceil(Math.abs(to - from) / 8));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as const;
  });
}

/** Joins pieces into one stroke (each piece continues from the previous). */
export const join = (...parts: Pt[][]): Pt[] => parts.flat();

// ---------- Sampling and progress ----------

/** Evenly spaced points along a stroke, `spacing` apart (same units as the points). */
export function resample(stroke: readonly Pt[], spacing: number): Pt[] {
  if (stroke.length < 2) return [...stroke];
  const out: Pt[] = [stroke[0]];
  let carry = 0;
  for (let i = 1; i < stroke.length; i++) {
    const [x0, y0] = stroke[i - 1];
    const [x1, y1] = stroke[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    let d = spacing - carry;
    while (d <= len) {
      const k = d / len;
      out.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]);
      d += spacing;
    }
    carry = len - (d - spacing);
  }
  const last = stroke[stroke.length - 1];
  const tail = out[out.length - 1];
  if (Math.hypot(last[0] - tail[0], last[1] - tail[1]) > spacing * 0.3) out.push(last);
  return out;
}

/** Scales a 0–1 stroke into a box of `size` px, offset by (ox, oy). */
export const toPixels = (stroke: readonly Pt[], size: number, ox = 0, oy = 0): Pt[] => stroke.map(([x, y]) => [ox + x * size, oy + y * size]);

/**
 * Moves tracing progress forward. `samples` are evenly spaced pixel points of the
 * current stroke and `done` is how many are traced. Progress moves up to the sample
 * nearest the finger, if it is within `tolerance` px and at most `lookahead` samples
 * past the progress, so the finger must follow the guide in its direction (moving
 * backwards gains nothing). Progress never goes back: lifting or wandering off keeps it.
 */
export function advance(samples: readonly Pt[], done: number, finger: { x: number; y: number }, tolerance: number, lookahead = 6): number {
  let nearest = -1;
  let min = Infinity;
  const end = Math.min(samples.length, done + lookahead + 1);
  for (let i = Math.max(0, done - 1); i < end; i++) {
    const d = Math.hypot(samples[i][0] - finger.x, samples[i][1] - finger.y);
    if (d < min) {
      min = d;
      nearest = i;
    }
  }
  return min <= tolerance ? Math.max(done, nearest + 1) : done;
}

/**
 * Follows one touch: it only starts counting once the finger reaches the current
 * progress point (the green dot), then moves progress with `advance`. Fast moves are
 * walked in small steps. Call `reset()` on a new touch and when a stroke is finished.
 */
export class TraceFollower {
  private engaged = false;
  private last: { x: number; y: number } | null = null;

  reset(): void {
    this.engaged = false;
    this.last = null;
  }

  /** New progress for `samples` after the finger moved to p. */
  move(samples: readonly Pt[], done: number, p: { x: number; y: number }, tolerance: number, spacing: number): number {
    const from = this.last ?? p;
    this.last = p;
    const steps = Math.min(200, Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / (spacing / 2))));
    const lookahead = Math.ceil(tolerance / spacing);
    let next = done;
    for (let i = 1; i <= steps; i++) {
      const q = { x: from.x + ((p.x - from.x) * i) / steps, y: from.y + ((p.y - from.y) * i) / steps };
      if (!this.engaged) {
        const at = samples[Math.min(next, samples.length - 1)];
        if (!at || Math.hypot(at[0] - q.x, at[1] - q.y) > tolerance) continue;
        this.engaged = true;
      }
      next = advance(samples, next, q, tolerance, lookahead);
    }
    return next;
  }
}

/** Distance from a point to the nearest point of a polyline (for "is the finger on the road"). */
export function distanceToPath(path: readonly Pt[], x: number, y: number): number {
  let min = Infinity;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1];
    const [bx, by] = path[i];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
    min = Math.min(min, Math.hypot(x - (ax + dx * k), y - (ay + dy * k)));
  }
  return min;
}
