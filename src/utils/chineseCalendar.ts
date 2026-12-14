const LUNAR_DAY_NAMES = [
  '',
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
]

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

// 24 Solar Terms (小寒..冬至) C-constants for 21st century (2000-2099), accurate to exact day
const SOLAR_TERMS: ReadonlyArray<{ name: string; month: number; c21: number }> = [
  { name: '小寒', month: 1, c21: 5.4055 },
  { name: '大寒', month: 1, c21: 20.12 },
  { name: '立春', month: 2, c21: 3.87 },
  { name: '雨水', month: 2, c21: 18.73 },
  { name: '惊蛰', month: 3, c21: 5.63 },
  { name: '春分', month: 3, c21: 20.646 },
  { name: '清明', month: 4, c21: 4.81 },
  { name: '谷雨', month: 4, c21: 20.1 },
  { name: '立夏', month: 5, c21: 5.52 },
  { name: '小满', month: 5, c21: 21.04 },
  { name: '芒种', month: 6, c21: 5.678 },
  { name: '夏至', month: 6, c21: 21.37 },
  { name: '小暑', month: 7, c21: 7.108 },
  { name: '大暑', month: 7, c21: 22.83 },
  { name: '立秋', month: 8, c21: 7.5 },
  { name: '处暑', month: 8, c21: 23.13 },
  { name: '白露', month: 9, c21: 7.646 },
  { name: '秋分', month: 9, c21: 23.042 },
  { name: '寒露', month: 10, c21: 8.318 },
  { name: '霜降', month: 10, c21: 23.438 },
  { name: '立冬', month: 11, c21: 7.438 },
  { name: '小雪', month: 11, c21: 22.36 },
  { name: '大雪', month: 12, c21: 7.18 },
  { name: '冬至', month: 12, c21: 21.94 },
]

const COZY_YI = [
  '写顺手的代码',
  '晒太阳喝拿铁',
  '早点收工散步',
  '整理小宇宙',
  '专心做完一件事',
  '听首轻快的歌',
  '给旧灵感画草图',
  '好好吃顿热饭',
  '深呼吸放空五分钟',
  '学一个新小技巧',
  '保持好奇心',
  '给桌面留点白',
]

let lunarFormatter: Intl.DateTimeFormat | null = null
function getLunarFormatter() {
  if (!lunarFormatter && typeof Intl !== 'undefined') {
    try {
      lunarFormatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
        month: 'long',
        day: 'numeric',
      })
    } catch {
      lunarFormatter = null
    }
  }
  return lunarFormatter
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getWeekdayZh(date: Date): string {
  return WEEKDAYS[date.getDay()] ?? ''
}

export function getLunarText(date: Date): string {
  const fmt = getLunarFormatter()
  if (!fmt) return ''
  try {
    const raw = fmt.format(date) // e.g. "十一月6日" or "闰六月15日"
    const m = raw.match(/^(闰?[^月]+月)(\d+)日?$/)
    if (!m) return raw
    let monthPart = m[1]
    const dayNum = Number(m[2])
    if (monthPart === '十一月') monthPart = '冬月'
    else if (monthPart === '十二月') monthPart = '腊月'
    else if (monthPart === '一月') monthPart = '正月'
    const dayPart = LUNAR_DAY_NAMES[dayNum] || `${dayNum}日`
    return `${monthPart}${dayPart}`
  } catch {
    return ''
  }
}

function solarTermDay(year: number, termIndex: number): number {
  const y = year % 100
  const term = SOLAR_TERMS[termIndex]
  const leaps = termIndex < 4 ? Math.floor((y - 1) / 4) : Math.floor(y / 4)
  const raw = Math.floor(y * 0.2422 + term.c21) - leaps
  return Math.max(1, Math.min(31, raw))
}

export function getSolarTermInfo(date: Date): { todayTerm: string | null; upcomingHint: string | null } {
  const year = date.getFullYear()
  const startOfDay = new Date(year, date.getMonth(), date.getDate()).getTime()
  const dayMs = 24 * 60 * 60 * 1000

  let todayTerm: string | null = null
  let nearestDiff = Infinity
  let nearestName: string | null = null

  for (let y = year; y <= year + 1; y++) {
    for (let i = 0; i < SOLAR_TERMS.length; i++) {
      const term = SOLAR_TERMS[i]
      const day = solarTermDay(y, i)
      const ts = new Date(y, term.month - 1, day).getTime()
      const diff = Math.round((ts - startOfDay) / dayMs)
      if (diff === 0) {
        todayTerm = term.name
      } else if (diff > 0 && diff < nearestDiff) {
        nearestDiff = diff
        nearestName = term.name
      }
    }
  }

  return {
    todayTerm,
    upcomingHint: !todayTerm && nearestName && nearestDiff <= 7 ? `距${nearestName}${nearestDiff}天` : null,
  }
}

export function getDailyYi(date: Date): string {
  const seed = date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate()
  return COZY_YI[seed % COZY_YI.length]
}
