// Backtest: ¿qué tan bien calibrado está el modelo con partidos ya jugados?
// Uso:  API_SPORTS_KEY=xxx node server/backtest.mjs 39 2024        (liga y temporada; 1 sola petición)
// Cada partido se predice SOLO con los partidos anteriores (sin trampas), con promedios suavizados.
import { outcomeProbs } from './predict.mjs';

const K = 4;          // suavizado hacia el promedio de la liga
const MIN_GAMES = 5;  // partidos previos mínimos por equipo

export function runBacktest(matches) {
  const ms = [...matches].sort((a, b) => a.date.localeCompare(b.date));
  const T = {}; // por equipo: gf/ga local y visitante
  const get = (id) => (T[id] ??= { hGF: 0, hGA: 0, hN: 0, aGF: 0, aGA: 0, aN: 0 });
  let lgH = 0, lgA = 0, lgN = 0, cH = 0, cD = 0, cA = 0;

  const acc = { n: 0, brierModel: 0, brierBase: 0, hit: 0, bsO: 0, bsOBase: 0, over: 0, llO: 0, llOBase: 0 };
  const buckets = Array.from({ length: 10 }, () => ({ n: 0, p: 0, y: 0 }));

  for (const m of ms) {
    const H = get(m.home), A = get(m.away);
    if (lgN >= 30 && H.hN >= MIN_GAMES && A.aN >= MIN_GAMES) {
      const avgH = lgH / lgN, avgA = lgA / lgN;
      const atkH = (H.hGF + K * avgH) / (H.hN + K), defH = (H.hGA + K * avgA) / (H.hN + K);
      const atkA = (A.aGF + K * avgA) / (A.aN + K), defA = (A.aGA + K * avgH) / (A.aN + K);
      const lh = Math.max(0.2, (atkH * defA) / avgH), la = Math.max(0.2, (atkA * defH) / avgA);
      const p = outcomeProbs(lh, la);

      const o = m.hg > m.ag ? [1, 0, 0] : m.hg === m.ag ? [0, 1, 0] : [0, 0, 1];
      const pm = [p.pH, p.pD, p.pA];
      const n = cH + cD + cA;
      const pb = [cH / n, cD / n, cA / n]; // base: frecuencias históricas de la muestra
      acc.n++;
      acc.brierModel += pm.reduce((s, x, i) => s + (x - o[i]) ** 2, 0);
      acc.brierBase += pb.reduce((s, x, i) => s + (x - o[i]) ** 2, 0);
      acc.hit += pm.indexOf(Math.max(...pm)) === o.indexOf(1) ? 1 : 0;

      const over = m.hg + m.ag > 2.5 ? 1 : 0;
      acc.over += over;
      const baseO = acc.n > 1 ? (acc.over - over) / (acc.n - 1) : 0.5;
      const clip = (x) => Math.min(0.999, Math.max(0.001, x));
      acc.bsO += (p.pOver25 - over) ** 2; acc.bsOBase += (baseO - over) ** 2;
      acc.llO += -Math.log(over ? clip(p.pOver25) : clip(1 - p.pOver25));
      acc.llOBase += -Math.log(over ? clip(baseO) : clip(1 - baseO));

      const b = buckets[Math.min(9, Math.floor(p.pH * 10))];
      b.n++; b.p += p.pH; b.y += o[0];
    }
    // actualizar historial con este partido
    H.hGF += m.hg; H.hGA += m.ag; H.hN++;
    A.aGF += m.ag; A.aGA += m.hg; A.aN++;
    lgH += m.hg; lgA += m.ag; lgN++;
    if (m.hg > m.ag) cH++; else if (m.hg === m.ag) cD++; else cA++;
  }

  const n = acc.n || 1;
  return {
    partidosEvaluados: acc.n,
    brier1X2: { modelo: +(acc.brierModel / n).toFixed(4), base: +(acc.brierBase / n).toFixed(4) }, // menor = mejor
    aciertoResultado: +(acc.hit / n).toFixed(3),
    over25: {
      brier: { modelo: +(acc.bsO / n).toFixed(4), base: +(acc.bsOBase / n).toFixed(4) },
      logloss: { modelo: +(acc.llO / n).toFixed(4), base: +(acc.llOBase / n).toFixed(4) },
    },
    calibracionLocal: buckets.map((b, i) => b.n && ({
      tramo: `${i * 10}-${i * 10 + 10}%`, partidos: b.n,
      predicho: +((b.p / b.n) * 100).toFixed(1), real: +((b.y / b.n) * 100).toFixed(1),
    })).filter(Boolean),
  };
}

// ---- CLI ----
if (process.argv[1]?.endsWith('backtest.mjs')) {
  const [league, season] = process.argv.slice(2);
  const key = process.env.API_SPORTS_KEY;
  if (!league || !season || !key) {
    console.error('Uso: API_SPORTS_KEY=xxx node server/backtest.mjs <ligaId> <temporada>');
    process.exit(1);
  }
  const r = await fetch(`https://v3.football.api-sports.io/fixtures?league=${league}&season=${season}&status=FT`, { headers: { 'x-apisports-key': key } });
  const j = await r.json();
  if (j.errors && Object.keys(j.errors).length) { console.error(j.errors); process.exit(1); }
  const matches = j.response.map((x) => ({ date: x.fixture.date, home: x.teams.home.id, away: x.teams.away.id, hg: x.goals.home, ag: x.goals.away }));
  console.log(JSON.stringify(runBacktest(matches), null, 2));
}
