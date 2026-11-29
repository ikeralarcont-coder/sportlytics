// Poisson + corrección Dixon-Coles para marcadores bajos, forma reciente y ajuste por bajas.
const MAX = 10;
export const RHO = -0.08;

function pois(l, k) {
  let p = Math.exp(-l);
  for (let i = 1; i <= k; i++) p *= l / i;
  return p;
}

function tau(h, a, lh, la, rho) {
  if (h === 0 && a === 0) return 1 - lh * la * rho;
  if (h === 0 && a === 1) return 1 + lh * rho;
  if (h === 1 && a === 0) return 1 + la * rho;
  if (h === 1 && a === 1) return 1 - rho;
  return 1;
}

export function scoreMatrix(lh, la, rho = RHO) {
  const m = [];
  let total = 0;
  for (let h = 0; h <= MAX; h++) {
    m[h] = [];
    for (let a = 0; a <= MAX; a++) {
      m[h][a] = pois(lh, h) * pois(la, a) * tau(h, a, lh, la, rho);
      total += m[h][a];
    }
  }
  for (let h = 0; h <= MAX; h++) for (let a = 0; a <= MAX; a++) m[h][a] /= total;
  return m;
}

const sumOf = (m, f) => {
  let s = 0;
  for (let h = 0; h <= MAX; h++) for (let a = 0; a <= MAX; a++) if (f(h, a)) s += m[h][a];
  return s;
};

// Probabilidades clave (las usa el backtest).
export function outcomeProbs(lh, la, rho = RHO) {
  const m = scoreMatrix(lh, la, rho);
  return {
    pH: sumOf(m, (h, a) => h > a), pD: sumOf(m, (h, a) => h === a), pA: sumOf(m, (h, a) => h < a),
    pOver25: sumOf(m, (h, a) => h + a > 2.5), pBtts: sumOf(m, (h, a) => h > 0 && a > 0),
  };
}

export function buildMarkets(lh, la, rho = RHO) {
  const m = scoreMatrix(lh, la, rho);
  const P = (f) => sumOf(m, f);
  const sel = (name, prob) => ({ name, prob: +prob.toFixed(4) });
  const pH = P((h, a) => h > a), pD = P((h, a) => h === a), pA = P((h, a) => h < a);
  const out = [];

  out.push({ market: 'Resultado final (1X2)', selections: [sel('Local', pH), sel('Empate', pD), sel('Visitante', pA)] });
  out.push({ market: 'Doble oportunidad', selections: [sel('Local o empate (1X)', pH + pD), sel('Local o visitante (12)', pH + pA), sel('Empate o visitante (X2)', pD + pA)] });
  out.push({ market: 'Empate no acción', selections: [sel('Local', pH / (pH + pA)), sel('Visitante', pA / (pH + pA))] });
  for (const line of [0.5, 1.5, 2.5, 3.5, 4.5]) {
    const o = P((h, a) => h + a > line);
    out.push({ market: `Total de goles ${line}`, selections: [sel(`Más de ${line}`, o), sel(`Menos de ${line}`, 1 - o)] });
  }
  const btts = P((h, a) => h > 0 && a > 0);
  out.push({ market: 'Ambos anotan', selections: [sel('Sí', btts), sel('No', 1 - btts)] });
  out.push({ market: 'Goles del local', selections: [sel('Más de 0.5', P((h) => h > 0)), sel('Más de 1.5', P((h) => h > 1))] });
  out.push({ market: 'Goles del visitante', selections: [sel('Más de 0.5', P((h, a) => a > 0)), sel('Más de 1.5', P((h, a) => a > 1))] });
  out.push({ market: 'Portería a cero', selections: [sel('Local', P((h, a) => a === 0)), sel('Visitante', P((h) => h === 0))] });
  out.push({ market: 'Hándicap (local)', selections: [
    sel('Local -1.5', P((h, a) => h - a >= 2)), sel('Local -0.5', pH),
    sel('Local +0.5', pH + pD), sel('Local +1.5', P((h, a) => h - a >= -1)),
  ] });
  out.push({ market: 'Total de goles par/impar', selections: [sel('Par', P((h, a) => (h + a) % 2 === 0)), sel('Impar', P((h, a) => (h + a) % 2 === 1))] });

  const scores = [];
  for (let h = 0; h <= 5; h++) for (let a = 0; a <= 5; a++) scores.push([`${h}-${a}`, m[h][a]]);
  scores.sort((x, y) => y[1] - x[1]);
  out.push({ market: 'Marcador exacto (top 6)', selections: scores.slice(0, 6).map(([n, p]) => sel(n, p)) });
  return out;
}

// ---------- goles esperados: temporada + forma reciente + bajas ----------
const num = (x) => parseFloat(x);
const W_FORM = 0.3; // peso de los últimos 5 partidos
const PER_ABSENT_OWN = 0.03; // -3 % de goles propios por baja
const PER_ABSENT_OPP = 0.02; // +2 % de goles del rival por baja (defensa debilitada)
const MAX_ABSENT = 4;

function blend(season, form) {
  return Number.isNaN(form) ? season : (1 - W_FORM) * season + W_FORM * form;
}

// absences: { home: n, away: n } (una duda cuenta 0.5)
export function expectedGoals(resp, absences = { home: 0, away: 0 }) {
  const H = resp?.teams?.home, A = resp?.teams?.away;
  const s = (t, k, side) => num(t?.league?.goals?.[k]?.average?.[side]);
  const f = (t, k) => num(t?.last_5?.goals?.[k]?.average);
  const hf = s(H, 'for', 'home'), ha = s(H, 'against', 'home');
  const af = s(A, 'for', 'away'), aa = s(A, 'against', 'away');
  if ([hf, ha, af, aa].some(Number.isNaN)) return null;

  const notes = [];
  const usedForm = ![f(H, 'for'), f(H, 'against'), f(A, 'for'), f(A, 'against')].some(Number.isNaN);
  const hFor = blend(hf, f(H, 'for')), hAg = blend(ha, f(H, 'against'));
  const aFor = blend(af, f(A, 'for')), aAg = blend(aa, f(A, 'against'));
  notes.push(usedForm ? 'Incluye forma de los últimos 5 partidos (30 % de peso).' : 'Sin datos de forma reciente: solo promedios de temporada.');

  let lh = (hFor + aAg) / 2, la = (aFor + hAg) / 2;

  const nh = Math.min(MAX_ABSENT, absences.home), na = Math.min(MAX_ABSENT, absences.away);
  lh *= (1 - PER_ABSENT_OWN * nh) * (1 + PER_ABSENT_OPP * na);
  la *= (1 - PER_ABSENT_OWN * na) * (1 + PER_ABSENT_OPP * nh);
  if (nh || na) notes.push(`Ajuste por bajas/dudas: local ${nh}, visitante ${na} (regla aproximada, no pondera la importancia del jugador).`);

  const clamp = (x) => Math.min(4, Math.max(0.2, x));
  return { lh: clamp(lh), la: clamp(la), notes };
}

// Cuenta ausencias a partir de /injuries: baja = 1, duda = 0.5.
export function countAbsences(list, homeName, awayName) {
  const out = { home: 0, away: 0 };
  for (const i of list) {
    const w = i.status === 'Questionable' ? 0.5 : 1;
    if (i.team === homeName) out.home += w;
    else if (i.team === awayName) out.away += w;
  }
  return out;
}
