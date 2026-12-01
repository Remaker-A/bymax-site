// 笔：记录笔位与方向，把一串笔画编译成 SVG path、弧长表，
// 以及 "纵向位置 -> 弧长" 的查找表（滚动到哪，笔就画到哪）。
import { type P, type Seg, clamp, len, norm, sub, through, bez } from './geometry';

export type Item = Seg | { lift: P } | { w: number };

const endTan = (s: Seg): P => {
  let t = sub(s[3], s[2]);
  if (len(t) < 0.01) t = sub(s[3], s[1]);
  return norm(t);
};
const startTan = (s: Seg): P => {
  let t = sub(s[1], s[0]);
  if (len(t) < 0.01) t = sub(s[2], s[0]);
  return norm(t);
};

export class Pen {
  items: Item[] = [];
  p: P = [0, 0];
  t: P = [0, 1];
  intro = -1; // 首屏那一段结束的位置：进入页面时先画到这里

  start(p: P, tan: P) {
    this.p = p;
    this.t = norm(tan);
    this.items.push({ lift: p });
    return this;
  }

  // 自由走线：从当前笔位平滑地经过这些点
  go(pts: P[], tan?: P) {
    const segs = through([this.p, ...pts], this.t, tan);
    if (!segs.length) return this;
    this.take(segs);
    return this;
  }

  // 标注笔画（圈、下划线、对勾…）：先从当前位置引到起点，再画形状本身
  stroke(shape: Seg[], lead: P[] = []) {
    if (!shape.length) return this;
    this.go([...lead, shape[0][0]], startTan(shape[0]));
    this.take(shape);
    return this;
  }

  // 抬笔再落笔：用于不连笔的小插图
  lift(shape: Seg[]) {
    if (!shape.length) return this;
    this.items.push({ lift: shape[0][0] });
    this.take(shape);
    return this;
  }

  // 装饰笔画：不改变笔位，画完回到原来的位置继续走
  deco(shapes: Seg[][]) {
    const p = this.p;
    const t = this.t;
    for (const s of shapes) this.lift(s);
    this.items.push({ lift: p });
    this.p = p;
    this.t = t;
    return this;
  }

  weight(w: number) {
    this.items.push({ w });
    return this;
  }

  markIntro() {
    this.intro = this.items.length;
    return this;
  }

  private take(segs: Seg[]) {
    this.items.push(...segs);
    const last = segs[segs.length - 1];
    this.p = last[3];
    this.t = endTan(last);
  }
}

export type Stroke = { d: string; a: number; b: number; w: number };
export type Track = { X: number[]; Y: number[]; S: number[]; M: number[] };
export type Compiled = { strokes: Stroke[]; track: Track; total: number; intro: number };

const r1 = (v: number) => Math.round(v * 10) / 10;

export function compile(pen: Pen, baseW = 2): Compiled {
  const strokes: Stroke[] = [];
  const X: number[] = [];
  const Y: number[] = [];
  const S: number[] = [];
  const M: number[] = []; // M[i] = 到第 i 个采样点为止笔到过的最低位置（y 的累计最大值）
  let w = baseW;
  let cur: Stroke | null = null;
  let at: P | null = null;
  let intro = 0;
  const lastS = () => (S.length ? S[S.length - 1] : 0);

  pen.items.forEach((it, i) => {
    if (i === pen.intro) intro = lastS();
    if (!Array.isArray(it)) {
      if ('w' in it) {
        if (it.w !== w) {
          w = it.w;
          cur = null;
        }
        return;
      }
      const [lx, ly] = it.lift;
      X.push(lx);
      Y.push(ly);
      S.push(lastS());
      M.push(Math.max(M.length ? M[M.length - 1] : ly, ly));
      cur = null;
      return;
    }
    const s = it as Seg;
    if (!cur || !at || Math.abs(at[0] - s[0][0]) > 0.05 || Math.abs(at[1] - s[0][1]) > 0.05) {
      cur = { d: 'M' + r1(s[0][0]) + ' ' + r1(s[0][1]), a: lastS(), b: 0, w };
      strokes.push(cur);
      if (!X.length) {
        X.push(s[0][0]);
        Y.push(s[0][1]);
        S.push(0);
        M.push(s[0][1]);
      }
    }
    cur.d += 'C' + r1(s[1][0]) + ' ' + r1(s[1][1]) + ' ' + r1(s[2][0]) + ' ' + r1(s[2][1]) + ' ' + r1(s[3][0]) + ' ' + r1(s[3][1]);
    at = s[3];
    const approx = len(sub(s[1], s[0])) + len(sub(s[2], s[1])) + len(sub(s[3], s[2]));
    const n = clamp(Math.ceil(approx / 5), 3, 200);
    for (let k = 1; k <= n; k++) {
      const q = bez(s, k / n);
      const j = X.length - 1;
      X.push(q[0]);
      Y.push(q[1]);
      S.push(S[j] + Math.hypot(q[0] - X[j], q[1] - Y[j]));
      M.push(Math.max(M[j], q[1]));
    }
    cur.b = lastS();
  });

  const total = lastS();
  if (pen.intro < 0 || pen.intro >= pen.items.length) intro = 0;
  return { strokes, track: { X, Y, S, M }, total, intro };
}

// 笔画到纵向位置 y 时的弧长：用累计最大 y 反查，笔回头画圈时进度不会倒退
export function arcAtY(tr: Track, y: number, total: number): number {
  const { M, S } = tr;
  if (!M.length || y >= M[M.length - 1]) return total;
  let lo = 0;
  let hi = M.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (M[mid] <= y) lo = mid;
    else hi = mid - 1;
  }
  return S[lo];
}

// 弧长 s 处的笔尖位置与方向 [x, y, dx, dy]
export function pointAt(tr: Track, s: number): [number, number, number, number] {
  const { X, Y, S } = tr;
  if (X.length < 2) return [X[0] || 0, Y[0] || 0, 0, 1];
  let lo = 0;
  let hi = S.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (S[mid] < s) lo = mid + 1;
    else hi = mid;
  }
  while (lo + 1 < S.length && S[lo + 1] === S[lo] && S[lo] <= s) lo++;
  const i = Math.max(1, lo);
  const f = (s - S[i - 1]) / (S[i] - S[i - 1] || 1);
  return [X[i - 1] + (X[i] - X[i - 1]) * f, Y[i - 1] + (Y[i] - Y[i - 1]) * f, X[i] - X[i - 1], Y[i] - Y[i - 1]];
}
