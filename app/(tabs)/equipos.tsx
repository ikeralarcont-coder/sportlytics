import { FlatList, Text, View, StyleSheet } from 'react-native';
import { teams } from '../../src/data/mock';

const color = { W: '#22c55e', D: '#eab308', L: '#ef4444' } as const;

export default function Equipos() {
  return (
    <FlatList
      data={teams}
      keyExtractor={(t) => t.id}
      contentContainerStyle={{ padding: 16 }}
      renderItem={({ item: t }) => (
        <View style={s.card}>
          <Text style={s.name}>{t.name}</Text>
          <View style={s.form}>
            {t.form.map((r, i) => (
              <View key={i} style={[s.dot, { backgroundColor: color[r] }]}><Text style={s.dotTxt}>{r}</Text></View>
            ))}
          </View>
          <Text style={s.stat}>GF {t.goalsFor} · GC {t.goalsAgainst} · xG/partido {t.xG}</Text>
          <Text style={s.stat}>Tiros/partido {t.shotsPerGame} · Posesión {t.possession}% · Pases {t.passAccuracy}%</Text>
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#111a2e', borderRadius: 12, padding: 16, marginBottom: 12 },
  name: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  form: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  dot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dotTxt: { color: '#0b1220', fontWeight: '800', fontSize: 12 },
  stat: { color: '#9aa4b2', marginTop: 2 },
});
