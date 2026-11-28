import { View, Text, StyleSheet } from 'react-native';

type Props = { label: string; a: number; b: number; suffix?: string };

export default function BarCompare({ label, a, b, suffix = '' }: Props) {
  const total = a + b || 1;
  return (
    <View style={s.wrap}>
      <View style={s.row}>
        <Text style={s.val}>{a}{suffix}</Text>
        <Text style={s.label}>{label}</Text>
        <Text style={s.val}>{b}{suffix}</Text>
      </View>
      <View style={s.track}>
        <View style={[s.barA, { flex: a / total }]} />
        <View style={[s.barB, { flex: b / total }]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginVertical: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  val: { color: '#fff', fontWeight: '700' },
  label: { color: '#9aa4b2' },
  track: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: '#1f2937' },
  barA: { backgroundColor: '#22c55e' },
  barB: { backgroundColor: '#3b82f6' },
});
