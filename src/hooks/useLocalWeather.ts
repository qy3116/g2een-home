import { useCallback, useEffect, useState } from 'react'

export type WeatherKind = 'clear' | 'partly-cloudy' | 'cloudy' | 'rain' | 'snow' | 'fog'

export interface CityPreset {
  id: string
  name: string
  lat: number
  lon: number
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'shanghai', name: '上海', lat: 31.2304, lon: 121.4737 },
  { id: 'beijing', name: '北京', lat: 39.9042, lon: 116.4074 },
  { id: 'hangzhou', name: '杭州', lat: 30.2741, lon: 120.1551 },
  { id: 'shenzhen', name: '深圳', lat: 22.5431, lon: 114.0579 },
  { id: 'guangzhou', name: '广州', lat: 23.1291, lon: 113.2644 },
  { id: 'chengdu', name: '成都', lat: 30.5728, lon: 104.0668 },
  { id: 'nanjing', name: '南京', lat: 32.0603, lon: 118.7969 },
  { id: 'wuhan', name: '武汉', lat: 30.5928, lon: 114.3055 },
]

export interface LocalWeather {
  cityName: string
  lat: number
  lon: number
  temp: number
  apparentTemp: number
  weatherCode: number
  kind: WeatherKind
  label: string
  emoji: string
  updatedAt: number
}

const CITY_STORAGE_KEY = 'g2een_weather_city_v1'
const CACHE_STORAGE_KEY = 'g2een_weather_cache_v1'
const CACHE_TTL_MS = 30 * 60 * 1000

function classifyWmoCode(code: number, isNight: boolean): { kind: WeatherKind; label: string; emoji: string } {
  if (code === 0) return { kind: 'clear', label: '晴朗', emoji: isNight ? '🌙' : '☀️' }
  if (code === 1 || code === 2) return { kind: 'partly-cloudy', label: '多云', emoji: isNight ? '☁️' : '🌤️' }
  if (code === 3) return { kind: 'cloudy', label: '阴天', emoji: '☁️' }
  if (code === 45 || code === 48) return { kind: 'fog', label: '轻雾', emoji: '🌫️' }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) {
    return { kind: 'rain', label: code >= 95 ? '雷雨' : '有雨', emoji: '🌧️' }
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { kind: 'snow', label: '下雪', emoji: '❄️' }
  }
  return { kind: 'partly-cloudy', label: '多云', emoji: isNight ? '☁️' : '🌤️' }
}

function readSavedCity(): CityPreset {
  if (typeof window === 'undefined') return CITY_PRESETS[0]
  try {
    const raw = localStorage.getItem(CITY_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CityPreset>
      if (typeof parsed.lat === 'number' && typeof parsed.lon === 'number' && typeof parsed.name === 'string') {
        return { id: parsed.id || 'custom', name: parsed.name, lat: parsed.lat, lon: parsed.lon }
      }
    }
  } catch {
    // ignore storage errors
  }
  return CITY_PRESETS[0]
}

function readCachedWeather(city: CityPreset): LocalWeather | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY)
    if (!raw) return null
    const cached = JSON.parse(raw) as LocalWeather
    const sameCity =
      Math.abs(cached.lat - city.lat) < 0.02 &&
      Math.abs(cached.lon - city.lon) < 0.02 &&
      cached.cityName === city.name
    if (sameCity && Date.now() - cached.updatedAt < CACHE_TTL_MS) {
      return cached
    }
  } catch {
    // ignore cache parse errors
  }
  return null
}

export function useLocalWeather(hour: number) {
  const isNight = hour < 6 || hour >= 19
  const [city, setCity] = useState<CityPreset>(() => readSavedCity())
  const [weather, setWeather] = useState<LocalWeather | null>(() => readCachedWeather(readSavedCity()))
  const [loading, setLoading] = useState(false)

  const fetchForCity = useCallback(
    async (target: CityPreset, force = false) => {
      if (!force) {
        const cached = readCachedWeather(target)
        if (cached) {
          setWeather(cached)
          return
        }
      }
      setLoading(true)
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${target.lat.toFixed(4)}` +
          `&longitude=${target.lon.toFixed(4)}` +
          `&current=temperature_2m,apparent_temperature,weather_code&timezone=auto`
        const res = await fetch(url)
        if (!res.ok) return
        const data = (await res.json()) as {
          current?: {
            temperature_2m?: number
            apparent_temperature?: number
            weather_code?: number
          }
        }
        const cur = data.current
        if (!cur || typeof cur.temperature_2m !== 'number') return
        const code = typeof cur.weather_code === 'number' ? cur.weather_code : 1
        const meta = classifyWmoCode(code, isNight)
        const next: LocalWeather = {
          cityName: target.name,
          lat: target.lat,
          lon: target.lon,
          temp: Math.round(cur.temperature_2m),
          apparentTemp: Math.round(cur.apparent_temperature ?? cur.temperature_2m),
          weatherCode: code,
          kind: meta.kind,
          label: meta.label,
          emoji: meta.emoji,
          updatedAt: Date.now(),
        }
        setWeather(next)
        localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // fail silently so homepage always works offline
      } finally {
        setLoading(false)
      }
    },
    [isNight],
  )

  useEffect(() => {
    void fetchForCity(city, false)
  }, [city, fetchForCity])

  const selectCity = useCallback((preset: CityPreset) => {
    setCity(preset)
    localStorage.setItem(CITY_STORAGE_KEY, JSON.stringify(preset))
  }, [])

  const locateCurrentCity = useCallback((): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(new Error('当前浏览器不支持地理定位'))
        return
      }
      setLoading(true)
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const nextCity: CityPreset = {
            id: 'geo',
            name: '本地',
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
          }
          setCity(nextCity)
          localStorage.setItem(CITY_STORAGE_KEY, JSON.stringify(nextCity))
          void fetchForCity(nextCity, true)
          resolve(nextCity.name)
        },
        () => {
          setLoading(false)
          reject(new Error('未获得定位权限，可直接在列表里点选常住城市'))
        },
        { timeout: 8000, maximumAge: 600_000 },
      )
    })
  }, [fetchForCity])

  return { city, weather, loading, selectCity, locateCurrentCity }
}
