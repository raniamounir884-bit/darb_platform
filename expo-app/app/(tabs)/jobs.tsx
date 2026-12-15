import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DEMO_JOBS, filterDemoJobs } from '../../src/lib/demoData';
import { formatIQD, isSupabaseConfigured, supabase } from '../../src/lib/supabase';

const GOVERNORATES = ['الكل', 'بغداد', 'البصرة', 'أربيل', 'الموصل', 'ذي قار'];

export default function JobsScreen() {
  const [query, setQuery] = useState('');
  const [gov, setGov] = useState('الكل');
  const [jobs, setJobs] = useState<any[]>(() => DEMO_JOBS);
  const hasLiveJobsRef = useRef<boolean | null>(null);

  useEffect(() => {
    const applyDemoFilter = () => {
      setJobs(filterDemoJobs(DEMO_JOBS, query, gov));
    };

    if (!isSupabaseConfigured || hasLiveJobsRef.current === false) {
      applyDemoFilter();
      return;
    }

    let req = supabase.from('jobs').select('*').eq('status', 'active').order('created_at', { ascending: false });
    if (gov !== 'الكل') req = req.eq('governorate', gov);
    if (query.trim()) req = req.ilike('title', `%${query.trim()}%`);

    req.then(async ({ data, error }) => {
      if (error || !data) {
        applyDemoFilter();
        return;
      }
      if (data.length > 0) {
        hasLiveJobsRef.current = true;
        setJobs(data);
        return;
      }
      const hasFilters = Boolean(query.trim() || gov !== 'الكل');
      if (!hasFilters) {
        hasLiveJobsRef.current = false;
        applyDemoFilter();
        return;
      }
      if (hasLiveJobsRef.current === null) {
        const check = await supabase.from('jobs').select('id').eq('status', 'active').limit(1);
        hasLiveJobsRef.current = Boolean(!check.error && check.data && check.data.length > 0);
      }
      if (hasLiveJobsRef.current === false) {
        applyDemoFilter();
      } else {
        setJobs([]);
      }
    });
  }, [query, gov]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.filterBox}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث عن وظيفة..."
          style={styles.search}
        />
        <View style={styles.chips}>
          {GOVERNORATES.map((g) => (
            <Pressable
              key={g}
              onPress={() => setGov(g)}
              style={[styles.chip, gov === g && styles.chipActive]}
            >
              <Text style={[styles.chipText, gov === g && styles.chipTextActive]}>{g}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={jobs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => router.push(`/job/${item.id}`)}>
            <Text style={styles.company}>{item.company_name}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.meta}>
              {item.governorate} · {item.work_type}
            </Text>
            <Text style={styles.salary}>
              {formatIQD(item.salary_min_iqd)} – {formatIQD(item.salary_max_iqd)}
            </Text>
          </Pressable>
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
  company: { fontSize: 12, fontWeight: '600', color: '#4B3428', textAlign: 'right' },
  title: { fontSize: 16, fontWeight: '700', color: '#102C25', textAlign: 'right', marginTop: 4 },
  meta: { fontSize: 12, color: '#77766C', textAlign: 'right', marginTop: 6 },
  salary: { fontSize: 14, fontWeight: '700', color: '#173D32', textAlign: 'right', marginTop: 8 },
});
