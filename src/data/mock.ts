export type TeamStats = {
  id: string;
  name: string;
  form: ('W' | 'D' | 'L')[];
  goalsFor: number;
  goalsAgainst: number;
  xG: number;
  shotsPerGame: number;
  possession: number; // %
  passAccuracy: number; // %
};

export type Match = {
  id: string;
  date: string;
  home: string; // team id
  away: string;
  homeScore: number | null;
  awayScore: number | null;
  status: 'FT' | 'NS';
  stats?: {
    possession: [number, number];
    shots: [number, number];
    shotsOnTarget: [number, number];
    xG: [number, number];
    corners: [number, number];
  };
  events?: { minute: number; team: 'home' | 'away'; type: 'Gol' | 'Amarilla' | 'Roja'; player: string }[];
};

export const teams: TeamStats[] = [
  { id: 'bar', name: 'Barcelona', form: ['W', 'W', 'D', 'W', 'W'], goalsFor: 38, goalsAgainst: 14, xG: 2.1, shotsPerGame: 16.2, possession: 64, passAccuracy: 89 },
  { id: 'rma', name: 'Real Madrid', form: ['W', 'L', 'W', 'W', 'D'], goalsFor: 35, goalsAgainst: 12, xG: 2.0, shotsPerGame: 15.1, possession: 59, passAccuracy: 88 },
  { id: 'atm', name: 'Atlético', form: ['D', 'W', 'W', 'L', 'W'], goalsFor: 28, goalsAgainst: 13, xG: 1.6, shotsPerGame: 12.4, possession: 51, passAccuracy: 82 },
  { id: 'sev', name: 'Sevilla', form: ['L', 'D', 'L', 'W', 'D'], goalsFor: 19, goalsAgainst: 24, xG: 1.2, shotsPerGame: 10.8, possession: 48, passAccuracy: 79 },
];

export const matches: Match[] = [
  {
    id: '1', date: '2026-11-22', home: 'bar', away: 'rma', homeScore: 2, awayScore: 1, status: 'FT',
    stats: { possession: [62, 38], shots: [17, 11], shotsOnTarget: [7, 4], xG: [2.3, 1.1], corners: [8, 4] },
    events: [
      { minute: 14, team: 'home', type: 'Gol', player: 'Jugador A' },
      { minute: 38, team: 'away', type: 'Gol', player: 'Jugador B' },
      { minute: 55, team: 'home', type: 'Amarilla', player: 'Jugador C' },
      { minute: 79, team: 'home', type: 'Gol', player: 'Jugador D' },
    ],
  },
  {
    id: '2', date: '2026-11-23', home: 'atm', away: 'sev', homeScore: 1, awayScore: 1, status: 'FT',
    stats: { possession: [54, 46], shots: [12, 9], shotsOnTarget: [4, 3], xG: [1.4, 0.9], corners: [5, 3] },
    events: [
      { minute: 22, team: 'home', type: 'Gol', player: 'Jugador E' },
      { minute: 67, team: 'away', type: 'Gol', player: 'Jugador F' },
    ],
  },
  { id: '3', date: '2026-12-02', home: 'rma', away: 'atm', homeScore: null, awayScore: null, status: 'NS' },
];

export const teamById = (id: string) => teams.find((t) => t.id === id)!;
