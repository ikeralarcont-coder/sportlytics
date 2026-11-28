// IDs de API-Sports. Verifícalos con GET /leagues?search=... (no gasta mucho) antes de producción.
export const FOOTBALL_LEAGUES = {
  // Europa
  39: 'Premier League', 140: 'La Liga', 135: 'Serie A', 78: 'Bundesliga', 61: 'Ligue 1',
  94: 'Primeira Liga', 88: 'Eredivisie', 2: 'UEFA Champions League', 3: 'UEFA Europa League',
  // Latinoamérica
  128: 'Liga Profesional Argentina', 71: 'Brasileirão Série A', 239: 'Primera A Colombia',
  242: 'LigaPro Ecuador', 265: 'Primera División Chile', 281: 'Liga 1 Perú', 268: 'Primera División Uruguay',
  262: 'Liga MX', 13: 'Copa Libertadores', 11: 'Copa Sudamericana',
};

export const BASKETBALL_LEAGUES = {
  12: 'NBA', 120: 'EuroLeague', 117: 'Liga ACB',
};

export const NEWS_KEYWORDS = new RegExp(
  [
    'lesi[oó]n', 'lesionad', 'duda', 'baja', 'descartad', 'sancionad', 'suspendid', 'molestia', 'tocado', 'recuper', 'fatiga',
    'injur', 'doubt', 'questionable', 'sidelined', 'ruled out', 'suspension', 'fitness', 'knock', 'withdraw', 'retira',
  ].join('|'),
  'i'
);
