import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import {
  ArrowUpRight,
  FolderGit2,
  Globe,
  Heart,
  Mail,
  MapPin,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Terminal,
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
import { DailyRitualCalendar } from '@/components/DailyRitualCalendar'
import { PixelPetSprite } from '@/components/PixelPetSprite'
import { PixelSkyBackdrop } from '@/components/PixelSkyBackdrop'
import { getPixelPet } from '@/data/pixelPets'
import {
  CONTACT_EMAIL,
  FAVORITE_PET_IDS,
  STACK_TAGS,
  SUBDOMAINS,
} from '@/data/siteData'
import { CITY_PRESETS, useLocalWeather } from '@/hooks/useLocalWeather'

const GRID_COLS = 15
const GRID_ROWS = 7

const gridFade = (col: number, row: number) => {
  const distance = Math.hypot(
    (col - (GRID_COLS - 1) / 2) / (GRID_COLS / 2),
    (row - (GRID_ROWS - 1) / 2) / (GRID_ROWS / 2),
  )
  return Math.min(1, Math.max(0, (1 - distance) / 0.5))
}

function getGreeting(hour: number) {
  if (hour < 6) return '夜深了，记得早点休息'
  if (hour < 11) return '早安，开启灵感满满的一天'
  if (hour < 14) return '午安，来杯冰美式歇一会儿'
  if (hour < 18) return '下午好，适合折腾一点新东西'
  return '晚上好，欢迎回到赛博客厅'
}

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
  const [view, setView] = useState<'all' | 'projects' | 'tools'>('all')
  const [now, setNow] = useState(() => new Date())
  const [petIndex, setPetIndex] = useState(0)
  const [petQuoteIndex, setPetQuoteIndex] = useState(0)
  const [petHopping, setPetHopping] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [cityPickerOpen, setCityPickerOpen] = useState(false)
  const [calendarReplaySignal, setCalendarReplaySignal] = useState(0)

  const { city, weather, loading: weatherLoading, selectCity, locateCurrentCity } = useLocalWeather(
    now.getHours(),
  )

  // Focus timer (25 min Pomodoro)
  const [timerSeconds, setTimerSeconds] = useState(25 * 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [completedSessions, setCompletedSessions] = useState(2)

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

  const activePet = getPixelPet(FAVORITE_PET_IDS[petIndex])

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
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      toast.success('已复制联系邮箱', {
        description: `${CONTACT_EMAIL} · 欢迎随时写信交流 ✉️`,
      })
    } catch {
      toast.info('联系邮箱', { description: CONTACT_EMAIL })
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

  const searchLayers: GlassSearchLayer[] = useMemo(
    () => [
      {
        value: 'projects',
        label: '作品',
        icon: <FolderGit2 className="size-4" />,
        items: [
          {
            value: 'https://vault.g2een.dpdns.org',
            label: 'PixelVault 官网',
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
          { value: 'replay-calendar', label: '重温今日手撕日历仪式', keywords: ['calendar', 'tear', '日历', '撕日历', '仪式'] },
          { value: 'copy-email', label: `复制 ${CONTACT_EMAIL}`, keywords: ['mail', 'email', 'hi', '邮箱', '联系'] },
          { value: 'pet-interact', label: `摸一摸 ${activePet.label}`, keywords: ['pet', 'cat', '宠物'] },
          { value: 'start-pomo', label: timerRunning ? '暂停专注番茄钟' : '开启 25 分钟专注番茄钟', keywords: ['timer', 'focus', '番茄'] },
        ],
      },
    ],
    [dark, activePet.label, timerRunning],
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
    if (item.value === 'replay-calendar') {
      setCalendarReplaySignal((n) => n + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      toast.info('已重置到昨日手撕页', { description: '向下拽一拽，重温飞入月历本的仪式感 ✦' })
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
    <div className="relative isolate min-h-dvh overflow-x-clip bg-[#eef7ff] text-neutral-900 transition-colors duration-300 dark:bg-[#0a1022] dark:text-neutral-100">
      {/* Quiet Pixel Sky Backdrop — A + B fusion (calm sister edition of PixelVault rainbow sky) */}
      <PixelSkyBackdrop dark={dark} hour={now.getHours()} weatherKind={weather?.kind} />

      {/* Top Navigation Bar (strict 40px control row; tabs move below on mobile to prevent crowding) */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/55 backdrop-blur-lg backdrop-saturate-150 dark:border-white/[0.08] dark:bg-[#0a1022]/55">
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
              onValueChange={(v) => setView(v as 'all' | 'projects' | 'tools')}
              options={[
                { value: 'all', label: '全景' },
                { value: 'projects', label: '作品' },
                { value: 'tools', label: '工具' },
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
              <GlassButtonGroupItem aria-label="复制联系邮箱" reveal={isMobile ? undefined : '邮箱'} onClick={copyEmail}>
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

      <main id="top" className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-5 px-3.5 pt-4 pb-16 sm:gap-6 sm:px-6 sm:pt-6">
        {/* Mobile View Switcher */}
        <div className="flex w-full justify-center md:hidden">
          <GlassTabs
            aria-label="移动端视图切换"
            size="sm"
            value={view}
            onValueChange={(v) => setView(v as 'all' | 'projects' | 'tools')}
            options={[
              { value: 'all', label: '全景' },
              { value: 'projects', label: '作品' },
              { value: 'tools', label: '工具' },
            ]}
          />
        </div>

        {/* HERO BENTO STAGE — Crystal Translucent Liquid Glass over the quiet Pixel Sky */}
        <section className="relative isolate w-full overflow-hidden rounded-[24px] border border-white/85 bg-white/36 p-5 text-neutral-900 shadow-[0_20px_50px_-20px_rgba(24,24,27,0.15),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-[7px] backdrop-saturate-[165%] sm:rounded-[34px] sm:p-9 dark:border-white/16 dark:bg-[#0b1020]/38 dark:text-white dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.18)]">
          <div className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.9fr)]">
            {/* Hero Intro & Tactile Liquid Glass Controls */}
            <div className="flex min-w-0 flex-col items-start">
              <div className="relative flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/65 px-3 py-1 text-xs font-medium tracking-wide text-neutral-700 shadow-xs backdrop-blur-sm dark:border-white/16 dark:bg-white/10 dark:text-white/90">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  g2een.dpdns.org · g2een的小宇宙
                </span>

                <button
                  type="button"
                  onClick={() => setCityPickerOpen((o) => !o)}
                  title="点击切换城市或定位天气"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/65 px-3 py-1 text-xs font-medium text-neutral-700 shadow-xs backdrop-blur-sm transition hover:bg-white/90 dark:border-white/16 dark:bg-white/10 dark:text-white/90 dark:hover:bg-white/18"
                >
                  <span>{weather ? `${weather.emoji} ${weather.cityName} · ${weather.label} ${weather.temp}°C` : weatherLoading ? '🌤️ 读取天气…' : `🌤️ ${city.name}`}</span>
                </button>

                <GlassBadge className="bg-emerald-500 text-white" dotColor="#d1fae5">
                  Live
                </GlassBadge>
              </div>

              {cityPickerOpen && (
                <div className="mt-2.5 flex max-w-md flex-wrap items-center gap-1.5 rounded-2xl border border-black/[0.08] bg-white/85 p-2.5 text-xs shadow-lg backdrop-blur-md dark:border-white/14 dark:bg-[#10172b]/90">
                  {CITY_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        selectCity(preset)
                        setCityPickerOpen(false)
                        toast.success(`已切换天气城市：${preset.name}`)
                      }}
                      className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition ${
                        city.id === preset.id
                          ? 'bg-emerald-500 text-white'
                          : 'bg-black/[0.05] text-neutral-700 hover:bg-black/[0.1] dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/20'
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setCityPickerOpen(false)
                      void locateCurrentCity()
                        .then(() => toast.success('已按当前位置更新本地天气'))
                        .catch((err: Error) => toast.info('天气定位提示', { description: err.message }))
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-sky-500/14 px-2.5 py-1 font-medium text-sky-700 transition hover:bg-sky-500/22 dark:text-sky-300"
                  >
                    <MapPin className="size-3" />
                    自动定位
                  </button>
                </div>
              )}

              <h1 className="mt-4 text-[28px] leading-[1.15] font-semibold tracking-tight text-neutral-900 sm:mt-5 sm:text-5xl dark:text-white">
                Hi，我是{' '}
                <span className="bg-gradient-to-r from-sky-600 via-emerald-600 to-violet-600 bg-clip-text text-transparent dark:from-sky-200 dark:via-emerald-200 dark:to-pink-200">
                  g2een
                </span>
                <span className="ml-2 inline-block text-emerald-500 dark:text-emerald-300">✦</span>
              </h1>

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
                  tint={0.34}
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
                  tint={0.38}
                  icon={<Sparkles />}
                  pendingLabel="发射星光"
                  successLabel="好运 +1"
                  resetAfter={2600}
                  onAction={handleSendGreeting}
                >
                  打个招呼
                </GlassActionButton>
              </div>

              {/* Compact Live Clock & Guardian Pet Companion Strip */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-baseline gap-2.5 rounded-2xl border border-white/85 bg-white/58 px-3.5 py-2 shadow-xs backdrop-blur-sm dark:border-white/14 dark:bg-white/[0.08]">
                  <span className="font-mono-code text-lg font-bold tracking-tight tabular-nums">
                    {hh}:{mm}
                    <span className="ml-0.5 text-xs opacity-60">{ss}</span>
                  </span>
                  <span className="text-xs opacity-75">
                    {dateText} · {getGreeting(now.getHours())}
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 rounded-2xl border border-white/85 bg-white/58 py-1.5 pr-2.5 pl-2 text-xs shadow-xs backdrop-blur-sm dark:border-white/14 dark:bg-white/[0.08]">
                  <button
                    type="button"
                    onClick={handlePetInteract}
                    title={`摸摸 ${activePet.label}`}
                    className="inline-flex cursor-pointer items-center gap-1.5 font-medium transition hover:opacity-80"
                  >
                    <PixelPetSprite pet={activePet} hopping={petHopping} className="size-6" />
                    <span>{activePet.label}</span>
                    <Heart className="size-3 fill-current text-pink-500 dark:text-pink-400" />
                  </button>
                  <span className="h-3 w-px bg-black/10 dark:bg-white/15" />
                  <button
                    type="button"
                    onClick={handleNextPet}
                    className="cursor-pointer rounded-full bg-black/[0.06] px-2 py-0.5 text-[11px] font-medium transition hover:bg-black/[0.12] dark:bg-white/12 dark:hover:bg-white/22"
                  >
                    换宠
                  </button>
                </div>
              </div>
            </div>

            {/* Right Hero Stage — Pet-Topped Pixel Tear-Off Calendar -> FLIP Flight into Monthly Book */}
            <div className="relative flex min-w-0 items-center justify-center py-1">
              <DailyRitualCalendar
                now={now}
                pet={activePet}
                onPetTap={handlePetInteract}
                onDayOpened={(streak) => {
                  toast.success(`早安 g2een！新的一天已开启 ✨`, {
                    description: `已稳稳落入本月日历本 · 连续开启 ${streak} 天`,
                  })
                }}
                replaySignal={calendarReplaySignal}
              />
            </div>
          </div>
        </section>

        {/* MULTI-LAYER GLASS SEARCH BAR (decorative grid clipped in its own wrapper so 600px grid never causes mobile overflow!) */}
        <section className="relative z-20 isolate flex flex-col items-center justify-center rounded-[24px] border border-white/75 bg-white/58 px-3.5 py-7 shadow-[0_12px_36px_-18px_rgba(24,24,27,0.12)] backdrop-blur-md sm:rounded-[28px] sm:px-4 sm:py-9 dark:border-white/12 dark:bg-[#0d1428]/58">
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
            label="搜索作品、域名与快捷指令"
            placeholder="搜项目、域名或指令（如 dpdns / PixelVault / 邮箱 / 主题）..."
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
            {/* Flagship Project: PixelVault Showcase */}
            <article className="relative isolate flex min-w-0 flex-col justify-between overflow-hidden rounded-[24px] border border-white/80 bg-white/68 p-5 shadow-[0_12px_36px_-18px_rgba(24,24,27,0.12)] backdrop-blur-md sm:rounded-[28px] sm:p-7 lg:col-span-7 dark:border-white/12 dark:bg-[#0d1428]/62">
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
            <aside className="flex min-w-0 flex-col justify-between overflow-hidden rounded-[24px] border border-white/80 bg-white/68 p-5 shadow-[0_12px_36px_-18px_rgba(24,24,27,0.12)] backdrop-blur-md sm:rounded-[28px] sm:p-6 lg:col-span-5 dark:border-white/12 dark:bg-[#0d1428]/62">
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

        {/* FOCUS POMODORO + TECH STACK & CONTACT BENTO */}
        {(view === 'all' || view === 'tools') && (
          <section className="grid w-full grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Focus Pomodoro as crystal translucent GlassCard over the living Pixel Sky */}
            <div className="relative isolate flex min-w-0 flex-col justify-center overflow-hidden rounded-[28px] border border-white/80 bg-white/38 p-4 shadow-[0_16px_40px_-20px_rgba(24,24,27,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-[7px] lg:col-span-5 dark:border-white/14 dark:bg-[#0d1428]/44">
              <GlassCard live tint={0.45} blur={3} className="flex flex-col gap-4 p-5">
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

            {/* Tech Stack & Direct Contact Bento Card */}
            <div className="flex min-w-0 flex-col justify-between gap-5 rounded-[28px] border border-white/80 bg-white/68 p-6 shadow-[0_12px_36px_-18px_rgba(24,24,27,0.12)] backdrop-blur-md lg:col-span-7 dark:border-white/12 dark:bg-[#0d1428]/62">
              <div>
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

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-neutral-50/80 px-4 py-3 dark:border-white/[0.08] dark:bg-white/[0.04]">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-300">
                    <Mail className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">欢迎来信交流</p>
                    <p className="font-mono-code truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {CONTACT_EMAIL}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <GlassButton size="sm" onClick={() => void copyEmail()}>
                    复制邮箱
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    material="tinted"
                    className="bg-sky-600 text-white"
                    onClick={() => {
                      window.location.href = `mailto:${CONTACT_EMAIL}`
                    }}
                  >
                    写邮件
                  </GlassButton>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="relative z-10 border-t border-black/[0.06] bg-white/45 py-8 text-center text-xs text-neutral-600 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0a1022]/45 dark:text-neutral-400">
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
              {CONTACT_EMAIL}
            </button>
          </div>
        </div>
      </footer>

      <GlassToaster gather={false} title="通知中心" labels={{ less: '收起', clear: '清空' }} />
    </div>
  )
}
