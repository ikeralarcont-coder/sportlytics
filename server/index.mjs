// Proxy/agregador sin dependencias (Node 18+). Guarda las claves fuera de la app móvil.
//   API_SPORTS_KEY=xxx node server/index.mjs
import http from 'node:http';
import { FOOTBALL_LEAGUES, BASKETBALL_LEAGUES, NEWS_KEYWORDS } from './leagues.mjs';
import { buildMarkets, expectedGoals, countAbsences } from './predict.mjs';

const PORT = process.env.PORT || 8787;
const KEY = process.env.API_SPORTS_KEY || '';
const TZ = process.env.TZ_NAME || 'America/Guayaquil';

// ---------- caché en memoria ----------
const cache = new Map();
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  const v = await fn();
  cache.set(key, { t: Date.now(), v });
  return v;
}

async function apiSports(host, path) {
  if (!KEY) throw new Error('Falta API_SPORTS_KEY');
  const r = await fetch(`https://${host}${path}`, { headers: { 'x-apisports-key': KEY } });
  if (!r.ok) throw new Error(`API-Sports ${r.status}`);
  const j = await r.json();
  if (j.errors && Object.keys(j.errors).length) throw new Error(JSON.stringify(j.errors));
  return j.response ?? [];
}

// ---------- fixtures ----------
async function footballDay(date) {
  const rows = await cached(`fb:${date}`, 5 * 60e3, () =>
    apiSports('v3.football.api-sports.io', `/fixtures?date=${date}&timezone=${TZ}`));
  return rows
    .filter((r) => FOOTBALL_LEAGUES[r.league.id])
    .map((r) => ({
      id: `fb-${r.fixture.id}`, sport: 'football', ref: String(r.fixture.id),
      league: r.league.name, country: r.league.country, date: r.fixture.date,
      status: r.fixture.status.short, minute: r.fixture.status.elapsed ?? null,
      home: { id: r.teams.home.id, name: r.teams.home.name },
      away: { id: r.teams.away.id, name: r.teams.away.name },
      homeScore: r.goals.home, awayScore: r.goals.away,
    }));
}

async function basketballDay(date) {
  const rows = await cached(`bb:${date}`, 5 * 60e3, () =>
    apiSports('v1.basketball.api-sports.io', `/games?date=${date}&timezone=${TZ}`));
  return rows
    .filter((r) => BASKETBALL_LEAGUES[r.league.id])
    .map((r) => ({
      id: `bb-${r.id}`, sport: 'basketball', ref: String(r.id),
      league: r.league.name, country: r.country?.name ?? '', date: r.date,
      status: r.status.short, minute: null,
      home: { id: r.teams.home.id, name: r.teams.home.name },
      away: { id: r.teams.away.id, name: r.teams.away.name },
      homeScore: r.scores.home.total, awayScore: r.scores.away.total,
    }));
}

// Tenis ATP: JSON público no oficial de ESPN (sin clave). Puede cambiar sin aviso.
async function tennisDay(date) {
  const d = date.replaceAll('-', '');
  const j = await cached(`tn:${d}`, 3 * 60e3, async () => {
    const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/tennis/atp/scoreboard?dates=${d}`);
    if (!r.ok) throw new Error(`ESPN ${r.status}`);
    return r.json();
  });
  const out = [];
  for (const ev of j.events ?? []) {
    for (const g of ev.groupings ?? []) {
      if (!/singles/i.test(g.grouping?.displayName ?? 'singles')) continue;
      for (const c of g.competitions ?? []) {
        const [a, b] = c.competitors ?? [];
        if (!a || !b) continue;
        const sets = (x, y) => (x.linescores ?? []).filter((s, i) => s.value > (y.linescores?.[i]?.value ?? 0)).length;
        const detail = (a.linescores ?? []).map((s, i) => `${s.value}-${b.linescores?.[i]?.value ?? 0}`).join(' ');
        const state = c.status?.type?.state; // pre | in | post
        out.push({
          id: `tn-${c.id}`, sport: 'tennis', ref: String(c.id),
          league: `ATP · ${ev.name}`, country: '', date: c.date ?? c.startDate,
          status: state === 'post' ? 'FT' : state === 'in' ? 'LIVE' : 'NS', minute: null,
          home: { id: a.athlete?.id ?? a.id, name: a.athlete?.displayName ?? 'Jugador 1' },
          away: { id: b.athlete?.id ?? b.id, name: b.athlete?.displayName ?? 'Jugador 2' },
          homeScore: sets(a, b), awayScore: sets(b, a), detail,
        });
      }
    }
  }
  return out;
}

const DAY = { football: footballDay, basketball: basketballDay, tennis: tennisDay };

// ---------- lesiones oficiales (fútbol) ----------
async function injuries(fixture) {
  const rows = await cached(`inj:${fixture}`, 15 * 60e3, () =>
    apiSports('v3.football.api-sports.io', `/injuries?fixture=${fixture}`));
  return rows.map((r) => ({
    player: r.player.name, team: r.team.name,
    status: r.player.type, // "Missing Fixture" | "Questionable"
    reason: r.player.reason,
  }));
}

// ---------- predicciones (fútbol) ----------
async function predict(fixture) {
  const rows = await cached(`pred:${fixture}`, 6 * 3600e3, () =>
    apiSports('v3.football.api-sports.io', `/predictions?fixture=${fixture}`));
  const r = rows[0];
  if (!r) throw new Error('Sin datos suficientes para este partido');
  const inj = await injuries(fixture).catch(() => []);
  const abs = countAbsences(inj, r.teams?.home?.name, r.teams?.away?.name);
  const xg = expectedGoals(r, abs);
  if (!xg) throw new Error('Sin datos suficientes para este partido');
  const pc = r.predictions?.percent;
  return {
    expectedGoals: { home: +xg.lh.toFixed(2), away: +xg.la.toFixed(2) },
    markets: buildMarkets(xg.lh, xg.la),
    notes: xg.notes,
    reference: pc ? { home: pc.home, draw: pc.draw, away: pc.away, advice: r.predictions?.advice ?? '' } : null,
  };
}

// ---------- noticias (Google News RSS, sin clave) ----------
const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const tag = (x, t) => decode((x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) ?? [])[1] ?? '');

async function newsFor(name, sport) {
  const extra = sport === 'tennis' ? 'lesión OR injury OR retira OR withdraw' : 'lesión OR lesionado OR duda OR baja OR injury OR doubt OR sancionado';
  const q = encodeURIComponent(`"${name}" (${extra}) when:3d`);
  const xml = await cached(`news:${name}`, 20 * 60e3, async () => {
    const r = await fetch(`https://news.google.com/rss/search?q=${q}&hl=es-419&gl=EC&ceid=EC:es-419`);
    if (!r.ok) throw new Error(`News ${r.status}`);
    return r.text();
  });
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 15).map((m) => {
    const x = m[1];
    const title = tag(x, 'title');
    return {
      entity: name, title, link: tag(x, 'link'), source: tag(x, 'source'),
      published: tag(x, 'pubDate'), relevant: NEWS_KEYWORDS.test(title),
    };
  });
}

async function news(names, sport) {
  const lists = await Promise.all(names.map((n) => newsFor(n, sport).catch(() => [])));
  return lists.flat()
    .filter((n) => n.relevant)
    .sort((a, b) => Date.parse(b.published) - Date.parse(a.published))
    .slice(0, 12);
}

// ---------- HTTP ----------
const json = (res, code, body) => {
  res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
  res.end(JSON.stringify(body));
};

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const q = u.searchParams;
  try {
    if (u.pathname === '/api/fixtures') {
      const sport = q.get('sport') ?? 'football';
      const date = q.get('date') ?? new Date().toISOString().slice(0, 10);
      if (!DAY[sport]) return json(res, 400, { error: 'sport inválido' });
      return json(res, 200, await DAY[sport](date));
    }
    if (u.pathname === '/api/predict') return json(res, 200, await predict(q.get('fixture')));
    if (u.pathname === '/api/injuries') return json(res, 200, await injuries(q.get('fixture')));
    if (u.pathname === '/api/news') {
      const names = (q.get('names') ?? '').split('|').filter(Boolean);
      return json(res, 200, await news(names, q.get('sport') ?? 'football'));
    }
    if (u.pathname === '/health') return json(res, 200, { ok: true, hasKey: !!KEY });
    json(res, 404, { error: 'not found' });
  } catch (e) {
    json(res, 502, { error: String(e.message ?? e) });
  }
}).listen(PORT, () => console.log(`Sportlytics API en :${PORT}`));
