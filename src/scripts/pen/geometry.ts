// 手写笔迹的几何工具：贝塞尔、平滑过点、圈 / 下划线 / 对勾 / 山脊 / 横扫线
export type P = [number, number];
export type Seg = [P, P, P, P];
export type Box = { x: number; y: number; w: number; h: number };

export const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
export const len = (a: P) => Math.hypot(a[0], a[1]);
export const norm = (a: P): P => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l];
};
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// 固定种子的伪随机，保证每次渲染一致
export const rng = (seed: number) => {
  let s = (Math.floor(Math.abs(seed) * 1000) % 2147483646) + 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

export function bez(s: Seg, t: number): P {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [
    a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0],
    a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1],
  ];
}

// 过一串点的平滑三次曲线；startTan / endTan 用来和前后笔画的方向衔接
export function through(pts: P[], startTan?: P, endTan?: P): Seg[] {
  const n = pts.length - 1;
  if (n < 1) return [];
  const d: number[] = [];
  for (let i = 0; i < n; i++) d[i] = Math.max(len(sub(pts[i + 1], pts[i])), 0.01);
  const tan: P[] = [];
  tan[0] = startTan ? norm(startTan) : norm(sub(pts[1], pts[0]));
  for (let i = 1; i < n; i++) {
    const a = mul(sub(pts[i], pts[i - 1]), d[i] / d[i - 1]);
    const b = mul(sub(pts[i + 1], pts[i]), d[i - 1] / d[i]);
    tan[i] = norm(add(a, b));
  }
  tan[n] = endTan ? norm(endTan) : norm(sub(pts[n], pts[n - 1]));
  const out: Seg[] = [];
  for (let i = 0; i < n; i++) {
    const h = d[i] / 3;
    out.push([pts[i], add(pts[i], mul(tan[i], h)), sub(pts[i + 1], mul(tan[i + 1], h)), pts[i + 1]]);
  }
  return out;
}

export const line = (a: P, b: P): Seg => [a, add(a, mul(sub(b, a), 1 / 3)), add(a, mul(sub(b, a), 2 / 3)), b];
export const poly = (pts: P[]): Seg[] => pts.slice(1).map((p, i) => line(pts[i], p));

// 手绘的圈：转一圈多一点，半径略微外扩，收尾越过起点
// start：起笔角度（默认左上）；dir：1 顺时针、-1 逆时针（屏幕坐标）；turns：转多少圈
export function ovalPts(b: Box, seed: number, rot = 0, start?: number, dir = 1, turns = 1.12): P[] {
  const r = rng(seed * 97 + 13);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const th0 = start ?? -2.4 + (r() - 0.5) * 0.5;
  const n = Math.max(15, Math.round(turns * 16));
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const out: P[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const th = th0 + dir * f * turns * Math.PI * 2;
    const grow = 1 + 0.07 * f + (r() - 0.5) * 0.05;
    const x = Math.cos(th) * (b.w / 2) * grow;
    const y = Math.sin(th) * (b.h / 2) * grow;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}

// 手绘下划线：略有起伏，末端向上挑一下
export function underPts(x: number, y: number, w: number, seed: number): P[] {
  const r = rng(seed * 31 + 7);
  const n = Math.max(4, Math.round(w / 70));
  const out: P[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    out.push([x + w * f, y + Math.sin(f * Math.PI * 1.3) * 2.2 - f * 3 + (r() - 0.5) * 2]);
  }
  out.push([x + w + 8, y - 6 + (r() - 0.5) * 2]);
  return out;
}

export function checkSegs(x: number, y: number, s: number): Seg[] {
  return [line([x, y], [x + s * 0.38, y + s * 0.5]), line([x + s * 0.38, y + s * 0.5], [x + s, y - s * 0.62])];
}

export function ridgePts(x: number, y: number, w: number, h: number, seed: number): P[] {
  const r = rng(seed * 17 + 1);
  const out: P[] = [[x, y + h]];
  for (let i = 1; i <= 9; i++) {
    const t = i / 9;
    const peak = Math.abs(Math.sin(t * Math.PI * 3.1)) * h;
    out.push([x + w * t, y + h - peak * (0.55 + 0.45 * t) + (r() - 0.5) * 4]);
  }
  return out;
}

// 两点之间带横向起伏的中间点（用来画跨过分隔线的横扫）
export function sweepPts(from: P, to: P, amp: number, seed: number, n = 6): P[] {
  const r = rng(seed * 53 + 5);
  const dir = sub(to, from);
  const nrm = norm([-dir[1], dir[0]]);
  const out: P[] = [];
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const k = Math.sin(f * Math.PI * 2 + seed) * amp + (r() - 0.5) * amp * 0.8;
    out.push(add(add(from, mul(dir, f)), mul(nrm, k)));
  }
  return out;
}

// 沿侧边留白向下走的点，带轻微左右抖动
export function gutterPts(x: number, y0: number, y1: number, seed: number, step = 84, amp = 7): P[] {
  const r = rng(seed * 71 + 3);
  const n = Math.max(1, Math.round(Math.abs(y1 - y0) / step));
  const out: P[] = [];
  for (let i = 1; i <= n; i++) out.push([x + (r() - 0.5) * 2 * amp, y0 + ((y1 - y0) * i) / n]);
  return out;
}
