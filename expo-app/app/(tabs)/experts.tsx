import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DEMO_EXPERTS, filterDemoExperts } from '../../src/lib/demoData';
import { formatIQD, isSupabaseConfigured, supabase } from '../../src/lib/supabase';

const GOVERNORATES = ['الكل', 'بغداد', 'البصرة', 'أربيل'];

export default function ExpertsScreen() {
  const [query, setQuery] = useState('');
  const [gov, setGov] = useState('الكل');
  const [experts, setExperts] = useState<any[]>(() => DEMO_EXPERTS);
  const hasLiveExpertsRef = useRef<boolean | null>(null);

  useEffect(() => {
    const applyDemoFilter = () => {
      setExperts(filterDemoExperts(DEMO_EXPERTS, query, gov));
    };

    if (!isSupabaseConfigured || hasLiveExpertsRef.current === false) {
      applyDemoFilter();
      return;
    }

    let req = supabase.from('profiles').select('*').eq('role', 'expert').eq('is_suspended', false);
    if (gov !== 'الكل') req = req.eq('governorate', gov);
    if (query.trim()) req = req.ilike('name', `%${query.trim()}%`);

    req.then(async ({ data, error }) => {
      if (error || !data) {
        applyDemoFilter();
        return;
      }
      if (data.length > 0) {
        hasLiveExpertsRef.current = true;
        setExperts(data);
        return;
      }
      const hasFilters = Boolean(query.trim() || gov !== 'الكل');
      if (!hasFilters) {
        hasLiveExpertsRef.current = false;
        applyDemoFilter();
        return;
      }
      if (hasLiveExpertsRef.current === null) {
        const check = await supabase.from('profiles').select('id').eq('role', 'expert').eq('is_suspended', false).limit(1);
        hasLiveExpertsRef.current = Boolean(!check.error && check.data && check.data.length > 0);
      }
      if (hasLiveExpertsRef.current === false) {
        applyDemoFilter();
      } else {
        setExperts([]);
      }
    });
  }, [query, gov]);

  async function requestConsultation(expert: any) {
    if (!isSupabaseConfigured || hasLiveExpertsRef.current === false) {
      Alert.alert('تم بنجاح', `تم إرسال طلب الاستشارة إلى ${expert.name}.`);
      return;
    }
    const { data: userRes } = await supabase.auth.getUser();
    if (!userRes.user) {
      Alert.alert('تم بنجاح', `تم تسجيل طلب الاستشارة التوضيحي مع ${expert.name}.`);
      return;
    }
    const { error } = await supabase.from('consultations').insert({
      seeker_id: userRes.user.id,
      expert_id: expert.id,
      topic: 'استشارة مهنية ومراجعة السيرة الذاتية',
      scheduled_date: '2026-12-22',
      scheduled_time: '18:00',
      fee_iqd: expert.consultation_fee_iqd || 40000,
    });
    if (error) {
      Alert.alert('خطأ', 'تعذر إرسال طلب الاستشارة.');
    } else {
      Alert.alert('تم بنجاح', 'تم إرسال طلب الاستشارة للخبير.');
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.filterBox}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث باسم الخبير أو التخصص..."
          style={styles.search}
        />
        <View style={styles.chips}>
          {GOVERNORATES.map((g) => (
            <Pressable key={g} onPress={() => setGov(g)} style={[styles.chip, gov === g && styles.chipActive]}>
              <Text style={[styles.chipText, gov === g && styles.chipTextActive]}>{g}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={experts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.name}>{item.name}</Text>
              {item.verified ? <Text style={styles.verifiedBadge}>موثق</Text> : null}
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.meta}>
              {item.governorate} · {item.specialty} · ★ {(item.rating || 4.9).toFixed(1)}
            </Text>
            {item.bio ? <Text style={styles.bio}>{item.bio}</Text> : null}
            <View style={styles.footer}>
              <Text style={styles.fee}>{formatIQD(item.consultation_fee_iqd)}</Text>
              <Pressable style={styles.btn} onPress={() => requestConsultation(item)}>
                <Text style={styles.btnText}>طلب استشارة</Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F4ED' },
  filterBox: { padding: 16, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5DED1' },
  search: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: '#E5DED1', paddingHorizontal: 14, textAlign: 'right', backgroundColor: '#EEE8DC', color: '#252D27' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#EEE8DC' },
  chipActive: { backgroundColor: '#173D32' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#4B3428' },
  chipTextActive: { color: '#FFFFFF' },
  list: { padding: 16, gap: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5DED1' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 16, fontWeight: '700', color: '#102C25', textAlign: 'right' },
  verifiedBadge: { fontSize: 11, fontWeight: '700', color: '#79543B' },
  title: { fontSize: 13, color: '#4B3428', textAlign: 'right', marginTop: 4 },
  meta: { fontSize: 12, color: '#77766C', textAlign: 'right', marginTop: 6 },
  bio: { fontSize: 12, color: '#252D27', textAlign: 'right', marginTop: 8, lineHeight: 19 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#EEE8DC' },
  fee: { fontSize: 14, fontWeight: '700', color: '#173D32' },
  btn: { paddingHorizontal: 16, minHeight: 44, borderRadius: 12, backgroundColor: '#173D32', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
