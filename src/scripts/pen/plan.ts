// 规划：这条线在页面上具体怎么走。每一笔都锚定在真实元素上，先量位置再落笔。
import { Pen } from './pen';
import { type P, clamp, through, poly, ovalPts, underPts, checkSegs, sweepPts, gutterPts } from './geometry';

export type R = { x: number; y: number; w: number; h: number; r: number; b: number; cx: number; cy: number };

export function plan(page: HTMLElement, w: number): Pen {
  const pr = page.getBoundingClientRect();
  const rel = (b: DOMRect): R => {
    const x = b.left - pr.left;
    const y = b.top - pr.top;
    return { x, y, w: b.width, h: b.height, r: x + b.width, b: y + b.height, cx: x + b.width / 2, cy: y + b.height / 2 };
  };
  const A = (e: Element | null) => (e ? rel(e.getBoundingClientRect()) : null);
  const lines = (e: Element) => Array.from(e.getClientRects()).map(rel);
  const textBox = (e: Element) => {
    const g = document.createRange();
    g.selectNodeContents(e);
    return rel(g.getBoundingClientRect());
  };

  const L = clamp(w * 0.07, 40, 84);
  // 右留白放在内容区右边缘之外，免得竖线穿过 step 标签（tool_call 等）
  const headR = A(document.querySelector('.step-head'))?.r ?? w - L;
  const Rg = clamp(headR + 22, w - L, w - 10);
  let side = 0; // 0 左留白，1 右留白
  const gx = () => (side ? Rg : L);
  const pen = new Pen();
  const descend = (y: number, seed: number) => {
    if (y > pen.p[1] + 24) pen.go(gutterPts(gx(), pen.p[1], y, seed));
  };

  // 首屏右上角：plan -> act -> check 的小循环
  const loop = (cx: number, cy: number, r: number) => {
    const o = (x: number, y: number, s: number) => through(ovalPts({ x: x - r * 0.5, y: y - r * 0.5, w: r, h: r }, s));
    pen.deco([
      o(cx - r, cy, 1),
      o(cx, cy - r * 0.72, 2),
      o(cx + r, cy, 3),
      poly([[cx - r * 0.55, cy - r * 0.7], [cx - r * 0.12, cy - r * 0.92]]),
      poly([[cx + r * 0.12, cy - r * 0.92], [cx + r * 0.55, cy - r * 0.7]]),
      poly([[cx + r * 0.75, cy + r * 0.5], [cx, cy + r * 1.05], [cx - r * 0.75, cy + r * 0.5]]),
    ]);
  };

  // 一处标注：下划线 / 圈 / 5 个对勾 / 山脊
  const mark = (e: HTMLElement, seed: number) => {
    const rs = lines(e);
    if (!rs.length) return;
    const r0 = rs[0];
    const kind = e.dataset.sketch ?? (e.tagName === 'STRONG' ? 'underline' : undefined);
    const group = e.dataset.sketchGroup;
    if (kind === 'underline') {
      descend(r0.y - 36, seed);
      // 下划线原地画出，不让笔横穿正文：笔留在留白里，画完仍在原处
      pen.deco(rs.map((r, k) => through(underPts(r.x - 2, r.b + 2, r.w + 4, seed + k))));
    } else if (kind === 'circle') {
      const bx = r0.w * 0.62 + 14;
      const by = r0.h * 0.9 + 4;
      const box = { x: r0.cx - bx, y: r0.cy - by, w: bx * 2, h: by * 2 };
      // 小圈原地画出：它左边紧挨着文字，笔引进引出都会划到字
      pen.deco([through(ovalPts(box, seed))]);
    } else if (group === 'five') {
      const q = rs[rs.length - 1];
      const s = 15;
      pen.deco(Array.from({ length: 5 }, (_, k) => checkSegs(q.x + 2 + k * s * 1.2, q.y - 8 + (k % 2 ? 1 : -1), s)));
    } else if (group === 'ridge') {
      // 整堆照片外面画一个大圈。笔从所在一侧的留白向下进入圈的侧边，
      // 绕一圈多一点后仍向下离开，不用掉头；圈顶贴着上方说明文字的下沿，旗插在文字右边的圈顶上
      const pile = A(e.querySelector('.pile')) ?? r0;
      const note = e.previousElementSibling ? textBox(e.previousElementSibling) : null;
      const topY = (note ? note.b : pile.y - 40) + 14;
      const botY = pile.b + 18;
      const cy = (topY + botY) / 2;
      const ry = (botY - topY) / 2 / 1.09;
      const rx = Math.min(pile.w * 0.54, (w - 2 * L) / 2 - 8);
      const box = { x: pile.cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 };
      const ring = side ? ovalPts(box, seed + 3, 0, 0, 1, 1.08) : ovalPts(box, seed + 3, 0, Math.PI, -1, 1.08);
      descend(cy - 90, seed);
      pen.stroke(through(ring));
      const right = (note ? note.r : pile.cx) + 36;
      const cand = ring.filter((q) => q[1] < cy && q[0] > right && q[0] < pile.r - 20);
      if (cand.length) {
        const pk = cand.reduce((a, b) => (b[1] < a[1] ? b : a));
        pen.deco([
          poly([pk, [pk[0], pk[1] - 26]]),
          poly([[pk[0], pk[1] - 26], [pk[0] + 16, pk[1] - 20], [pk[0], pk[1] - 13]]),
        ]);
      }
      pen.go([[gx(), pen.p[1] + 70]], [0, 1]);
    }
  };

  // 起笔：从左侧留白落下，在标题下划一道，再绕到右侧
  const h1 = document.querySelector('h1');
  const t1 = h1 ? textBox(h1) : null;
  if (t1) {
    // 直接量基线：往标题末尾放一个零尺寸的 inline-block，读它的底边
    const probe = document.createElement('span');
    probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    h1!.appendChild(probe);
    const base = probe.getBoundingClientRect().bottom - pr.top;
    probe.remove();
    const foot = base + 14;
    // 从顶上落在眼睛左侧，贴着标题左边下来，从左往右给大标题划一道，再甩到右侧留白
    const sx = t1.x - 34;
    pen.start([sx, -30], [0.05, 1]);
    pen.go([[sx + 6, base * 0.5], [sx - 4, foot - 18]]);
    pen.stroke(through(underPts(t1.x - 6, foot, t1.w + 10, 1)), [[t1.x - 14, foot + 2]]);
    pen.go([[(t1.r + Rg) / 2, foot + 30], [Rg, foot + 110]]);
    side = 1;
  } else {
    pen.start([L, -24], [0, 1]);
  }
  pen.markIntro();

  // 每个板块：沿留白下行，到交界处横扫到另一侧，再画这个板块里的标注
  const heads = Array.from(document.querySelectorAll<HTMLElement>('[data-anchor]:not(.prose), .prose h2'));
  heads.forEach((sec, i) => {
    if (i === 0 || sec.classList.contains('footer')) return; // 页脚不换边，直接在本侧下来收笔
    const s = A(sec)!;
    // 空隙按真正的内容算：上一块最后一个元素的底边，到这一块标题的顶边（首页板块自带内边距）
    let last: Element | null = sec.previousElementSibling;
    while (last && last.lastElementChild && !getComputedStyle(last.lastElementChild).display.startsWith('inline'))
      last = last.lastElementChild;
    const prev = A(last);
    const head = A(sec.querySelector('.step-head, h1, h2')) ?? s;
    // 第二屏的插画比标题高，交界线要让到插画上方
    const art = A(sec.querySelector('.log-art'));
    const cTop = sec.matches('h2') ? s.y : art ? Math.min(head.y, art.y) - 26 : head.y;
    const gapTop = prev && prev.b < cTop ? prev.b : cTop - 70;
    const ym = (gapTop + cTop) / 2;
    const amp = Math.min(22, (cTop - gapTop) * 0.22);
    descend(ym, i);
    side = side ? 0 : 1;
    const mid: P = [gx(), ym + 4];
    const to: P = [gx(), art ? ym + 30 : Math.max(ym + 40, cTop + 24)];
    pen.go([...sweepPts(pen.p, mid, amp, i), mid, to]);
    sec.querySelectorAll<HTMLElement>('[data-sketch],[data-sketch-group]').forEach((e, k) => mark(e, i * 10 + k));
    // 第二屏：笔绕着文案画一个大圈，最后停在按钮旁边（笔尖落点）
    if (sec.classList.contains('log')) {
      const cp = A(sec.querySelector('.log-copy'));
      const bt = A(sec.querySelector('.btns'));
      if (cp && bt) {
        // 圈收在文案外侧：上沿在标题上方，右侧走右留白，不穿字；末点落在按钮左边，再退回留白
        const top = Math.min(cp.y - 44, (art ? art.y : cp.y) - 30);
        const over: P[] = art ? [[art.x + art.w * 0.4, top + 4], [art.x + art.w * 0.84, top - 6]] : [];
        pen.go([...over, [cp.x + cp.w * 0.5, top], [Rg - 10, top + 26], [Rg, cp.cy], [Rg - 20, bt.cy - 16], [bt.r + 30, bt.cy - 8], [bt.x - 22, bt.cy + 2], [bt.x - 34, bt.cy + 12]]);
      }
    }
    // 案例页：每一节正文里第一句加粗的关键句，原地画一道下划线
    if (sec.matches('.prose h2')) {
      for (let n = sec.nextElementSibling; n && n.tagName !== 'H2'; n = n.nextElementSibling) {
        const st = n.querySelector<HTMLElement>('strong');
        if (st) {
          mark(st, i * 10 + 7);
          break;
        }
      }
    }
  });

  // 收笔：在页脚标题下划一道
  const ft = document.querySelector('.footer h2');
  if (ft) {
    const t = textBox(ft);
    descend(t.y - 30, 77);
    pen.stroke(through(underPts(t.x - 2, t.b + 2, t.w + 6, 7)), [[(gx() + t.x) / 2, t.b + 4]]);
  } else {
    descend(page.scrollHeight - 140, 77);
  }
  return pen;
}
