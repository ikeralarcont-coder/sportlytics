import { Injury, NewsItem, Prediction, Sport, SportEvent } from '../types';

// En un teléfono físico usa la IP LAN de tu PC, ej. http://192.168.1.20:8787
const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787';

async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${BASE}${path}`);
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
  return j as T;
}

export const getFixtures = (sport: Sport, date: string) =>
  get<SportEvent[]>(`/api/fixtures?sport=${sport}&date=${date}`);

export const getInjuries = (fixture: string) => get<Injury[]>(`/api/injuries?fixture=${fixture}`);

export const getNews = (sport: Sport, names: string[]) =>
  get<NewsItem[]>(`/api/news?sport=${sport}&names=${encodeURIComponent(names.join('|'))}`);

export const getPrediction = (fixture: string) => get<Prediction>(`/api/predict?fixture=${fixture}`);
