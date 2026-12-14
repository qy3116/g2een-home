export const CONTACT_EMAIL = 'hi@g2een.dpdns.org'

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
    host: 'drop.g2een.dpdns.org',
    title: '液态玻璃云空投台',
    status: 'live',
    statusLabel: '在线',
    url: 'https://drop.g2een.dpdns.org',
    note: '手机 ↔ 电脑跨端秒传 · R2 + 实时同步',
  },
  {
    host: 'hi@g2een.dpdns.org',
    title: '专属域名邮箱',
    status: 'live',
    statusLabel: '在线',
    note: 'Cloudflare 纯转发 · 点击复制联系我',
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

export const STACK_TAGS = [
  { label: 'React 19', color: '#0ea5e9' },
  { label: 'WebGL2 Glass', color: '#8b5cf6' },
  { label: 'Tailwind v4', color: '#06b6d4' },
  { label: 'Electron', color: '#10b981' },
  { label: 'Cloudflare', color: '#f97316' },
  { label: 'Pixel Art', color: '#ec4899' },
  { label: 'Local-First', color: '#eab308' },
]
