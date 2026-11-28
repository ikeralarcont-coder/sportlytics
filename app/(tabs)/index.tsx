import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, SectionList, Text, View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { getFixtures } from '../../src/services/api';
import { Sport, SportEvent } from '../../src/types';

const SPORTS: { id: Sport; label: string }[] = [
  { id: 'football', label: 'Fútbol' },
  { id: 'basketball', label: 'Básquet' },
  { id: 'tennis', label: 'Tenis ATP' },
];

const iso = (d: Date) => d.toLocaleDateString('en-CA'); // YYYY-MM-DD local
const days = Array.from({ length: 8 }, (_, i) => {
  const d = new Date(); d.setDate(d.getDate() + i - 1);
  return { iso: iso(d), label: i === 1 ? 'Hoy' : d.toLocaleDateString('es', { weekday: 'short', day: 'numeric' }) };
});

export default function Partidos() {
  const [sport, setSport] = useState<Sport>('football');
  const [day, setDay] = useState(days[1].iso);
  const [data, setData] = useState<SportEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    setLoading(true); setErr('');
    getFixtures(sport, day).then(setData).catch((e) => { setData([]); setErr(String(e.message)); }).finally(() => setLoading(false));
  }, [sport, day]);

  const sections = useMemo(() => {
    const g: Record<string, SportEvent[]> = {};
    data.forEach((e) => (g[e.league] ??= []).push(e));
    return Object.entries(g).map(([title, d]) => ({ title, data: d.sort((a, b) => a.date.localeCompare(b.date)) }));
  }, [data]);

  return (
    <View style={{ flex: 1 }}>
      <View style={s.row}>
        {SPORTS.map((x) => (
          <Pressable key={x.id} onPress={() => setSport(x.id)} style={[s.chip, sport === x.id && s.on]}>
            <Text style={[s.chipTxt, sport === x.id && { color: '#0b1220' }]}>{x.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.row}>
        {days.map((d) => (
          <Pressable key={d.iso} onPress={() => setDay(d.iso)} style={[s.day, day === d.iso && s.on]}>
            <Text style={[s.chipTxt, { fontSize: 11 }, day === d.iso && { color: '#0b1220' }]}>{d.label}</Text>
          </Pressable>
        ))}
      </View>
      {loading && <ActivityIndicator color="#22c55e" style={{ marginTop: 24 }} />}
      {!!err && <Text style={s.err}>{err}</Text>}
      {!loading && !err && sections.length === 0 && <Text style={s.empty}>Sin partidos ese día.</Text>}
      <SectionList
        sections={sections}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ padding: 16 }}
        renderSectionHeader={({ section }) => <Text style={s.league}>{section.title}</Text>}
        renderItem={({ item: e }) => (
          <Pressable style={s.card} onPress={() => router.push({ pathname: '/partido/[id]', params: { id: e.id, e: JSON.stringify(e) } })}>
            <Text style={s.meta}>
              {new Date(e.date).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })} · {e.status}{e.minute ? ` ${e.minute}'` : ''}
            </Text>
            <View style={s.line}><Text style={s.team}>{e.home.name}</Text><Text style={s.score}>{e.homeScore ?? '-'}</Text></View>
            <View style={s.line}><Text style={s.team}>{e.away.name}</Text><Text style={s.score}>{e.awayScore ?? '-'}</Text></View>
            {!!e.detail && <Text style={s.meta}>{e.detail}</Text>}
          </Pressable>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingTop: 10, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, backgroundColor: '#1f2937' },
  day: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12, backgroundColor: '#1f2937' },
  on: { backgroundColor: '#22c55e' },
  chipTxt: { color: '#fff', fontWeight: '600' },
  league: { color: '#22c55e', fontWeight: '800', marginTop: 12, marginBottom: 6 },
  card: { backgroundColor: '#111a2e', borderRadius: 12, padding: 14, marginBottom: 8 },
  meta: { color: '#9aa4b2', fontSize: 12, marginBottom: 4 },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  team: { color: '#fff', fontSize: 15, flex: 1 },
  score: { color: '#fff', fontWeight: '800', fontSize: 15 },
  err: { color: '#ef4444', padding: 16 },
  empty: { color: '#9aa4b2', padding: 16 },
});
