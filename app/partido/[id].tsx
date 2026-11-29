import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { getInjuries, getNews, getPrediction } from '../../src/services/api';
import { Injury, NewsItem, Prediction, SportEvent } from '../../src/types';

export default function Detalle() {
  const { e } = useLocalSearchParams<{ e: string }>();
  const ev: SportEvent = JSON.parse(e);
  const [inj, setInj] = useState<Injury[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [pred, setPred] = useState<Prediction | null>(null);
  const [predErr, setPredErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const jobs: Promise<unknown>[] = [
      getNews(ev.sport, [ev.home.name, ev.away.name]).then(setNews).catch(() => {}),
    ];
    if (ev.sport === 'football') {
      jobs.push(getInjuries(ev.ref).then(setInj).catch(() => {}));
      jobs.push(getPrediction(ev.ref).then(setPred).catch((x) => setPredErr(String(x.message))));
    }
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

      {ev.sport === 'football' && (
        <View style={s.card}>
          <Text style={s.h}>Probabilidades estimadas</Text>
          {!!predErr && <Text style={s.muted}>{predErr}</Text>}
          {pred && (
            <>
              <Text style={s.muted}>Goles esperados: {ev.home.name} {pred.expectedGoals.home} · {ev.away.name} {pred.expectedGoals.away}</Text>
              {pred.notes.map((n, i) => <Text key={i} style={s.muted}>• {n}</Text>)}
              {pred.reference && <Text style={s.muted}>Referencia API-Football: {pred.reference.home} / {pred.reference.draw} / {pred.reference.away}</Text>}
              {pred.markets.map((m) => (
                <View key={m.market} style={{ marginTop: 12 }}>
                  <Text style={s.mk}>{m.market}</Text>
                  {m.selections.map((x) => (
                    <View key={x.name} style={s.sel}>
                      <Text style={s.item}>{x.name}</Text>
                      <Text style={s.item}>{(x.prob * 100).toFixed(1)}% · cuota justa {(1 / x.prob).toFixed(2)}</Text>
                    </View>
                  ))}
                </View>
              ))}
              <Text style={[s.muted, { marginTop: 12 }]}>Estimación estadística (Poisson con corrección de marcadores bajos). No garantiza resultados.</Text>
            </>
          )}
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
  mk: { color: '#22c55e', fontWeight: '700', marginBottom: 2 },
  sel: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 1 },
  muted: { color: '#9aa4b2', fontSize: 12, textAlign: 'left' },
});
