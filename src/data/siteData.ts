export interface BookmarkItem {
  id: string
  name: string
  url: string
  desc: string
  category: 'dev' | 'cloud' | 'daily'
  accent: string
  short: string
}

export interface SubdomainItem {
  host: string
  title: string
  status: 'live' | 'ready' | 'next'
  statusLabel: string
  url?: string
  note: string
}

export const FAVORITE_PET_IDS = [
  'sprout',
  'cat',
  'pikachu',
  'kirby',
  'robot',
  'ghost',
  'coffee',
  'star',
] as const

export const SUBDOMAINS: SubdomainItem[] = [
  {
    host: 'g2een.dpdns.org',
    title: '个人赛博客厅',
    status: 'live',
    statusLabel: '在线',
    url: 'https://g2een.dpdns.org',
    note: '主页 · 液态玻璃导航台',
  },
  {
    host: 'vault.g2een.dpdns.org',
    title: 'PixelVault V3.0 官网',
    status: 'live',
    statusLabel: '在线',
    url: 'https://vault.g2een.dpdns.org',
    note: '软萌像素本地账号手账',
  },
  {
    host: 'hi@g2een.dpdns.org',
    title: '专属域名邮箱',
    status: 'ready',
    statusLabel: '转发中枢',
    note: 'Cloudflare 免费路由转发',
  },
  {
    host: 'news.g2een.dpdns.org',
    title: 'AI 每日热点早报',
    status: 'next',
    statusLabel: '下一站',
    note: 'GitHub Actions + AI 摘要',
  },
  {
    host: 'pc.g2een.dpdns.org',
    title: 'Tunnel 桌面任意门',
    status: 'next',
    statusLabel: '实验位',
    note: '内网穿透 · 本地服务映射',
  },
]

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'github',
    name: 'GitHub',
    url: 'https://github.com/qy3116',
    desc: '代码仓库与开源灵感',
    category: 'dev',
    accent: '#18181b',
    short: 'GH',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    url: 'https://gemini.google.com',
    desc: '多模态 AI 搭档',
    category: 'dev',
    accent: '#2563eb',
    short: 'GM',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com',
    desc: '对话与创意头脑风暴',
    category: 'dev',
    accent: '#059669',
    short: 'AI',
  },
  {
    id: 'liquid-glass',
    name: 'Liquid Glass UI',
    url: 'https://github.com/bilalgursen/liquid-glass',
    desc: 'WebGL2 液态玻璃组件库',
    category: 'dev',
    accent: '#0ea5e9',
    short: 'LG',
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    url: 'https://dash.cloudflare.com',
    desc: 'DNS · Pages · Workers 控制台',
    category: 'cloud',
    accent: '#f97316',
    short: 'CF',
  },
  {
    id: 'digitalplat',
    name: 'DigitalPlat',
    url: 'https://dash.domain.digitalplat.org',
    desc: 'g2een.dpdns.org 域名面板',
    category: 'cloud',
    accent: '#6366f1',
    short: 'DP',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    url: 'https://mail.google.com',
    desc: '邮件与汇总收件箱',
    category: 'cloud',
    accent: '#ef4444',
    short: 'ML',
  },
  {
    id: 'pixelvault',
    name: 'PixelVault',
    url: 'https://vault.g2een.dpdns.org',
    desc: '本地 Google 账号手账官网',
    category: 'cloud',
    accent: '#10b981',
    short: 'PV',
  },
  {
    id: 'bilibili',
    name: 'Bilibili',
    url: 'https://www.bilibili.com',
    desc: '技术教程与放松摸鱼',
    category: 'daily',
    accent: '#ec4899',
    short: 'BL',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    url: 'https://www.youtube.com',
    desc: '全球创作者视频流',
    category: 'daily',
    accent: '#dc2626',
    short: 'YT',
  },
  {
    id: 'sspai',
    name: '少数派',
    url: 'https://sspai.com',
    desc: '数字生活与效率工具',
    category: 'daily',
    accent: '#e11d48',
    short: 'SS',
  },
  {
    id: 'v2ex',
    name: 'V2EX',
    url: 'https://www.v2ex.com',
    desc: '创意工作者社区',
    category: 'daily',
    accent: '#475569',
    short: 'V2',
  },
]

export const STACK_TAGS = [
  { label: 'React 19', color: '#0ea5e9' },
  { label: 'WebGL2 Glass', color: '#8b5cf6' },
  { label: 'Tailwind v4', color: '#06b6d4' },
  { label: 'Electron', color: '#10b981' },
  { label: 'Cloudflare', color: '#f97316' },
  { label: 'Pixel Art', color: '#ec4899' },
  { label: 'Local-First', color: '#eab308' },
]
