import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties } from 'react'
import {
  ArrowUpRight,
  Bookmark,
  Compass,
  FolderGit2,
  Globe,
  Heart,
  Mail,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react'
import {
  GlassActionButton,
  GlassBadge,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassCard,
  GlassCounter,
  GlassTabs,
} from '@/components/liquid-glass'
import { GlassSearch, type GlassSearchLayer } from '@/components/liquid-glass/glass-search'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { PixelPetSprite } from '@/components/PixelPetSprite'
import { getPixelPet } from '@/data/pixelPets'
import {
  DEFAULT_BOOKMARKS,
  FAVORITE_PET_IDS,
  STACK_TAGS,
  SUBDOMAINS,
  type BookmarkItem,
} from '@/data/siteData'

const GRID_COLS = 15
const GRID_ROWS = 7

const gridFade = (col: number, row: number) => {
  const distance = Math.hypot(
    (col - (GRID_COLS - 1) / 2) / (GRID_COLS / 2),
    (row - (GRID_ROWS - 1) / 2) / (GRID_ROWS / 2),
  )
  return Math.min(1, Math.max(0, (1 - distance) / 0.5))
}

const RIBBON_COLORS = ['#0ea5e9', '#10b981', '#a855f7', '#f43f5e', '#f59e0b', '#3b82f6']

function ColorRibbon({ shift, seconds, reverse = false }: { shift: number; seconds: number; reverse?: boolean }) {
  const pills = [...RIBBON_COLORS, ...RIBBON_COLORS].map(
    (_, i) => RIBBON_COLORS[(i + shift) % RIBBON_COLORS.length],
  )
  return (
    <div
      data-glass-marquee
      className="flex w-max"
      style={
        {
          '--glass-marquee-duration': `${seconds}s`,
          animationDirection: reverse ? 'reverse' : undefined,
        } as CSSProperties
      }
    >
      {[0, 1].map((half) => (
        <div key={half} className="flex gap-3 pr-3">
          {pills.map((color, i) => (
            <span
              key={i}
              className="h-11 w-24 shrink-0 rounded-full opacity-80"
              style={{ background: color }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

function getGreeting(hour: number) {
  if (hour < 6) return '夜深了，记得早点休息'
  if (hour < 11) return '早安，开启灵感满满的一天'
  if (hour < 14) return '午安，来杯冰美式歇一会儿'
  if (hour < 18) return '下午好，适合折腾一点新东西'
  return '晚上好，欢迎回到赛博客厅'
}

const CUSTOM_BOOKMARKS_KEY = 'g2een_custom_bookmarks_v1'
const MOBILE_MQ = '(max-width: 639px)'
const subscribeMobile = (cb: () => void) => {
  const m = window.matchMedia(MOBILE_MQ)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}

export default function App() {
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(MOBILE_MQ).matches,
    () => false,
  )
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    const saved = localStorage.getItem('g2een_theme')
    if (saved) return saved === 'dark'
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  const [view, setView] = useState<'all' | 'projects' | 'links'>('all')
  const [bookmarkCat, setBookmarkCat] = useState<'all' | 'dev' | 'cloud' | 'daily'>('all')
  const [now, setNow] = useState(() => new Date())
  const [petIndex, setPetIndex] = useState(0)
  const [petQuoteIndex, setPetQuoteIndex] = useState(0)
  const [petHopping, setPetHopping] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Focus timer (25 min Pomodoro)
  const [timerSeconds, setTimerSeconds] = useState(25 * 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [completedSessions, setCompletedSessions] = useState(2)

  // Custom bookmarks in localStorage
  const [customBookmarks, setCustomBookmarks] = useState<BookmarkItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_BOOKMARKS_KEY)
      return raw ? (JSON.parse(raw) as BookmarkItem[]) : []
    } catch {
      return []
    }
  })
  const [addingBookmark, setAddingBookmark] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newUrl, setNewUrl] = useState('')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('g2een_theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (!timerRunning) return
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false)
          setCompletedSessions((c) => c + 1)
          toast.success('番茄专注完成！', { description: '起来伸个懒腰、喝口水吧 ✨' })
          return 25 * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [timerRunning])

  const allBookmarks = useMemo(
    () => [...DEFAULT_BOOKMARKS, ...customBookmarks],
    [customBookmarks],
  )

  const visibleBookmarks = useMemo(
    () =>
      bookmarkCat === 'all'
        ? allBookmarks
        : allBookmarks.filter((b) => b.category === bookmarkCat),
    [allBookmarks, bookmarkCat],
  )

  const activePet = getPixelPet(FAVORITE_PET_IDS[petIndex])
  const currentQuote = activePet.quotes[petQuoteIndex % activePet.quotes.length]

  const handlePetInteract = () => {
    setPetHopping(true)
    const nextQuoteIdx = (petQuoteIndex + 1) % activePet.quotes.length
    setPetQuoteIndex(nextQuoteIdx)
    toast(`${activePet.label} 蹭了蹭你`, {
      description: activePet.quotes[nextQuoteIdx],
    })
    window.setTimeout(() => setPetHopping(false), 900)
  }

  const handleNextPet = () => {
    const next = (petIndex + 1) % FAVORITE_PET_IDS.length
    setPetIndex(next)
    setPetQuoteIndex(0)
    setPetHopping(true)
    window.setTimeout(() => setPetHopping(false), 700)
  }

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText('hi@g2een.dpdns.org')
      toast.success('已复制专属邮箱', {
        description: 'hi@g2een.dpdns.org · 欢迎随时写信交流 ✉️',
      })
    } catch {
      toast.info('专属邮箱', { description: 'hi@g2een.dpdns.org' })
    }
  }

  const handleSendGreeting = async () => {
    await new Promise((r) => setTimeout(r, 750))
    setPetHopping(true)
    window.setTimeout(() => setPetHopping(false), 950)
    toast.success('向宇宙发射了一颗像素星光 ✦', {
      description: '今天也要开心折腾、灵感不断！',
    })
  }

  const handleAddBookmark = () => {
    const title = newTitle.trim()
    let url = newUrl.trim()
    if (!title || !url) {
      toast.warning('请填好名称和网址', { description: '例如：Notion · https://notion.so' })
      return
    }
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`
    const item: BookmarkItem = {
      id: `custom-${Date.now()}`,
      name: title,
      url,
      desc: '自定义快捷书签',
      category: 'daily',
      accent: '#10b981',
      short: title.slice(0, 2).toUpperCase(),
    }
    const next = [...customBookmarks, item]
    setCustomBookmarks(next)
    localStorage.setItem(CUSTOM_BOOKMARKS_KEY, JSON.stringify(next))
    setNewTitle('')
    setNewUrl('')
    setAddingBookmark(false)
    toast.success(`已收藏「${title}」`, { description: '保存在本机浏览器中，随时直达' })
  }

  const handleRemoveBookmark = (id: string) => {
    const next = customBookmarks.filter((b) => b.id !== id)
    setCustomBookmarks(next)
    localStorage.setItem(CUSTOM_BOOKMARKS_KEY, JSON.stringify(next))
    toast.info('已移除自定义书签')
  }

  const searchLayers: GlassSearchLayer[] = useMemo(
    () => [
      {
        value: 'projects',
        label: '作品',
        icon: <FolderGit2 className="size-4" />,
        items: [
          {
            value: 'https://vault.g2een.dpdns.org',
            label: 'PixelVault V3.0 官网',
            description: '软萌像素液态玻璃本地账号手账',
            keywords: ['pixel', 'vault', 'google', '2fa', '官网'],
          },
          {
            value: 'https://github.com/qy3116/pixel-vault',
            label: 'PixelVault GitHub 源码',
            description: 'github.com/qy3116/pixel-vault',
            keywords: ['github', 'repo', 'code', '开源'],
          },
          {
            value: 'https://github.com/qy3116',
            label: 'g2een GitHub 主页',
            description: '所有开源折腾记录',
            keywords: ['profile', 'git', 'qy3116'],
          },
        ],
      },
      {
        value: 'bookmarks',
        label: '导航',
        icon: <Compass className="size-4" />,
        items: allBookmarks.map((b) => ({
          value: b.url,
          label: b.name,
          description: b.desc,
          keywords: [b.category, b.short, b.url],
        })),
      },
      {
        value: 'domains',
        label: '域名',
        icon: <Globe className="size-4" />,
        items: SUBDOMAINS.map((d) => ({
          value: `domain:${d.host}`,
          label: d.host,
          description: `${d.title} · ${d.statusLabel}`,
          keywords: ['dpdns', 'domain', '域名', d.title, d.note],
        })),
      },
      {
        value: 'actions',
        label: '指令',
        icon: <Zap className="size-4" />,
        items: [
          { value: 'toggle-theme', label: dark ? '切换到浅色晨光模式' : '切换到深色星夜模式', keywords: ['theme', 'dark', 'light', '主题'] },
          { value: 'copy-email', label: '复制 hi@g2een.dpdns.org', keywords: ['mail', 'email', '邮箱'] },
          { value: 'pet-interact', label: `摸一摸 ${activePet.label}`, keywords: ['pet', 'cat', '宠物'] },
          { value: 'start-pomo', label: timerRunning ? '暂停专注番茄钟' : '开启 25 分钟专注番茄钟', keywords: ['timer', 'focus', '番茄'] },
        ],
      },
    ],
    [allBookmarks, dark, activePet.label, timerRunning],
  )

  const handleSearchAction = (item: { value: string; label: string }) => {
    if (item.value.startsWith('domain:')) {
      const host = item.value.slice('domain:'.length)
      const matched = SUBDOMAINS.find((d) => d.host === host)
      if (matched?.url) {
        window.open(matched.url, '_blank', 'noopener,noreferrer')
        toast.success(`正在打开 ${matched.host}`, { description: matched.title })
      } else if (host.includes('@')) {
        void copyEmail()
      } else {
        toast.info(host, { description: `${matched?.title ?? '实验子域名'} · 准备好了咱们随时一起解锁！` })
      }
      return
    }
    if (item.value === 'toggle-theme') {
      setDark((d) => !d)
      return
    }
    if (item.value === 'copy-email') {
      void copyEmail()
      return
    }
    if (item.value === 'pet-interact') {
      handlePetInteract()
      return
    }
    if (item.value === 'start-pomo') {
      setTimerRunning((r) => !r)
      toast.info(timerRunning ? '已暂停番茄钟' : '25 分钟专注开始！')
      return
    }
    if (item.value.startsWith('http')) {
      window.open(item.value, '_blank', 'noopener,noreferrer')
    }
  }

  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const ss = String(now.getSeconds()).padStart(2, '0')
  const dateText = now.toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })

  const pomoMin = String(Math.floor(timerSeconds / 60)).padStart(2, '0')
  const pomoSec = String(timerSeconds % 60).padStart(2, '0')

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#f5f6fa] text-neutral-900 transition-colors duration-300 dark:bg-[#090b12] dark:text-neutral-100">
      {/* Subtle page ambient wallpaper */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div
          className="orb-float absolute -top-28 -left-24 size-[32rem] rounded-full opacity-45 blur-3xl dark:opacity-25"
          style={{ background: 'radial-gradient(circle, #38bdf8 0%, transparent 70%)' }}
        />
        <div
          className="orb-float absolute top-24 right-[-6rem] size-[28rem] rounded-full opacity-40 blur-3xl dark:opacity-22"
          style={{
            background: 'radial-gradient(circle, #c084fc 0%, transparent 70%)',
            animationDelay: '-4s',
          }}
        />
        <div
          className="orb-float absolute bottom-[-8rem] left-1/3 size-[30rem] rounded-full opacity-35 blur-3xl dark:opacity-20"
          style={{
            background: 'radial-gradient(circle, #34d399 0%, transparent 70%)',
            animationDelay: '-7s',
          }}
        />
      </div>

      {/* Top Navigation Bar (strict 40px control row; tabs move below on mobile to prevent crowding) */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/75 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#090b12]/75">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3.5 sm:h-16 sm:gap-3 sm:px-6">
          <a href="#top" className="flex min-w-0 shrink-0 items-center gap-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 ring-1 ring-emerald-500/20 sm:size-9">
              <PixelPetSprite pet={getPixelPet('sprout')} className="size-5 sm:size-6" />
            </span>
            <span className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-sm font-semibold tracking-tight sm:text-base">g2een的小宇宙</span>
              <span className="font-mono-code hidden text-xs text-neutral-500 sm:inline dark:text-neutral-400">
                g2een.dpdns.org
              </span>
            </span>
          </a>

          <div className="hidden md:block">
            <GlassTabs
              aria-label="页面视图切换"
              size="md"
              value={view}
              onValueChange={(v) => setView(v as 'all' | 'projects' | 'links')}
              options={[
                { value: 'all', label: '全景' },
                { value: 'projects', label: '作品' },
                { value: 'links', label: '导航' },
              ]}
            />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <GlassButtonGroup
              aria-label="快捷工具"
              size={isMobile ? 'sm' : 'md'}
              className="bg-white text-neutral-900 dark:bg-neutral-800 dark:text-white"
            >
              <GlassButtonGroupItem
                aria-label={dark ? '切换浅色模式' : '切换深色模式'}
                reveal={isMobile ? undefined : dark ? '浅色' : '深色'}
                onClick={() => setDark((d) => !d)}
              >
                {dark ? <Sun /> : <Moon />}
              </GlassButtonGroupItem>
              <GlassButtonGroupItem aria-label="复制专属邮箱" reveal={isMobile ? undefined : '邮箱'} onClick={copyEmail}>
                <Mail />
              </GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupItem
                aria-label="打开 GitHub"
                reveal={isMobile ? undefined : 'GitHub'}
                onClick={() => window.open('https://github.com/qy3116', '_blank', 'noopener,noreferrer')}
              >
                <FolderGit2 />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-3.5 pt-4 pb-16 sm:gap-6 sm:px-6 sm:pt-6">
        {/* Mobile View Switcher */}
        <div className="flex w-full justify-center md:hidden">
          <GlassTabs
            aria-label="移动端视图切换"
            size="sm"
            value={view}
            onValueChange={(v) => setView(v as 'all' | 'projects' | 'links')}
            options={[
              { value: 'all', label: '全景' },
              { value: 'projects', label: '作品' },
              { value: 'links', label: '导航' },
            ]}
          />
        </div>

        {/* HERO BENTO STAGE — Vivid wallpaper behind real WebGL2 GlassCards & GlassButtons */}
        <section className="relative isolate w-full overflow-hidden rounded-[24px] bg-[#0e1634] p-4 text-white shadow-xl shadow-sky-950/10 sm:rounded-[32px] sm:p-9 dark:ring-1 dark:ring-white/10">
          {/* Crisp flat color discs & gradient wallpaper for WebGL2 clear glass to physically bend */}
          <div aria-hidden className="absolute inset-0 -z-20 overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(135deg, #0b1b47 0%, #172554 32%, #312e81 66%, #0f2e3a 100%)',
              }}
            />
            <span className="absolute -top-24 -left-16 size-80 rounded-full bg-[#38bdf8]" />
            <span className="absolute -top-20 right-[18%] size-72 rounded-full bg-[#a855f7]" />
            <span className="absolute -right-16 -bottom-24 size-96 rounded-full bg-[#ec4899]" />
            <span className="absolute -bottom-32 left-[28%] size-80 rounded-full bg-[#10b981]" />
            <span className="absolute top-[42%] left-[52%] size-44 rounded-full bg-[#facc15]" />
          </div>
          <div aria-hidden className="absolute inset-0 -z-10 bg-[#090d1f]/42" />

          <div className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)]">
            {/* Hero Intro & Tactile Liquid Glass Controls */}
            <div className="flex min-w-0 flex-col items-start">
              <div className="relative flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-white/90">
                  <span className="size-2 rounded-full bg-emerald-400" />
                  g2een.dpdns.org · g2een的小宇宙
                </span>
                <GlassBadge className="bg-emerald-500 text-white" dotColor="#d1fae5">
                  Live
                </GlassBadge>
              </div>

              <h1 className="mt-4 text-[28px] leading-[1.15] font-semibold tracking-tight text-white sm:mt-5 sm:text-5xl">
                Hi，我是 <span className="bg-gradient-to-r from-sky-200 via-white to-emerald-200 bg-clip-text text-transparent">g2een</span>
                <span className="ml-2 inline-block text-emerald-300">✦</span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/82 sm:mt-4 sm:text-base">
                把<strong className="font-semibold text-white">光学液态玻璃</strong>、<strong className="font-semibold text-white">像素萌宠</strong>与<strong className="font-semibold text-white">纯本地小工具</strong>装进自己的小宇宙。按住下方玻璃按钮还能轻轻拖拽感受弹性果冻折射～
              </p>

              {/* CTA Row (md on mobile, lg on desktop; >= 10px spacing) */}
              <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
                <GlassButton
                  asChild
                  size={isMobile ? 'md' : 'lg'}
                  material="tinted"
                  className="bg-emerald-500 text-white"
                  icon={<ArrowUpRight />}
                >
                  <a
                    href="https://vault.g2een.dpdns.org"
                    target="_blank"
                    rel="noreferrer"
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                  >
                    PixelVault 官网
                  </a>
                </GlassButton>

                <GlassButton
                  asChild
                  size={isMobile ? 'md' : 'lg'}
                  tint={0.22}
                  icon={<FolderGit2 />}
                  iconPosition="start"
                >
                  <a
                    href="https://github.com/qy3116"
                    target="_blank"
                    rel="noreferrer"
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                  >
                    GitHub
                  </a>
                </GlassButton>

                <GlassActionButton
                  size={isMobile ? 'md' : 'lg'}
                  tint={0.32}
                  icon={<Sparkles />}
                  pendingLabel="发射星光"
                  successLabel="好运 +1"
                  resetAfter={2600}
                  onAction={handleSendGreeting}
                >
                  打个招呼
                </GlassActionButton>
              </div>
            </div>

            {/* Right Interactive WebGL2 GlassCard Widgets over moving color ribbons */}
            <div className="relative isolate flex min-w-0 flex-col gap-4 py-1 sm:py-2">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 inset-y-2 -z-10 flex flex-col justify-center gap-3 overflow-hidden opacity-65"
              >
                <ColorRibbon shift={0} seconds={38} />
                <ColorRibbon shift={3} seconds={46} reverse />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
                {/* Live Clock GlassCard */}
                <GlassCard live tint={0.55} className="flex min-h-40 min-w-0 flex-col justify-between p-4 sm:min-h-44 sm:p-5">
                  <div className="flex items-center justify-between text-xs font-medium opacity-75">
                    <span>北京时间</span>
                    <span className="font-mono-code">UTC+8</span>
                  </div>
                  <div>
                    <p className="font-mono-code text-4xl leading-none font-semibold tracking-tight tabular-nums">
                      {hh}:{mm}
                      <span className="ml-1 text-lg opacity-65">{ss}</span>
                    </p>
                    <p className="mt-2 text-xs font-medium opacity-80">{dateText}</p>
                    <p className="mt-1 text-[11px] opacity-65">{getGreeting(now.getHours())}</p>
                  </div>
                </GlassCard>

                {/* Interactive Living Pixel Pet GlassCard */}
                <GlassCard live tint={0.55} className="flex min-h-40 min-w-0 flex-col justify-between p-4 sm:min-h-44 sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold opacity-80">守护灵 · {activePet.label}</span>
                    <button
                      type="button"
                      onClick={handleNextPet}
                      className="cursor-pointer rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium transition hover:bg-white/25"
                    >
                      换一只
                    </button>
                  </div>
                  <div className="my-1 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handlePetInteract}
                      title="点击摸摸头"
                      className="flex size-16 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-white/15 transition hover:scale-105 active:scale-95"
                    >
                      <PixelPetSprite pet={activePet} hopping={petHopping} className="size-12" />
                    </button>
                    <p className="line-clamp-3 text-xs leading-relaxed opacity-90">{currentQuote}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePetInteract}
                    className="inline-flex cursor-pointer items-center gap-1 self-start text-[11px] font-medium opacity-75 transition hover:opacity-100"
                  >
                    <Heart className="size-3 fill-current text-pink-400" />
                    摸摸头触发气泡
                  </button>
                </GlassCard>
              </div>
            </div>
          </div>
        </section>

        {/* MULTI-LAYER GLASS SEARCH BAR (decorative grid clipped in its own wrapper so 600px grid never causes mobile overflow!) */}
        <section className="relative z-20 isolate flex flex-col items-center justify-center rounded-[24px] border border-black/[0.06] bg-white/80 px-3.5 py-7 sm:rounded-[28px] sm:px-4 sm:py-9 dark:border-white/[0.08] dark:bg-white/[0.03]">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
            <div className="absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2 grid-cols-[repeat(15,40px)]">
              {Array.from({ length: GRID_COLS * GRID_ROWS }, (_, i) => (
                <span
                  key={i}
                  className="relative size-10"
                  style={{ opacity: gridFade(i % GRID_COLS, Math.floor(i / GRID_COLS)) }}
                >
                  <span className="absolute inset-x-0 top-0 h-px bg-black/10 dark:bg-white/12" />
                  <span className="absolute inset-y-0 left-0 w-px bg-black/10 dark:bg-white/12" />
                </span>
              ))}
            </div>
          </div>

          {searchQuery.trim() && (
            <div className="mb-3 flex flex-wrap items-center justify-center gap-2.5">
              <GlassButton
                size="sm"
                material="tinted"
                className="bg-sky-600 text-white"
                icon={<Search />}
                iconPosition="start"
                onClick={() =>
                  window.open(
                    `https://www.google.com/search?q=${encodeURIComponent(searchQuery.trim())}`,
                    '_blank',
                    'noopener,noreferrer',
                  )
                }
              >
                Google 搜「{searchQuery.trim()}」
              </GlassButton>
              <GlassButton
                size="sm"
                icon={<FolderGit2 />}
                iconPosition="start"
                onClick={() =>
                  window.open(
                    `https://github.com/search?q=${encodeURIComponent(searchQuery.trim())}`,
                    '_blank',
                    'noopener,noreferrer',
                  )
                }
              >
                GitHub 搜仓库
              </GlassButton>
            </div>
          )}

          <GlassSearch
            label="搜索作品、常用导航、域名与快捷指令"
            placeholder="搜项目、书签、域名或指令（如 dpdns / PixelVault / 主题）..."
            layers={searchLayers}
            limit={6}
            tint={0.86}
            blur={10}
            layersAfter={1000}
            className="w-full max-w-xl dark:[--glass-tint:#141826]"
            empty="站内没找到，点上方按钮可直接去 Google 或 GitHub 搜索"
            onQueryChange={setSearchQuery}
            onAction={handleSearchAction}
          />
        </section>

        {/* BENTO GRID — PROJECTS & DOMAIN MATRIX */}
        {(view === 'all' || view === 'projects') && (
          <section className="relative z-0 grid w-full grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Flagship Project: PixelVault V3.0 Showcase */}
            <article className="relative isolate flex min-w-0 flex-col justify-between overflow-hidden rounded-[24px] border border-black/[0.06] bg-white p-5 shadow-sm sm:rounded-[28px] sm:p-7 lg:col-span-7 dark:border-white/[0.08] dark:bg-white/[0.04]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-pixel rounded-lg bg-emerald-500/12 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      FEATURED APP
                    </span>
                    <span className="font-mono-code text-xs text-neutral-500 dark:text-neutral-400">
                      vault.g2een.dpdns.org
                    </span>
                  </div>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight">
                    PixelVault V3.0 · 软萌像素账号手账
                  </h2>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                    纯本地 Google 多账号与离线 2FA 管家。内置 32 只活体像素守护灵、6 套智能昼夜皮肤、双向迁移二维码与 AES-256-GCM 加密，0 上传更安心。
                  </p>
                </div>
              </div>

              {/* Vivid mini preview banner with real WebGL2 GlassCard floating over it */}
              <div
                className="relative isolate mt-5 overflow-hidden rounded-2xl p-5"
                style={{
                  background:
                    'linear-gradient(125deg, #10b981 0%, #38bdf8 48%, #a855f7 100%)',
                }}
              >
                <div aria-hidden className="absolute inset-0 -z-10">
                  <span className="absolute -top-8 right-10 size-32 rounded-full bg-[#fde047]" />
                  <span className="absolute -bottom-10 left-8 size-36 rounded-full bg-[#f472b6]" />
                </div>

                <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <GlassCard tint={0.72} className="flex items-center gap-3.5 p-4">
                    <div className="flex -space-x-2">
                      {(['cat', 'pikachu', 'kirby', 'robot'] as const).map((id) => (
                        <span
                          key={id}
                          className="flex size-10 items-center justify-center rounded-xl bg-white/80 shadow-sm ring-2 ring-white/70 dark:bg-neutral-900/80 dark:ring-white/20"
                        >
                          <PixelPetSprite pet={getPixelPet(id)} className="size-7" />
                        </span>
                      ))}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">32 只像素守护灵已就位</p>
                      <p className="truncate text-xs opacity-70">纯本地 · 离线 TOTP · 一键防窥</p>
                    </div>
                  </GlassCard>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <GlassButton
                      asChild
                      size="md"
                      material="tinted"
                      className="bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                      icon={<ArrowUpRight />}
                    >
                      <a
                        href="https://vault.g2een.dpdns.org"
                        target="_blank"
                        rel="noreferrer"
                        draggable={false}
                        onDragStart={(e) => e.preventDefault()}
                      >
                        访问官网
                      </a>
                    </GlassButton>
                    <GlassButton asChild size="md" tint={0.3}>
                      <a
                        href="https://github.com/qy3116/pixel-vault"
                        target="_blank"
                        rel="noreferrer"
                        draggable={false}
                        onDragStart={(e) => e.preventDefault()}
                      >
                        源码
                      </a>
                    </GlassButton>
                  </div>
                </div>
              </div>
            </article>

            {/* Subdomain Empire Bento Card */}
            <aside className="flex min-w-0 flex-col justify-between overflow-hidden rounded-[24px] border border-black/[0.06] bg-white p-5 shadow-sm sm:rounded-[28px] sm:p-6 lg:col-span-5 dark:border-white/[0.08] dark:bg-white/[0.04]">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="size-4 text-sky-500" />
                    <h2 className="text-base font-semibold tracking-tight">我的域名宇宙</h2>
                  </div>
                  <span className="font-mono-code rounded-full bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-600 dark:text-sky-300">
                    *.g2een.dpdns.org
                  </span>
                </div>

                <ul className="mt-4 flex flex-col gap-2.5">
                  {SUBDOMAINS.map((item) => {
                    const dotColor =
                      item.status === 'live'
                        ? 'bg-emerald-500'
                        : item.status === 'ready'
                          ? 'bg-sky-500'
                          : 'bg-amber-400'
                    const content = (
                      <div className="flex items-center justify-between gap-3 rounded-2xl border border-black/[0.05] bg-neutral-50/80 px-3.5 py-2.5 transition hover:border-sky-500/30 hover:bg-sky-500/[0.05] dark:border-white/[0.06] dark:bg-white/[0.03]">
                        <div className="min-w-0">
                          <p className="font-mono-code truncate text-xs font-semibold">{item.host}</p>
                          <p className="mt-0.5 truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                            {item.title} · {item.note}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/[0.04] px-2.5 py-0.5 text-[11px] font-medium dark:bg-white/[0.07]">
                          <span className={`size-1.5 rounded-full ${dotColor}`} />
                          {item.statusLabel}
                        </span>
                      </div>
                    )
                    return (
                      <li key={item.host}>
                        {item.url ? (
                          <a href={item.url} target="_blank" rel="noreferrer" className="block">
                            {content}
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              item.host.includes('@')
                                ? void copyEmail()
                                : toast.info(`${item.host}`, { description: `${item.title} · 等我们一起解锁！` })
                            }
                            className="block w-full cursor-pointer text-left"
                          >
                            {content}
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            </aside>
          </section>
        )}

        {/* STARTPAGE BOOKMARKS + FOCUS POMODORO BENTO */}
        {(view === 'all' || view === 'links') && (
          <section className="grid w-full grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Curated Startpage Grid */}
            <div className="flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-black/[0.06] bg-white p-5 shadow-sm sm:rounded-[28px] sm:p-6 lg:col-span-8 dark:border-white/[0.08] dark:bg-white/[0.04]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Bookmark className="size-4 text-emerald-500" />
                  <h2 className="text-base font-semibold tracking-tight">快捷导航墙</h2>
                </div>

                <div className="flex max-w-full flex-wrap items-center gap-2">
                  <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
                    <GlassTabs
                      aria-label="书签分类"
                      size="sm"
                      value={bookmarkCat}
                      onValueChange={(v) => setBookmarkCat(v as 'all' | 'dev' | 'cloud' | 'daily')}
                      options={[
                        { value: 'all', label: '全部' },
                        { value: 'dev', label: 'AI·开发' },
                        { value: 'cloud', label: '云端' },
                        { value: 'daily', label: '日常' },
                      ]}
                    />
                  </div>
                  <GlassButton
                    size="sm"
                    icon={<Plus />}
                    iconPosition="start"
                    onClick={() => setAddingBookmark((a) => !a)}
                  >
                    添加
                  </GlassButton>
                </div>
              </div>

              {addingBookmark && (
                <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] p-3">
                  <input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="网站名称（如 Notion）"
                    className="min-w-[140px] flex-1 rounded-xl border border-black/10 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-500 dark:border-white/15 dark:bg-neutral-900"
                  />
                  <input
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="网址（如 notion.so）"
                    className="min-w-[180px] flex-1 rounded-xl border border-black/10 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-500 dark:border-white/15 dark:bg-neutral-900"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddBookmark()}
                  />
                  <GlassButton
                    size="sm"
                    material="tinted"
                    className="bg-emerald-600 text-white"
                    onClick={handleAddBookmark}
                  >
                    保存书签
                  </GlassButton>
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {visibleBookmarks.map((b) => {
                  const isCustom = b.id.startsWith('custom-')
                  return (
                    <div key={b.id} className="group relative">
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-full flex-col justify-between rounded-2xl border border-black/[0.06] bg-neutral-50/75 p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-sky-500/35 hover:bg-white hover:shadow-md dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:bg-white/[0.07]"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="font-mono-code flex size-9 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
                            style={{ background: b.accent }}
                          >
                            {b.short}
                          </span>
                          <ArrowUpRight className="size-3.5 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-500" />
                        </div>
                        <div className="mt-3">
                          <p className="truncate text-sm font-semibold">{b.name}</p>
                          <p className="mt-0.5 truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                            {b.desc}
                          </p>
                        </div>
                      </a>
                      {isCustom && (
                        <button
                          type="button"
                          aria-label={`删除 ${b.name}`}
                          onClick={() => handleRemoveBookmark(b.id)}
                          className="absolute top-2 right-2 hidden size-6 cursor-pointer items-center justify-center rounded-lg bg-rose-500/15 text-rose-500 group-hover:flex hover:bg-rose-500 hover:text-white"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Right Column: Interactive Pomodoro + Tech Stack */}
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-4">
              {/* Focus Pomodoro over colorful wallpaper with real WebGL2 GlassCard */}
              <div
                className="relative isolate overflow-hidden rounded-[28px] p-5"
                style={{
                  background: 'linear-gradient(145deg, #f97316 0%, #ec4899 52%, #6366f1 100%)',
                }}
              >
                <div aria-hidden className="absolute inset-0 -z-10">
                  <span className="absolute -top-10 -right-8 size-36 rounded-full bg-[#fde047]" />
                  <span className="absolute -bottom-10 -left-8 size-36 rounded-full bg-[#38bdf8]" />
                </div>

                <GlassCard tint={0.62} className="flex flex-col gap-4 p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PixelPetSprite pet={getPixelPet('coffee')} className="size-7" />
                      <span className="text-sm font-semibold">专注番茄钟</span>
                    </div>
                    <span className="text-xs font-medium opacity-75">
                      今日 <GlassCounter value={completedSessions} /> 轮
                    </span>
                  </div>

                  <p className="font-mono-code text-center text-4xl font-semibold tracking-tight tabular-nums">
                    {pomoMin}:{pomoSec}
                  </p>

                  <div className="flex items-center justify-center gap-2.5">
                    <GlassButton
                      size="md"
                      material="tinted"
                      className="bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                      icon={timerRunning ? <Pause /> : <Play />}
                      iconPosition="start"
                      onClick={() => setTimerRunning((r) => !r)}
                    >
                      {timerRunning ? '暂停' : '开始'}
                    </GlassButton>
                    <GlassButton
                      size="md"
                      aria-label="重置计时"
                      className="w-10 !px-0"
                      onClick={() => {
                        setTimerRunning(false)
                        setTimerSeconds(25 * 60)
                      }}
                    >
                      <RotateCcw />
                    </GlassButton>
                  </div>
                </GlassCard>
              </div>

              {/* Tech Stack Bento Card */}
              <div className="rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-sm dark:border-white/[0.08] dark:bg-white/[0.04]">
                <div className="flex items-center gap-2">
                  <Terminal className="size-4 text-violet-500" />
                  <h2 className="text-base font-semibold tracking-tight">折腾装备库</h2>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {STACK_TAGS.map((tag) => (
                    <span
                      key={tag.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.06] bg-neutral-50 px-3 py-1 text-xs font-medium dark:border-white/[0.08] dark:bg-white/[0.05]"
                    >
                      <span className="size-2 rounded-full" style={{ background: tag.color }} />
                      {tag.label}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                  界面采用{' '}
                  <a
                    href="https://github.com/bilalgursen/liquid-glass"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-sky-600 underline decoration-sky-500/30 underline-offset-2 hover:text-sky-500 dark:text-sky-400"
                  >
                    bilalgursen/liquid-glass
                  </a>{' '}
                  WebGL2 光学折射组件，托管于 Cloudflare Pages。
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-black/[0.06] py-8 text-center text-xs text-neutral-500 dark:border-white/[0.08] dark:text-neutral-400">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <p>© 2026 g2een.dpdns.org · Built with React 19, WebGL2 Liquid Glass & Pixels</p>
          <div className="flex items-center gap-4">
            <a href="https://vault.g2een.dpdns.org" target="_blank" rel="noreferrer" className="hover:text-emerald-500">
              PixelVault 官网
            </a>
            <a href="https://github.com/qy3116" target="_blank" rel="noreferrer" className="hover:text-sky-500">
              GitHub
            </a>
            <button type="button" onClick={copyEmail} className="cursor-pointer hover:text-violet-500">
              hi@g2een.dpdns.org
            </button>
          </div>
        </div>
      </footer>

      <GlassToaster title="通知中心" labels={{ less: '收起', clear: '清空' }} />
    </div>
  )
}
