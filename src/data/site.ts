import type { ImageMetadata } from 'astro';
import haituoRidge from '../assets/life/haituo-ridge.webp';
import snowSunset from '../assets/life/snow-sunset.webp';
import beachJapan from '../assets/life/beach-japan.webp';
import haituo30k from '../assets/life/haituo-30k.webp';
import climbing from '../assets/life/climbing.webp';
import artBasel from '../assets/life/art-basel.webp';
import cyberFigure from '../assets/life/cyber-figure.webp';
import beforeRun from '../assets/life/before-run.webp';

export type Step = {
  id: string;
  no: string;
  title: string;
  label: string;
};

export type Project = {
  slug: string;
  title: string;
  tag: string;
  year: string;
  desc: string;
  award?: string;
  href?: string;
  external?: boolean;
  order: number;
};

export type CaseMeta = {
  slug: string;
  title: string;
  kicker: string;
  summary: string;
  role: string;
  period: string;
  status: string;
  award?: string;
  order: number;
};

export const profile = {
  name: '骆艺恒',
  role: 'Agent 产品工程师',
  city: '北京',
  email: '15005856986@139.com',
  github: 'https://github.com/Remaker-A',
  githubLabel: 'github.com/Remaker-A',
  research: 'https://remaker-a.github.io/zh/',
  researchLabel: 'remaker-a.github.io',
  availability: '可尽快入职 · 每周 5 天 · 连续 6 个月以上',
  education: '燕山大学 & 科廷大学 · 工业工程（中外合作）· 2028 届',
  lede: '定义 Agent 的任务流、工具与上下文，自己写代码验证，自己搭评测证明它可靠。',
};

export const steps: Step[] = [
  { id: 'input', no: '00', title: '开场', label: 'input' },
  { id: 'intern', no: '01', title: '实习', label: 'intern' },
  { id: 'work', no: '02', title: '作品', label: 'tool_call' },
  { id: 'eval', no: '03', title: '评测', label: 'eval' },
  { id: 'research', no: '04', title: '研究', label: 'research' },
  { id: 'side', no: '05', title: '生活', label: 'side_quest' },
];

export const projects: Project[] = [
  {
    slug: 'tapnow-cs-agent',
    title: 'Tapnow 客服 Agent',
    tag: '2026 · 已上线',
    desc: '把客服 Agent 从 bad case 审计推进到正式上线：架构对比、渐进式披露、评测器自我校准。',
    award: '已上线',
    href: '/work/tapnow-cs-agent/',
    order: 1,
  },
  {
    slug: 'firstaid-copilot',
    title: 'FirstAid Copilot',
    tag: '2026 · 冠军',
    desc: '双端离线多模态急救 Agent。规则状态机推进关键阶段，模型异步补充，弱网与断网下也能走完全流程。',
    award: 'Gemma 4 · Edge AI 赛道冠军',
    href: '/work/firstaid-copilot/',
    order: 2,
  },
  {
    slug: 'pearl',
    title: 'PEARL / Agent Evolution',
    tag: '进行中 · 研究',
    desc: 'Agent 经验复用中的条件丢失。实验设计已冻结，正在实现各组 Agent 并进入试点。',
    href: '/work/pearl/',
    order: 3,
  },
  {
    slug: 'multi-agent-video',
    title: 'Multi-Agent 视频创作平台',
    tag: '2025.12 · 冠军',
    desc: '48 小时独立完成产品、前后端与 Agent 流程。导演 Agent 编排编剧、分镜、动画与美术。',
    award: 'Bohack 2025 赛道冠军',
    order: 4,
  },
  {
    slug: 'dual-arm-robot',
    title: '双臂机器人交互系统',
    tag: '2026.03 · 冠军',
    desc: '5 人团队 48 小时。语音 → 意图 → 动作工具序列，端到端约 1–2 秒。',
    award: '具身智能 × OpenClaw 冠军',
    order: 5,
  },
  {
    slug: 'video-prompt',
    title: '多段视频生成 Prompt 优化器',
    tag: '冠军',
    desc: '针对生成时长限制与多片段拼接断裂，维护相邻片段之间的上下文与承接关系。',
    award: '北京 Way to AGI Hackathon 冠军',
    order: 6,
  },
  {
    slug: 'arch-tool',
    title: '3D 建筑辅助工具',
    tag: '2025.12 · 冠军',
    desc: 'Bohack 2025 另一赛道，负责产品方向。',
    award: 'Bohack 2025 赛道冠军',
    order: 7,
  },
];

export const cases: CaseMeta[] = [
  {
    slug: 'tapnow-cs-agent',
    title: '把客服 Agent 推上线',
    kicker: 'Tapnow · 产品工程师 · 2026.03–07',
    summary:
      '一个已经在跑的客服 Agent，回答错配、无依据编造政策、回复慢。这次改造的重点不是加功能，而是先确认我们在测的东西本身是否可信。',
    role: '产品工程师（实习）',
    period: '2026.03 – 2026.07',
    status: '已上线',
    order: 1,
  },
  {
    slug: 'firstaid-copilot',
    title: '端侧 Agent 的可靠性约束',
    kicker: 'Gemma 4 开发者大赛 · Edge AI 赛道冠军 · 2026',
    summary:
      '急救现场不能等模型想清楚。规则状态机先把关键步骤推下去，模型只在后面补充，并且允许它超时、允许它被丢弃。',
    role: '产品、架构与主要软件开发',
    period: '2026',
    status: '冠军',
    award: 'Edge AI 赛道冠军',
    order: 2,
  },
  {
    slug: 'pearl',
    title: 'PEARL：Agent 经验复用的条件丢失',
    kicker: '研究 · 进行中',
    summary:
      'Agent 从过去的任务里学到的经验，换个场景就可能变成误导。这个项目想弄清经验在压缩和复用时丢掉了什么，以及能不能被测量。',
    role: '研究与架构设计',
    period: '2026 –',
    status: 'Phase 0 完成',
    order: 3,
  },
];

export type Photo = {
  img: ImageMetadata;
  alt: string;
  caption: string;
};

// 原图在 src/assets/life，构建时由 Astro 按显示尺寸生成多档 webp
export const lifePhotos: Photo[] = [
  { img: haituoRidge, alt: '越野跑途中，拄着登山杖站在长满草的山坡上', caption: '海陀山 30K，跑到一半' },
  { img: snowSunset, alt: '戴着头灯和兜帽，身后是日落时的雪山', caption: '雪山上看日落' },
  { img: beachJapan, alt: '在海边沿着浪花往前走，远处是岛上的灯塔', caption: '日本，海边走走' },
  { img: haituo30k, alt: '赛前在起点前比手势，胸前别着号码布', caption: '海陀山 30K 起点' },
  { img: climbing, alt: '俯拍在室内抱石墙上攀爬', caption: '攀岩' },
  { img: artBasel, alt: '站在 Art Basel 的展墙前', caption: 'Art Basel' },
  { img: cyberFigure, alt: '展览中一件银色头饰、发光胸针的人形装置', caption: '展里的"赛博人"' },
  { img: beforeRun, alt: '戴着跑帽和运动眼镜对着镜子自拍', caption: '出发跑山前' },
];
