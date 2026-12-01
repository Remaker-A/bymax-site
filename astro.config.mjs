import { defineConfig } from 'astro/config';

// 静态输出：dist/ 带相对路径，可挂在任意子路径下
// 当前部署在 GitHub Pages 项目页
export default defineConfig({
  site: 'https://remaker-a.github.io/bymax-site/',
  output: 'static',
  build: { format: 'directory' },
  compressHTML: true,
});
