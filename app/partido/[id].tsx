import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { getInjuries, getNews } from '../../src/services/api';
import { Injury, NewsItem, SportEvent } from '../../src/types';

export default function Detalle() {
  const { e } = useLocalSearchParams<{ e: string }>();
  const ev: SportEvent = JSON.parse(e);
  const [inj, setInj] = useState<Injury[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const jobs: Promise<unknown>[] = [
      getNews(ev.sport, [ev.home.name, ev.away.name]).then(setNews).catch(() => {}),
    ];
    if (ev.sport === 'football') jobs.push(getInjuries(ev.ref).then(setInj).catch(() => {}));
    Promise.all(jobs).finally(() => setLoading(false));
  }, [ev.id]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={s.league}>{ev.league}</Text>
      <Text style={s.title}>{ev.home.name} {ev.homeScore ?? '-'} : {ev.awayScore ?? '-'} {ev.away.name}</Text>
      {!!ev.detail && <Text style={s.muted}>{ev.detail}</Text>}
      {loading && <ActivityIndicator color="#22c55e" style={{ marginTop: 20 }} />}

      {ev.sport === 'football' && (
        <View style={s.card}>
          <Text style={s.h}>Bajas y dudas (oficial)</Text>
          {inj.length === 0 && !loading && <Text style={s.muted}>Sin reportes para este partido.</Text>}
          {inj.map((i, k) => (
            <Text key={k} style={s.item}>
              {i.status === 'Questionable' ? '⚠️ Duda' : '❌ Baja'} · {i.player} ({i.team}) — {i.reason}
            </Text>
          ))}
        </View>
      )}

      <View style={s.card}>
        <Text style={s.h}>Noticias que pueden afectar el partido</Text>
        {news.length === 0 && !loading && <Text style={s.muted}>Sin noticias de lesiones/dudas en las últimas 72 h.</Text>}
        {news.map((n, k) => (
          <Pressable key={k} onPress={() => Linking.openURL(n.link)} style={{ paddingVertical: 6 }}>
            <Text style={s.item}>{n.title}</Text>
            <Text style={s.muted}>{n.source} · {n.entity}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  league: { color: '#22c55e', textAlign: 'center', fontWeight: '700' },
  title: { color: '#fff', fontSize: 20, fontWeight: '800', marginVertical: 10, textAlign: 'center' },
  card: { backgroundColor: '#111a2e', borderRadius: 12, padding: 14, marginTop: 14 },
  h: { color: '#fff', fontWeight: '800', marginBottom: 8 },
  item: { color: '#e5e7eb' },
  muted: { color: '#9aa4b2', fontSize: 12, textAlign: 'left' },
});
