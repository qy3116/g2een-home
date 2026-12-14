import { useEffect, useRef } from 'react'
import type { WeatherKind } from '@/hooks/useLocalWeather'

interface PixelSkyBackdropProps {
  dark: boolean
  hour: number
  weatherKind?: WeatherKind
}

interface SkyPalette {
  top: string
  mid: string
  bot: string
  cloudMain: string
  cloudShade: string
  cloudRim: string
  celestial: string
  celestialHalo: string
  isMoon: boolean
  starCount: number
  sunX: number
  sunY: number
  birdColor: string
  rainbowAlpha: number
}

const PASTEL_RAINBOW = ['#ff8fab', '#ffb36b', '#ffe066', '#63e6be', '#74c0fc', '#c5a3ff']

function getSkyPalette(hour: number, dark: boolean): SkyPalette {
  if (dark) {
    return {
      top: '#0a1022',
      mid: '#121c38',
      bot: '#1a2748',
      cloudMain: '#2d3f69',
      cloudShade: '#1f2d4f',
      cloudRim: '#4a6298',
      celestial: '#fef3c7',
      celestialHalo: 'rgba(254, 243, 199, 0.16)',
      isMoon: true,
      starCount: 44,
      sunX: 0.82,
      sunY: 0.16,
      birdColor: 'rgba(186, 230, 253, 0.35)',
      rainbowAlpha: 0.11,
    }
  }
  // Dawn (06:00 - 07:59)
  if (hour >= 6 && hour < 8) {
    return {
      top: '#f8d5cc',
      mid: '#fdeae5',
      bot: '#fff8f1',
      cloudMain: '#fffcfa',
      cloudShade: '#f2cfc6',
      cloudRim: '#ffffff',
      celestial: '#fb923c',
      celestialHalo: 'rgba(251, 146, 60, 0.24)',
      isMoon: false,
      starCount: 6,
      sunX: 0.92,
      sunY: 0.22,
      birdColor: 'rgba(120, 74, 82, 0.36)',
      rainbowAlpha: 0.13,
    }
  }
  // Morning (08:00 - 11:59)
  if (hour >= 8 && hour < 12) {
    return {
      top: '#c7ecff',
      mid: '#e7f6ff',
      bot: '#f6fcf9',
      cloudMain: '#ffffff',
      cloudShade: '#d8eef9',
      cloudRim: '#ffffff',
      celestial: '#facc15',
      celestialHalo: 'rgba(250, 204, 21, 0.24)',
      isMoon: false,
      starCount: 0,
      sunX: 0.92,
      sunY: 0.14,
      birdColor: 'rgba(51, 65, 85, 0.34)',
      rainbowAlpha: 0.14,
    }
  }
  // Afternoon (12:00 - 16:59)
  if (hour >= 12 && hour < 17) {
    return {
      top: '#d4ecff',
      mid: '#eff7ff',
      bot: '#fdfaf1',
      cloudMain: '#fffefb',
      cloudShade: '#e3e8f0',
      cloudRim: '#ffffff',
      celestial: '#fbbf24',
      celestialHalo: 'rgba(251, 191, 36, 0.24)',
      isMoon: false,
      starCount: 0,
      sunX: 0.92,
      sunY: 0.16,
      birdColor: 'rgba(51, 65, 85, 0.32)',
      rainbowAlpha: 0.13,
    }
  }
  // Sunset (17:00 - 18:59)
  if (hour >= 17 && hour < 19) {
    return {
      top: '#b5a8dc',
      mid: '#f0bfd0',
      bot: '#ffebd6',
      cloudMain: '#fff4ef',
      cloudShade: '#dfb0be',
      cloudRim: '#fffaf7',
      celestial: '#fb7185',
      celestialHalo: 'rgba(251, 113, 133, 0.25)',
      isMoon: false,
      starCount: 12,
      sunX: 0.92,
      sunY: 0.24,
      birdColor: 'rgba(91, 62, 92, 0.38)',
      rainbowAlpha: 0.13,
    }
  }
  // Evening / Night (19:00 - 05:59) — auto switches to Crescent Moon + Stars even in light mode
  return {
    top: '#cfdcf6',
    mid: '#e6ecfa',
    bot: '#f4f6fc',
    cloudMain: '#fafcff',
    cloudShade: '#d4ddf0',
    cloudRim: '#ffffff',
    celestial: '#f59e0b',
    celestialHalo: 'rgba(245, 158, 11, 0.2)',
    isMoon: true,
    starCount: 22,
    sunX: 0.92,
    sunY: 0.15,
    birdColor: 'rgba(71, 85, 105, 0.32)',
    rainbowAlpha: 0.11,
  }
}

const CLOUDS = [
  { x: 0.06, y: 0.11, scale: 1.05, speed: 0.0085, variant: 0 },
  { x: 0.44, y: 0.07, scale: 0.82, speed: 0.0062, variant: 1 },
  { x: 0.76, y: 0.24, scale: 1.12, speed: 0.0096, variant: 0 },
  { x: 0.18, y: 0.39, scale: 0.9, speed: 0.0072, variant: 1 },
  { x: 0.62, y: 0.56, scale: 1.0, speed: 0.008, variant: 0 },
  { x: 0.09, y: 0.72, scale: 1.15, speed: 0.009, variant: 1 },
  { x: 0.84, y: 0.81, scale: 0.88, speed: 0.0068, variant: 0 },
]

const STARS = Array.from({ length: 48 }, (_, i) => ({
  x: ((i * 73 + 19) % 97) / 97,
  y: ((i * 41 + 7) % 86) / 100,
  phase: i * 0.85,
  big: i % 5 === 0,
}))

const PRECIP_DROPS = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 37 + 13) % 100) / 100,
  y: ((i * 61 + 29) % 100) / 100,
  speed: 0.16 + (i % 5) * 0.035,
}))

function drawPixelCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  px: number,
  scale: number,
  variant: number,
  palette: SkyPalette,
) {
  const p = Math.max(3, Math.round(px * scale))
  const gx = Math.floor(x / p) * p
  const gy = Math.floor(y / p) * p

  const shape =
    variant === 0
      ? [
          [3, 0, 4, 1, palette.cloudRim],
          [2, 1, 7, 1, palette.cloudMain],
          [1, 2, 10, 1, palette.cloudMain],
          [0, 3, 12, 1, palette.cloudMain],
          [0, 4, 12, 1, palette.cloudShade],
          [1, 5, 10, 1, palette.cloudShade],
        ]
      : [
          [2, 0, 3, 1, palette.cloudRim],
          [1, 1, 6, 1, palette.cloudMain],
          [0, 2, 9, 1, palette.cloudMain],
          [0, 3, 9, 1, palette.cloudShade],
          [1, 4, 7, 1, palette.cloudShade],
        ]

  for (const [bx, by, bw, bh, color] of shape as Array<[number, number, number, number, string]>) {
    ctx.fillStyle = color
    ctx.fillRect(gx + bx * p, gy + by * p, bw * p, bh * p)
  }
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  px: number,
  phase: number,
  color: string,
  alpha: number,
) {
  const st = Math.floor(phase) % 4
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  const cx = Math.floor(x / px) * px
  const cy = Math.floor(y / px) * px

  if (st === 0) {
    ctx.fillRect(cx, cy, px, px)
  } else {
    ctx.fillRect(cx, cy, px, px)
    ctx.fillRect(cx - px, cy, px, px)
    ctx.fillRect(cx + px, cy, px, px)
    ctx.fillRect(cx, cy - px, px, px)
    ctx.fillRect(cx, cy + px, px, px)
  }
  ctx.restore()
}

/**
 * Quiet Pixel Sky Backdrop — the calm sister edition of PixelVault's Rainbow Pony sky.
 * Drifting multi-layer pixel clouds, time-of-day sky hues, pixel sun/moon, subtle pastel
 * prism ribbons, twinkling night stars, and optional gentle pixel rain/snow weather cues.
 */
export function PixelSkyBackdrop({ dark, hour, weatherKind = 'clear' }: PixelSkyBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stateRef = useRef({ dark, hour, weatherKind })
  const redrawRef = useRef<(() => void) | null>(null)
  stateRef.current = { dark, hour, weatherKind }

  useEffect(() => {
    redrawRef.current?.()
  }, [dark, hour, weatherKind])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let rafId = 0
    let simTime = 2.0
    let lastTs = performance.now()

    const renderFrame = (t: number) => {
      const w = window.innerWidth
      const h = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const targetW = Math.max(1, Math.round(w * dpr))
      const targetH = Math.max(1, Math.round(h * dpr))

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = false

      const { dark: isDark, hour: curHour, weatherKind: kind } = stateRef.current
      const pal = getSkyPalette(curHour, isDark)
      const px = w >= 1280 ? 6 : w < 640 ? 4 : 5

      // 1) Soft time-of-day sky gradient
      const grad = ctx.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, pal.top)
      grad.addColorStop(0.55, pal.mid)
      grad.addColorStop(1, pal.bot)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      // 2) Whisper-soft diagonal pastel pixel rainbow rails (calm echo of PixelVault)
      ctx.save()
      ctx.translate(w * 0.5, h * 0.5)
      ctx.rotate((-18 * Math.PI) / 180)
      const diag = Math.hypot(w, h)
      const stripeH = Math.max(2, Math.round(px * 0.45))
      const railOffsets = [-h * 0.36, h * 0.04, h * 0.42]
      for (const ry of railOffsets) {
        ctx.globalAlpha = pal.rainbowAlpha
        for (let i = 0; i < PASTEL_RAINBOW.length; i++) {
          ctx.fillStyle = PASTEL_RAINBOW[i]
          ctx.fillRect(-diag, ry + (i - 3) * stripeH, diag * 2, stripeH)
        }
      }
      ctx.restore()

      // 3) Twinkling pixel stars (night / dusk / dawn)
      for (let i = 0; i < pal.starCount; i++) {
        const st = STARS[i]
        const sx = Math.floor((st.x * w) / px) * px
        const sy = Math.floor((st.y * h) / px) * px
        const tw = 0.25 + 0.7 * Math.abs(Math.sin(t * 1.15 + st.phase))
        if (st.big) {
          drawSparkle(ctx, sx, sy, Math.max(2, px - 2), t * 1.6 + st.phase, '#fffdf0', tw * 0.85)
        } else {
          ctx.fillStyle = `rgba(255, 253, 240, ${(tw * 0.78).toFixed(2)})`
          ctx.fillRect(sx, sy, px - 1, px - 1)
        }
      }

      // 4) Pixel Sun or Crescent Moon — placed cleanly in the open right-side sky margin
      const celestialCols = 9
      const celestialSize = celestialCols * px
      const contentRight = (w + Math.min(w, 1152)) / 2
      const rightGutter = w - contentRight
      const rawCx =
        rightGutter >= celestialSize + 24
          ? contentRight + (rightGutter - celestialSize) * 0.5
          : w - celestialSize - 16
      const cx = Math.floor(Math.max(12, Math.min(w - celestialSize - 12, rawCx)) / px) * px
      const cy = Math.floor(Math.max(82, h * pal.sunY) / px) * px

      // Soft stepped pixel glow behind Sun / Moon
      ctx.fillStyle = pal.celestialHalo
      ctx.fillRect(cx - px, cy, px * 11, px * 9)
      ctx.fillRect(cx, cy - px, px * 9, px * 11)

      if (pal.isMoon) {
        ctx.fillStyle = pal.celestial
        const moonRows = [
          '...XXXX..',
          '..XXXXX..',
          '.XXXX....',
          '.XXXX....',
          '.XXXX....',
          '.XXXX....',
          '..XXXXX..',
          '...XXXX..',
          '.........',
        ]
        for (let r = 0; r < moonRows.length; r++) {
          const row = moonRows[r]
          for (let c = 0; c < row.length; c++) {
            if (row[c] === 'X') ctx.fillRect(cx + c * px, cy + r * px, px, px)
          }
        }
        // Cute twinkling pixel companion star beside the crescent moon
        drawSparkle(
          ctx,
          cx + 7 * px,
          cy + 3 * px,
          Math.max(2, px - 2),
          t * 2.1,
          isDark ? '#fffdf0' : '#f59e0b',
          0.9,
        )
      } else {
        const rayPhase = Math.floor(t * 1.4) % 2
        const sunRows =
          rayPhase === 0
            ? [
                '....R....',
                '.R.XXX.R.',
                '..XXXXX..',
                '.XXXXXXX.',
                'RXXXXXXXR',
                '.XXXXXXX.',
                '..XXXXX..',
                '.R.XXX.R.',
                '....R....',
              ]
            : [
                '..R...R..',
                '...XXX...',
                'R.XXXXX.R',
                '.XXXXXXX.',
                '.XXXXXXX.',
                '.XXXXXXX.',
                'R.XXXXX.R',
                '...XXX...',
                '..R...R..',
              ]
        for (let r = 0; r < sunRows.length; r++) {
          const row = sunRows[r]
          for (let c = 0; c < row.length; c++) {
            const ch = row[c]
            if (ch === 'X') {
              ctx.fillStyle = pal.celestial
              ctx.fillRect(cx + c * px, cy + r * px, px, px)
            } else if (ch === 'R') {
              ctx.fillStyle = pal.celestial
              ctx.globalAlpha = 0.72
              ctx.fillRect(cx + c * px, cy + r * px, px, px)
              ctx.globalAlpha = 1
            }
          }
        }
      }

      // 5) Drifting multi-layer pixel clouds (extra calm & fluffy)
      const cloudLimit = kind === 'cloudy' || kind === 'rain' ? CLOUDS.length : CLOUDS.length - 1
      for (let i = 0; i < cloudLimit; i++) {
        const c = CLOUDS[i]
        const nx = (((c.x + t * c.speed) % 1.28) - 0.14) * w
        const ny = c.y * h
        drawPixelCloud(ctx, nx, ny, px, c.scale, c.variant, pal)
      }

      // 6) Gentle tiny pixel bird (day) or quiet shooting star (night)
      if (pal.isMoon) {
        const cycle = (t * 0.085) % 1
        if (cycle < 0.22) {
          const p = cycle / 0.22
          const sx = w * (0.88 - p * 0.48)
          const sy = h * (0.09 + p * 0.24)
          for (let k = 0; k < 6; k++) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(0.85 * (1 - k * 0.15)).toFixed(2)})`
            ctx.fillRect(Math.floor(sx + k * px * 1.4), Math.floor(sy - k * px * 0.7), px, px)
          }
        }
      } else {
        const bx = ((t * 24) % (w + 120)) - 60
        const by = h * 0.23 + Math.sin(t * 2.2) * 8
        const flap = Math.floor(t * 4.2) % 2 === 0
        ctx.fillStyle = pal.birdColor
        ctx.fillRect(Math.floor(bx), Math.floor(by), px, px)
        ctx.fillRect(Math.floor(bx - px), Math.floor(by + (flap ? -px : 0)), px, px)
        ctx.fillRect(Math.floor(bx + px), Math.floor(by + (flap ? -px : 0)), px, px)
      }

      // 7) Subtle live weather pixel ambience (only when raining or snowing)
      if (kind === 'rain' || kind === 'snow') {
        for (const drop of PRECIP_DROPS) {
          const py = ((drop.y + t * (kind === 'rain' ? drop.speed * 2.1 : drop.speed * 0.55)) % 1) * h
          const pxPos =
            kind === 'rain'
              ? (((drop.x - t * drop.speed * 0.45) % 1) + 1) % 1 * w
              : (drop.x + Math.sin(t * 1.5 + drop.y * 12) * 0.015) * w
          ctx.fillStyle =
            kind === 'rain'
              ? isDark
                ? 'rgba(125, 211, 252, 0.34)'
                : 'rgba(14, 165, 233, 0.28)'
              : isDark
                ? 'rgba(255, 255, 255, 0.65)'
                : 'rgba(255, 255, 255, 0.85)'
          if (kind === 'rain') {
            ctx.fillRect(Math.floor(pxPos), Math.floor(py), 2, px * 2)
          } else {
            ctx.fillRect(Math.floor(pxPos), Math.floor(py), px - 1, px - 1)
          }
        }
      }
    }

    const tick = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000))
      lastTs = ts
      if (!document.hidden) {
        simTime += dt
        renderFrame(simTime)
      }
      if (!reducedMotion.matches) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const onResize = () => {
      if (reducedMotion.matches) renderFrame(simTime)
    }
    const onVisibility = () => {
      lastTs = performance.now()
    }
    const onMotionChange = () => {
      window.cancelAnimationFrame(rafId)
      lastTs = performance.now()
      renderFrame(simTime)
      if (!reducedMotion.matches) rafId = window.requestAnimationFrame(tick)
    }

    redrawRef.current = () => renderFrame(simTime)

    window.addEventListener('resize', onResize, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    reducedMotion.addEventListener('change', onMotionChange)

    renderFrame(simTime)
    if (!reducedMotion.matches) rafId = window.requestAnimationFrame(tick)

    return () => {
      redrawRef.current = null
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
      reducedMotion.removeEventListener('change', onMotionChange)
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <canvas ref={canvasRef} className="block size-full" style={{ imageRendering: 'pixelated' }} />
      <div
        className="absolute inset-0 opacity-60 dark:opacity-50"
        style={{
          backgroundImage: dark
            ? 'radial-gradient(rgba(255, 255, 255, 0.065) 1px, transparent 1px)'
            : 'radial-gradient(rgba(28, 25, 23, 0.055) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
    </div>
  )
}
