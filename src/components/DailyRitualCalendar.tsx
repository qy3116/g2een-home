import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { PixelPetSprite } from '@/components/PixelPetSprite'
import type { PixelPet } from '@/data/pixelPets'
import {
  getDailyYi,
  getLunarText,
  getSolarTermInfo,
  getWeekdayZh,
  toDateKey,
} from '@/utils/chineseCalendar'

const RITUAL_STORAGE_KEY = 'g2een_daily_ritual_v1'

const PIXEL_DIGITS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
}

function buildPixelNumberMarkup(str: string, cell: number, color: string, shadow: string) {
  const cols = str.length * 5 + (str.length - 1)
  const w = cols * cell + 2
  const h = 7 * cell + 2
  let rects = ''
  for (let d = 0; d < str.length; d++) {
    const bm = PIXEL_DIGITS[str[d]] ?? PIXEL_DIGITS['0']
    const ox = d * 6
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (bm[r][c] === '1') {
          rects += `<rect x="${(ox + c) * cell + 2}" y="${r * cell + 2}" width="${cell}" height="${cell}" fill="${shadow}"/>`
          rects += `<rect x="${(ox + c) * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="${color}"/>`
        }
      }
    }
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="image-rendering:pixelated;display:block;">${rects}</svg>`
}

function PixelNumberSvg({
  value,
  cell = 8,
  color,
  shadow,
}: {
  value: string
  cell?: number
  color: string
  shadow: string
}) {
  const cols = value.length * 5 + (value.length - 1)
  const w = cols * cell + 2
  const h = 7 * cell + 2
  const cells: Array<{ x: number; y: number; key: string }> = []
  for (let d = 0; d < value.length; d++) {
    const bm = PIXEL_DIGITS[value[d]] ?? PIXEL_DIGITS['0']
    const ox = d * 6
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (bm[r][c] === '1') {
          cells.push({ x: (ox + c) * cell, y: r * cell, key: `${d}-${r}-${c}` })
        }
      }
    }
  }
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ imageRendering: 'pixelated' }}
      className="block"
      aria-hidden="true"
    >
      {cells.map((pt) => (
        <g key={pt.key}>
          <rect x={pt.x + 2} y={pt.y + 2} width={cell} height={cell} fill={shadow} />
          <rect x={pt.x} y={pt.y} width={cell} height={cell} fill={color} />
        </g>
      ))}
    </svg>
  )
}

interface StoredRitual {
  openedDates: string[]
  lastOpenedDate: string | null
  streak: number
}

function loadRitualState(): StoredRitual {
  if (typeof window === 'undefined') {
    return { openedDates: [], lastOpenedDate: null, streak: 0 }
  }
  try {
    const raw = localStorage.getItem(RITUAL_STORAGE_KEY)
    if (!raw) return { openedDates: [], lastOpenedDate: null, streak: 0 }
    const parsed = JSON.parse(raw) as Partial<StoredRitual>
    return {
      openedDates: Array.isArray(parsed.openedDates) ? parsed.openedDates : [],
      lastOpenedDate: typeof parsed.lastOpenedDate === 'string' ? parsed.lastOpenedDate : null,
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? parsed.streak : 0,
    }
  } catch {
    return { openedDates: [], lastOpenedDate: null, streak: 0 }
  }
}

function saveRitualState(state: StoredRitual) {
  try {
    localStorage.setItem(RITUAL_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore storage quota errors
  }
}

function playSynthSound(kind: 'tear' | 'land', audioRef: { current: AudioContext | null }) {
  try {
    const AudioCtx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    if (!audioRef.current) audioRef.current = new AudioCtx()
    const ctx = audioRef.current
    if (ctx.state === 'suspended') void ctx.resume()
    const now = ctx.currentTime

    if (kind === 'tear') {
      const len = Math.floor(ctx.sampleRate * 0.2)
      const buf = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < len; i++) {
        const p = i / len
        data[i] = (Math.random() * 2 - 1) * Math.sin(p * Math.PI) * 0.17
      }
      const src = ctx.createBufferSource()
      src.buffer = buf
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(1700, now)
      filter.frequency.exponentialRampToValueAtTime(3400, now + 0.2)
      src.connect(filter)
      filter.connect(ctx.destination)
      src.start()
    } else {
      ;[659.25, 880, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + i * 0.055)
        gain.gain.setValueAtTime(0.001, now + i * 0.055)
        gain.gain.linearRampToValueAtTime(0.05, now + i * 0.055 + 0.015)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.22)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + i * 0.055)
        osc.stop(now + i * 0.055 + 0.24)
      })
    }
  } catch {
    // audio optional
  }
}

function spawnPixelConfetti(clientX: number, clientY: number, count = 15) {
  if (typeof document === 'undefined') return
  const colors = ['#10b981', '#38bdf8', '#facc15', '#fb7185', '#c084fc']
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:70;overflow:hidden;'
  document.body.appendChild(host)

  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span')
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4
    const dist = 28 + Math.random() * 54
    const dx = Math.cos(angle) * dist
    const dy = Math.sin(angle) * dist - 16
    dot.style.cssText =
      `position:fixed;left:${clientX}px;top:${clientY}px;width:6px;height:6px;` +
      `background:${colors[i % colors.length]};image-rendering:pixelated;`
    dot.animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(0.35)`, opacity: 0 },
      ],
      { duration: 760, easing: 'cubic-bezier(0.16,0.84,0.44,1)', fill: 'forwards' },
    )
    host.appendChild(dot)
  }

  window.setTimeout(() => host.remove(), 820)
}

interface DailyRitualCalendarProps {
  now: Date
  pet: PixelPet
  onPetTap?: () => void
  onDayOpened?: (streak: number) => void
  replaySignal?: number
}

export function DailyRitualCalendar({
  now,
  pet,
  onPetTap,
  onDayOpened,
  replaySignal = 0,
}: DailyRitualCalendarProps) {
  const todayYear = now.getFullYear()
  const todayMonth = now.getMonth() // 0-based
  const todayDay = now.getDate()
  const todayDate = useMemo(() => new Date(todayYear, todayMonth, todayDay), [todayYear, todayMonth, todayDay])
  const yesterdayDate = useMemo(() => new Date(todayYear, todayMonth, todayDay - 1), [todayYear, todayMonth, todayDay])
  const todayKey = useMemo(() => toDateKey(todayDate), [todayDate])
  const yesterdayKey = useMemo(() => toDateKey(yesterdayDate), [yesterdayDate])

  const [ritual, setRitual] = useState<StoredRitual>(() => loadRitualState())
  const [phase, setPhase] = useState<'tear' | 'shining' | 'flying' | 'book'>(() =>
    loadRitualState().lastOpenedDate === todayKey ? 'book' : 'tear',
  )
  const [justLanded, setJustLanded] = useState(false)
  const [petHappy, setPetHappy] = useState(false)
  const [selectedDay, setSelectedDay] = useState<number>(todayDay)
  const [dragState, setDragState] = useState<{
    active: boolean
    dx: number
    dy: number
    progress: number
    springBack: boolean
    tornDir: number | null
  }>({ active: false, dx: 0, dy: 0, progress: 0, springBack: false, tornDir: null })

  const dragMetaRef = useRef<{ id: number; x0: number; y0: number; dx: number; dy: number; moved: number } | null>(null)
  const underSheetRef = useRef<HTMLDivElement | null>(null)
  const todayCellRef = useRef<HTMLButtonElement | null>(null)
  const audioRef = useRef<AudioContext | null>(null)
  const timersRef = useRef<number[]>([])
  const activeFlyerRef = useRef<HTMLDivElement | null>(null)

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
    if (activeFlyerRef.current) {
      activeFlyerRef.current.remove()
      activeFlyerRef.current = null
    }
  }, [])

  useEffect(() => () => clearScheduled(), [clearScheduled])

  // If the real clock crosses midnight while the page stays open, gracefully switch back to tear ritual!
  useEffect(() => {
    setSelectedDay(todayDay)
    if (ritual.lastOpenedDate !== todayKey && phase === 'book') {
      clearScheduled()
      setPhase('tear')
      setDragState({ active: false, dx: 0, dy: 0, progress: 0, springBack: false, tornDir: null })
    }
  }, [todayKey, todayDay, ritual.lastOpenedDate, phase, clearScheduled])

  const triggerReplay = useCallback(() => {
    clearScheduled()
    setJustLanded(false)
    setPetHappy(false)
    setDragState({ active: false, dx: 0, dy: 0, progress: 0, springBack: false, tornDir: null })
    setPhase('tear')
  }, [clearScheduled])

  const lastReplayRef = useRef(replaySignal)
  useEffect(() => {
    if (replaySignal !== lastReplayRef.current) {
      lastReplayRef.current = replaySignal
      triggerReplay()
    }
  }, [replaySignal, triggerReplay])

  const recordTodayOpened = useCallback(() => {
    let nextStreak = ritual.streak
    setRitual((prev) => {
      if (prev.lastOpenedDate === todayKey) {
        nextStreak = Math.max(1, prev.streak)
        return prev
      }
      const isConsecutive = prev.lastOpenedDate === yesterdayKey
      const streak = isConsecutive ? prev.streak + 1 : 1
      nextStreak = streak
      const openedSet = new Set(prev.openedDates)
      openedSet.add(todayKey)
      const next: StoredRitual = {
        openedDates: Array.from(openedSet).slice(-400),
        lastOpenedDate: todayKey,
        streak,
      }
      saveRitualState(next)
      return next
    })
    return nextStreak
  }, [ritual.streak, todayKey, yesterdayKey])

  const runTearAndFlight = useCallback(
    (pullDx = 24) => {
      if (phase !== 'tear') return
      clearScheduled()

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches

      const dir = pullDx >= 0 ? 1 : -1
      setPhase('shining')
      setPetHappy(true)
      setDragState({ active: false, dx: 0, dy: 0, progress: 1, springBack: false, tornDir: dir })
      playSynthSound('tear', audioRef)

      const ur = underSheetRef.current?.getBoundingClientRect()
      if (ur && !reduced) {
        spawnPixelConfetti(ur.left + ur.width * 0.5, ur.top + ur.height * 0.28, 12)
      }

      const nextStreak = recordTodayOpened()

      if (reduced) {
        setPhase('book')
        setSelectedDay(todayDay)
        setJustLanded(false)
        onDayOpened?.(nextStreak)
        return
      }

      // Pause briefly (~760ms) so the user savors the newly unveiled today sheet, then launch FLIP flight!
      const t1 = window.setTimeout(() => {
        const fromRect = underSheetRef.current?.getBoundingClientRect()
        if (!fromRect) {
          setPhase('book')
          onDayOpened?.(nextStreak)
          return
        }

        const flyer = document.createElement('div')
        flyer.style.cssText =
          `position:fixed;left:${fromRect.left}px;top:${fromRect.top}px;` +
          `width:${fromRect.width}px;height:${fromRect.height}px;z-index:65;pointer-events:none;` +
          `border-radius:18px;background:linear-gradient(180deg,#fffefb 0%,#ecfdf5 100%);` +
          `border:2px solid #ffffff;box-shadow:0 22px 38px -12px rgba(16,185,129,0.48);` +
          `display:flex;flex-direction:column;align-items:center;justify-content:center;color:#065f46;overflow:hidden;`
        flyer.innerHTML =
          `<div style="font-size:10px;font-weight:700;color:#059669;margin-bottom:4px;">${todayMonth + 1}月</div>` +
          buildPixelNumberMarkup(String(todayDay).padStart(2, '0'), 7, '#065f46', 'rgba(16,185,129,0.22)')
        document.body.appendChild(flyer)
        activeFlyerRef.current = flyer

        // Switch view to Monthly Calendar Book with today's cell in waiting dashed state
        setPhase('flying')
        setSelectedDay(todayDay)

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const cell = todayCellRef.current
            if (!cell || !activeFlyerRef.current) {
              activeFlyerRef.current?.remove()
              activeFlyerRef.current = null
              setPhase('book')
              onDayOpened?.(nextStreak)
              return
            }

            const toRect = cell.getBoundingClientRect()
            const tx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2)
            const ty = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2)
            const sx = Math.max(0.16, toRect.width / fromRect.width)
            const sy = Math.max(0.14, toRect.height / fromRect.height)

            const anim = flyer.animate(
              [
                {
                  transform: 'translate3d(0px,0px,0) scale(1,1) rotate(0deg)',
                  borderRadius: '18px',
                  opacity: 1,
                  offset: 0,
                },
                {
                  transform: `translate3d(${(tx * 0.42).toFixed(1)}px,${(ty * 0.35 - 38).toFixed(1)}px,0) scale(0.68,0.68) rotate(-8deg)`,
                  borderRadius: '18px',
                  background: 'linear-gradient(135deg,#d1fae5,#6ee7b7)',
                  opacity: 0.98,
                  offset: 0.46,
                },
                {
                  transform: `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${sx.toFixed(3)},${sy.toFixed(3)}) rotate(0deg)`,
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg,#10b981,#059669)',
                  opacity: 0.92,
                  offset: 1,
                },
              ],
              {
                duration: 640,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'forwards',
              },
            )

            anim.onfinish = () => {
              flyer.remove()
              if (activeFlyerRef.current === flyer) activeFlyerRef.current = null
              setPhase('book')
              setJustLanded(true)
              setPetHappy(true)
              playSynthSound('land', audioRef)

              const finalCellRect = todayCellRef.current?.getBoundingClientRect()
              if (finalCellRect) {
                spawnPixelConfetti(
                  finalCellRect.left + finalCellRect.width / 2,
                  finalCellRect.top + finalCellRect.height / 2,
                  16,
                )
              }
              onDayOpened?.(nextStreak)

              const t2 = window.setTimeout(() => {
                setJustLanded(false)
                setPetHappy(false)
              }, 950)
              timersRef.current.push(t2)
            }
          })
        })
      }, 760)

      timersRef.current.push(t1)
    },
    [phase, clearScheduled, recordTodayOpened, todayDay, todayMonth, onDayOpened],
  )

  // Drag-to-tear pointer handlers
  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== 'tear' || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragMetaRef.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, moved: 0 }
    setDragState({ active: true, dx: 0, dy: 0, progress: 0, springBack: false, tornDir: null })
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const meta = dragMetaRef.current
    if (!meta || meta.id !== e.pointerId) return
    const dx = e.clientX - meta.x0
    const dy = Math.max(-10, e.clientY - meta.y0)
    meta.dx = dx
    meta.dy = dy
    meta.moved = Math.max(meta.moved, Math.hypot(dx, dy))
    const progress = Math.max(0, Math.min(1, dy / 92))
    setDragState({ active: true, dx, dy, progress, springBack: false, tornDir: null })
  }

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const meta = dragMetaRef.current
    if (!meta || meta.id !== e.pointerId) return
    dragMetaRef.current = null
    if (meta.dy / 92 >= 0.44 || meta.moved < 5) {
      runTearAndFlight(meta.dx || 24)
    } else {
      setDragState({ active: false, dx: 0, dy: 0, progress: 0, springBack: true, tornDir: null })
    }
  }

  // Monthly Calendar Geometry
  const monthDays = useMemo(() => {
    const firstDow = new Date(todayYear, todayMonth, 1).getDay()
    const totalDays = new Date(todayYear, todayMonth + 1, 0).getDate()
    return { firstDow, totalDays }
  }, [todayYear, todayMonth])

  const openedSet = useMemo(() => new Set(ritual.openedDates), [ritual.openedDates])

  const selectedInfo = useMemo(() => {
    const d = new Date(todayYear, todayMonth, selectedDay)
    const key = toDateKey(d)
    const wk = getWeekdayZh(d)
    const lunar = getLunarText(d)
    const term = getSolarTermInfo(d)
    const termSuffix = term.todayTerm ? ` · ${term.todayTerm}` : ''
    if (selectedDay === todayDay) {
      return `✦ ${todayMonth + 1}月${selectedDay}日已归位 · ${wk} · ${lunar}${termSuffix}`
    }
    const status =
      selectedDay < todayDay
        ? openedSet.has(key)
          ? '已打卡 ✓'
          : '已走过'
        : '未到来'
    return `${todayMonth + 1}月${selectedDay}日 ${wk} · ${lunar}${termSuffix}（${status}）`
  }, [todayYear, todayMonth, selectedDay, todayDay, openedSet])

  const yestLunar = useMemo(() => getLunarText(yesterdayDate), [yesterdayDate])
  const todayLunar = useMemo(() => getLunarText(todayDate), [todayDate])
  const todaySolar = useMemo(() => getSolarTermInfo(todayDate), [todayDate])
  const yestYi = useMemo(() => getDailyYi(yesterdayDate), [yesterdayDate])
  const todayYi = useMemo(() => getDailyYi(todayDate), [todayDate])

  const topSheetTransform = dragState.tornDir
    ? `translate3d(${dragState.tornDir * 66}px, 196px, 0) rotateZ(${dragState.tornDir * 19}deg) rotateX(-22deg)`
    : dragState.active
      ? `translate3d(${(dragState.dx * 0.36).toFixed(1)}px, ${(dragState.dy * 0.85).toFixed(1)}px, 0) rotateZ(${(dragState.dx * 0.08 + dragState.progress * 5).toFixed(1)}deg) rotateX(${(-dragState.progress * 16).toFixed(1)}deg)`
      : undefined

  const showTearPad = phase === 'tear' || phase === 'shining'
  const showMonthBook = phase === 'flying' || phase === 'book'

  return (
    <div className="relative flex min-h-[278px] w-full items-center justify-center">
      {/* PHASE A: Pet-Topped Mini Pixel Tear-Off Pad */}
      {showTearPad && (
        <div
          className={`relative w-[228px] pt-7 select-none touch-none transition-all duration-300 ${
            phase === 'shining' ? 'scale-[1.01]' : ''
          }`}
        >
          {/* Perched Living Pixel Pet */}
          <button
            type="button"
            onClick={onPetTap}
            title={`点击摸摸 ${pet.label}`}
            className="absolute -top-1 left-1/2 z-10 flex -translate-x-1/2 cursor-pointer flex-col items-center"
          >
            <span
              className={`-mb-0.5 text-xs leading-none text-rose-400 transition-all duration-200 ${
                petHappy ? 'translate-y-[-4px] opacity-100' : 'translate-y-1 opacity-0'
              }`}
            >
              ♥
            </span>
            <PixelPetSprite
              pet={pet}
              hopping={petHappy}
              className="size-10 drop-shadow-[0_3px_3px_rgba(15,23,42,0.16)]"
            />
          </button>

          {/* Pastel Mint Spiral Cap */}
          <div className="relative z-[6] flex h-[26px] items-center justify-between rounded-t-[14px] rounded-b-[3px] border-2 border-b-0 border-white bg-gradient-to-b from-emerald-200 to-emerald-300 px-3.5 shadow-[0_6px_14px_-8px_rgba(16,185,129,0.5)]">
            <span className="-mt-2 h-3 w-2 rounded-[4px] border-[1.5px] border-emerald-400 bg-white" />
            <span className="font-mono-code text-[9.5px] font-bold tracking-[0.08em] text-emerald-900">
              PIXEL DAY
            </span>
            <span className="-mt-2 h-3 w-2 rounded-[4px] border-[1.5px] border-emerald-400 bg-white" />
          </div>

          {/* Perforated Dotted Tear Strip */}
          <div className="relative z-[5] flex h-2.5 items-center border-x-2 border-white/95 bg-[#fffdf8]">
            <div
              className="h-1 w-full"
              style={{
                backgroundImage:
                  'radial-gradient(circle, rgba(16,185,129,0.45) 1.5px, transparent 1.7px)',
                backgroundSize: '8px 4px',
                backgroundPosition: '2px center',
                backgroundRepeat: 'repeat-x',
              }}
            />
            <div
              className="absolute bottom-0 left-0 h-[3px] bg-gradient-to-r from-emerald-500 via-sky-400 to-pink-400 transition-[width] duration-75"
              style={{ width: `${Math.min(100, Math.round(dragState.progress * 115))}%` }}
            />
          </div>

          {/* Stacked Paper Deck */}
          <div className="relative h-[206px]" style={{ perspective: '820px' }}>
            <div className="absolute right-[5px] -bottom-1.5 left-[5px] h-3.5 rounded-b-2xl border border-black/[0.08] bg-[#eef4f1] shadow-[0_12px_24px_-12px_rgba(15,23,42,0.22)]" />

            {/* Underneath: Brand-New Today Sheet */}
            <div
              ref={underSheetRef}
              className={`absolute inset-0 z-[1] flex flex-col justify-between rounded-b-[18px] border-2 border-t-0 border-white/95 bg-gradient-to-b from-[#fffefb] to-[#faf9f4] px-3.5 pt-2.5 pb-3 text-neutral-900 shadow-[0_12px_26px_-14px_rgba(15,23,42,0.2)] ${
                phase === 'shining' ? 'cal-reveal-glow' : ''
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-neutral-900">
                  {todayYear}·{todayMonth + 1}月
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                  崭新今日 ✦
                </span>
              </div>
              <div className="flex items-center justify-center py-0.5">
                <PixelNumberSvg
                  value={String(todayDay).padStart(2, '0')}
                  cell={8}
                  color="#0f172a"
                  shadow="rgba(16,185,129,0.22)"
                />
              </div>
              <div>
                <p className="text-center text-[11.5px] font-semibold text-slate-600">
                  {getWeekdayZh(todayDate)} · {todayLunar}
                  {todaySolar.todayTerm ? ` · ${todaySolar.todayTerm}` : todaySolar.upcomingHint ? ` · ${todaySolar.upcomingHint}` : ''}
                </p>
                <p className="mt-0.5 text-center text-[10.5px] text-slate-500">宜：{todayYi}</p>
                <div className="mt-1.5 rounded-full bg-emerald-500/14 px-2 py-1 text-center text-[10.5px] font-semibold text-emerald-700">
                  ✦ 即将落回本月日历本…
                </div>
              </div>
            </div>

            {/* Top Sheet: Yesterday (Drag Down or Tap to Tear) */}
            <div
              role="button"
              tabIndex={0}
              aria-label="按住向下撕开昨天，开启今天"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  runTearAndFlight(24)
                }
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              style={{
                transformOrigin: 'top center',
                transform: topSheetTransform,
                opacity: dragState.tornDir ? 0 : 1,
              }}
              className={`absolute inset-0 z-[3] flex cursor-grab flex-col justify-between rounded-b-[18px] border-2 border-t-0 border-white/95 bg-gradient-to-b from-[#fffefb] to-[#faf9f4] px-3.5 pt-2.5 pb-3 text-neutral-900 shadow-[0_12px_26px_-14px_rgba(15,23,42,0.2)] active:cursor-grabbing ${
                dragState.tornDir
                  ? 'pointer-events-none transition-[transform,opacity] duration-[560ms] ease-in'
                  : dragState.springBack
                    ? 'transition-transform duration-[360ms] ease-[cubic-bezier(.22,1.3,.36,1)]'
                    : ''
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-neutral-900">
                  {yesterdayDate.getFullYear()}·{yesterdayDate.getMonth() + 1}月
                </span>
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-bold text-neutral-500">
                  昨日未撕
                </span>
              </div>
              <div className="flex items-center justify-center py-0.5">
                <PixelNumberSvg
                  value={String(yesterdayDate.getDate()).padStart(2, '0')}
                  cell={8}
                  color="#71717a"
                  shadow="rgba(15,23,42,0.08)"
                />
              </div>
              <div>
                <p className="text-center text-[11.5px] font-semibold text-slate-600">
                  {getWeekdayZh(yesterdayDate)} · {yestLunar}
                </p>
                <p className="mt-0.5 text-center text-[10.5px] text-slate-500">宜：{yestYi}</p>
                <div
                  className={`mt-1.5 rounded-full px-2 py-1 text-center text-[10.5px] font-semibold transition-colors ${
                    dragState.progress >= 0.44
                      ? 'bg-emerald-500/16 text-emerald-700'
                      : 'bg-sky-500/10 text-sky-600'
                  }`}
                >
                  {dragState.progress >= 0.44
                    ? '✨ 松手撕下，飞入本月日历！'
                    : dragState.progress > 0.08
                      ? `撕开中 ${Math.round((dragState.progress / 0.44) * 100)}%`
                      : '↓ 按住向下撕开昨天'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PHASE B: Current Month Pixel Calendar Book */}
      {showMonthBook && (
        <div className="relative w-full max-w-[320px] pt-4 transition-all duration-300">
          {/* Perched Living Pixel Pet on Top-Right of Monthly Book */}
          <button
            type="button"
            onClick={onPetTap}
            title={`点击摸摸 ${pet.label}`}
            className="absolute -top-2.5 right-5 z-10 flex cursor-pointer flex-col items-center"
          >
            <span
              className={`-mb-0.5 text-xs leading-none text-rose-400 transition-all duration-200 ${
                petHappy ? 'translate-y-[-4px] opacity-100' : 'translate-y-1 opacity-0'
              }`}
            >
              ♥
            </span>
            <PixelPetSprite
              pet={pet}
              hopping={petHappy}
              className="size-9 drop-shadow-[0_3px_3px_rgba(15,23,42,0.16)]"
            />
          </button>

          <div className="overflow-hidden rounded-[20px] border-2 border-white/95 bg-[#fffefb]/88 text-neutral-900 shadow-[0_16px_34px_-18px_rgba(15,23,42,0.22)] backdrop-blur-md dark:border-white/18 dark:bg-[#10182e]/84 dark:text-slate-100">
            {/* Mint Binder Spine */}
            <div className="flex h-[30px] items-center justify-between bg-gradient-to-r from-emerald-200 via-emerald-300 to-teal-200 px-3 text-emerald-950 dark:from-emerald-900 dark:via-emerald-800 dark:to-teal-900 dark:text-emerald-100">
              <span className="font-mono-code text-[11px] font-bold tracking-[0.04em]">
                {todayYear} · {todayMonth + 1}月
              </span>
              <button
                type="button"
                onClick={triggerReplay}
                title="重温今日撕页归位动画"
                className="mr-10 cursor-pointer rounded-full bg-white/75 px-2 py-0.5 text-[10px] font-bold text-emerald-900 transition hover:scale-105 hover:bg-white dark:bg-white/15 dark:text-emerald-100 dark:hover:bg-white/25"
              >
                ↺ 重温撕页
              </button>
            </div>

            <div className="px-3 pt-2.5 pb-3">
              {/* Weekday Headers */}
              <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold opacity-50">
                {['日', '一', '二', '三', '四', '五', '六'].map((w) => (
                  <span key={w}>{w}</span>
                ))}
              </div>

              {/* Calendar Day Grid */}
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: monthDays.firstDow }, (_, i) => (
                  <span key={`empty-${i}`} className="h-[29px]" />
                ))}
                {Array.from({ length: monthDays.totalDays }, (_, i) => {
                  const d = i + 1
                  const key = toDateKey(new Date(todayYear, todayMonth, d))
                  const isToday = d === todayDay
                  const isPast = d < todayDay
                  const isWaiting = isToday && phase === 'flying'
                  const wasOpened = openedSet.has(key)
                  const isSelected = d === selectedDay

                  return (
                    <button
                      key={d}
                      ref={isToday ? todayCellRef : undefined}
                      type="button"
                      onClick={() => setSelectedDay(d)}
                      className={`font-mono-code relative flex h-[29px] cursor-pointer items-center justify-center rounded-[9px] text-[11.5px] font-semibold transition ${
                        isWaiting
                          ? 'cal-wait-pulse border-[1.5px] border-dashed border-emerald-500 bg-emerald-500/10 text-transparent'
                          : isToday
                            ? `bg-gradient-to-br from-emerald-500 to-emerald-600 font-extrabold text-white shadow-[0_6px_14px_-5px_rgba(16,185,129,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] ${
                                justLanded ? 'cal-land-bounce' : ''
                              }`
                            : isPast
                              ? 'bg-emerald-500/[0.08] text-emerald-800 hover:bg-sky-500/14 dark:bg-emerald-400/12 dark:text-emerald-200'
                              : 'opacity-45 hover:bg-sky-500/14 hover:opacity-100'
                      } ${isSelected && !isToday ? 'ring-2 ring-sky-400/80' : ''}`}
                    >
                      {d}
                      {isToday && !isWaiting && (
                        <span className="pointer-events-none absolute -top-0.5 right-0 text-[8px] leading-none text-yellow-300 drop-shadow-xs">
                          ✦
                        </span>
                      )}
                      {isPast && wasOpened && (
                        <span className="pointer-events-none absolute bottom-[3px] size-1 rounded-[1px] bg-emerald-500/75" />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Footer Info Strip */}
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-dashed border-black/10 pt-2 text-[11px] dark:border-white/12">
                <span className="truncate font-semibold">{selectedInfo}</span>
                <span className="shrink-0 font-bold text-emerald-600 dark:text-emerald-400">
                  🔥 {Math.max(1, ritual.streak)}天
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
