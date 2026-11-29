export type Sport = 'football' | 'basketball' | 'tennis';

export type SportEvent = {
  id: string;
  sport: Sport;
  ref: string;
  league: string;
  country: string;
  date: string;
  status: string; // NS, FT, LIVE, 1H, HT, 2H, Q1...
  minute: number | null;
  home: { id: number | string; name: string };
  away: { id: number | string; name: string };
  homeScore: number | null;
  awayScore: number | null;
  detail?: string;
};

export type Injury = { player: string; team: string; status: string; reason: string };
export type NewsItem = { entity: string; title: string; link: string; source: string; published: string };

export type Market = { market: string; selections: { name: string; prob: number }[] };
export type Prediction = {
  expectedGoals: { home: number; away: number };
  markets: Market[];
  reference: { home: string; draw: string; away: string; advice: string } | null;
};
