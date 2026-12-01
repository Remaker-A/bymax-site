// 构建后把 dist 里以 / 开头的 href/src 改成相对路径，
// 使 dist/ 可以直接双击打开，或挂到任意子路径下。
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));

function* walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

// srcset 里的每一档也要改写（Astro 的 Image 组件会生成 srcset）
function mapSrcset(html, fn) {
  return html.replace(/\b(srcset|imagesrcset)="([^"]*)"/g, (m, attr, list) => {
    const next = list
      .split(',')
      .map((part) => {
        const t = part.trim();
        if (!t) return t;
        const sp = t.search(/\s/);
        const url = sp === -1 ? t : t.slice(0, sp);
        if (!url.startsWith('/') || url.startsWith('//')) return t;
        return fn(url) + (sp === -1 ? '' : t.slice(sp));
      })
      .join(', ');
    return `${attr}="${next}"`;
  });
}

let changed = 0;
const usedJs = new Set();
for (const file of walk(dist)) {
  const depth = relative(dist, file).split(sep).length - 1;
  const prefix = depth === 0 ? './' : '../'.repeat(depth);
  const html = readFileSync(file, 'utf8');
  // file:// 下浏览器会拦外链的 module 脚本，把它内联进页面（脚本无 import，体积很小）
  const inlined = html.replace(
    /<script type="module" src="(\/_astro\/[^"]+\.js)"><\/script>/g,
    (m, src) => {
      const f = join(dist, src.slice(1));
      if (!existsSync(f)) return m;
      usedJs.add(f);
      return `<script type="module">${readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`;
    },
  );
  // 404 页会在任意深度的地址下返回，相对路径会失效，保留绝对路径；
  // 部署到子路径（如 GitHub Pages 项目页）时，用 BASE_PATH 给这些绝对路径补上前缀
  const is404 = file.endsWith(`${sep}404.html`);
  const base = (process.env.BASE_PATH || '').replace(/\/+$/, '');
  const relUrl = (p) => {
    const target = p === '' || p.endsWith('/') ? p + 'index.html' : p;
    return `${prefix}${target}`;
  };
  const out = is404
    ? base
      ? mapSrcset(
          inlined.replace(/\b(href|src)="\/(?!\/)/g, (_, attr) => `${attr}="${base}/`),
          (u) => base + u,
        )
      : inlined
    : mapSrcset(
        inlined.replace(/\b(href|src)="\/(?!\/)([^"]*)"/g, (_, attr, p) => `${attr}="${relUrl(p)}"`),
        (u) => relUrl(u.slice(1)),
      );
  if (out !== html) {
    writeFileSync(file, out);
    changed++;
  }
}

for (const f of usedJs) rmSync(f);

// CSS 在 dist/_astro/ 下，里面引用 public 资源（字体）的 url(/...) 改成 url(../...)
for (const e of readdirSync(join(dist, '_astro'))) {
  if (!e.endsWith('.css')) continue;
  const f = join(dist, '_astro', e);
  const css = readFileSync(f, 'utf8');
  const out = css.replace(/url\(\s*(["']?)\/(?!\/)/g, 'url($1../');
  if (out !== css) writeFileSync(f, out);
}
console.log(`relativize: rewrote ${changed} html file(s)`);
