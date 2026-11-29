// Modelo de Poisson para fútbol: de goles esperados de cada equipo a probabilidades de mercados.
const MAX = 10;

function pois(l, k) {
  let p = Math.exp(-l);
  for (let i = 1; i <= k; i++) p *= l / i;
  return p;
}

export function buildMarkets(lh, la) {
  const m = [];
  for (let h = 0; h <= MAX; h++) {
    m[h] = [];
    for (let a = 0; a <= MAX; a++) m[h][a] = pois(lh, h) * pois(la, a);
  }
  const sum = (f) => {
    let s = 0;
    for (let h = 0; h <= MAX; h++) for (let a = 0; a <= MAX; a++) if (f(h, a)) s += m[h][a];
    return s;
  };
  const total = sum(() => true); // normaliza la cola truncada
  const P = (f) => sum(f) / total;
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
  for (let h = 0; h <= 5; h++) for (let a = 0; a <= 5; a++) scores.push([`${h}-${a}`, m[h][a] / total]);
  scores.sort((x, y) => y[1] - x[1]);
  out.push({ market: 'Marcador exacto (top 6)', selections: scores.slice(0, 6).map(([n, p]) => sel(n, p)) });

  return out;
}

// Extrae goles a favor/en contra por equipo de la respuesta de /predictions de API-Football.
export function expectedGoals(resp) {
  const g = (t, k, s) => parseFloat(t?.league?.goals?.[k]?.average?.[s]);
  const H = resp?.teams?.home, A = resp?.teams?.away;
  const hf = g(H, 'for', 'home'), ha = g(H, 'against', 'home');
  const af = g(A, 'for', 'away'), aa = g(A, 'against', 'away');
  if ([hf, ha, af, aa].some(Number.isNaN)) return null;
  const clamp = (x) => Math.min(4, Math.max(0.2, x));
  return { lh: clamp((hf + aa) / 2), la: clamp((af + ha) / 2) };
}
