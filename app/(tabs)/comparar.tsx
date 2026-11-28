import { useState } from 'react';
import { ScrollView, Pressable, Text, View, StyleSheet } from 'react-native';
import { teams } from '../../src/data/mock';
import BarCompare from '../../src/components/BarCompare';

function Picker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <View style={s.picker}>
      {teams.map((t) => (
        <Pressable key={t.id} onPress={() => onChange(t.id)} style={[s.chip, value === t.id && s.chipOn]}>
          <Text style={{ color: value === t.id ? '#0b1220' : '#fff' }}>{t.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function Comparar() {
  const [a, setA] = useState('bar');
  const [b, setB] = useState('rma');
  const A = teams.find((t) => t.id === a)!;
  const B = teams.find((t) => t.id === b)!;

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Picker value={a} onChange={setA} />
      <Picker value={b} onChange={setB} />
      <View style={s.card}>
        <Text style={s.title}>{A.name} vs {B.name}</Text>
        <BarCompare label="Goles a favor" a={A.goalsFor} b={B.goalsFor} />
        <BarCompare label="Goles en contra" a={A.goalsAgainst} b={B.goalsAgainst} />
        <BarCompare label="xG/partido" a={A.xG} b={B.xG} />
        <BarCompare label="Tiros/partido" a={A.shotsPerGame} b={B.shotsPerGame} />
        <BarCompare label="Posesión" a={A.possession} b={B.possession} suffix="%" />
        <BarCompare label="Precisión de pase" a={A.passAccuracy} b={B.passAccuracy} suffix="%" />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  picker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#1f2937' },
  chipOn: { backgroundColor: '#22c55e' },
  card: { backgroundColor: '#111a2e', borderRadius: 12, padding: 16 },
  title: { color: '#fff', fontSize: 18, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
});
