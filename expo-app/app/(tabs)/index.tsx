import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { DEMO_JOBS } from '../../src/lib/demoData';
import { formatIQD, isSupabaseConfigured, supabase } from '../../src/lib/supabase';

interface JobRow {
  id: string;
  title: string;
  company_name: string;
  governorate: string;
  work_type: string;
  salary_min_iqd: number;
  salary_max_iqd: number;
}

export default function HomeScreen() {
  const [jobs, setJobs] = useState<JobRow[]>(() => DEMO_JOBS.slice(0, 6));

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase
      .from('jobs')
      .select('id, title, company_name, governorate, work_type, salary_min_iqd, salary_max_iqd')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(6)
      .then(({ data, error }) => {
        if (!error && data && data.length > 0) {
          setJobs(data);
        }
      });
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={jobs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.hero}>
            <Text style={styles.kicker}>منصة درب المهنية · العراق</Text>
            <Text style={styles.title}>ارسم مسارك المهني بثقة بين كبرى الشركات وخبراء العراق</Text>
            <View style={styles.actionsRow}>
              <Pressable style={styles.primaryBtn} onPress={() => router.push('/(tabs)/jobs')}>
                <Text style={styles.primaryBtnText}>تصفح الوظائف</Text>
              </Pressable>
              <Pressable style={styles.secondaryBtn} onPress={() => router.push('/(auth)/login')}>
                <Text style={styles.secondaryBtnText}>تسجيل الدخول</Text>
              </Pressable>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => router.push(`/job/${item.id}`)}>
            <Text style={styles.company}>{item.company_name}</Text>
            <Text style={styles.jobTitle}>{item.title}</Text>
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
  list: { padding: 16, gap: 12 },
  hero: { backgroundColor: '#102C25', borderRadius: 20, padding: 20, marginBottom: 8 },
  kicker: { color: '#B69A68', fontSize: 12, fontWeight: '700', textAlign: 'right' },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', textAlign: 'right', marginTop: 8, lineHeight: 32 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  primaryBtn: { flex: 1, height: 46, borderRadius: 12, backgroundColor: '#173D32', alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  secondaryBtn: { flex: 1, height: 46, borderRadius: 12, backgroundColor: '#79543B', alignItems: 'center', justifyContent: 'center' },
  secondaryBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5DED1' },
  company: { fontSize: 12, fontWeight: '600', color: '#4B3428', textAlign: 'right' },
  jobTitle: { fontSize: 16, fontWeight: '700', color: '#102C25', textAlign: 'right', marginTop: 4 },
  meta: { fontSize: 12, color: '#77766C', textAlign: 'right', marginTop: 6 },
  salary: { fontSize: 14, fontWeight: '700', color: '#173D32', textAlign: 'right', marginTop: 10 },
});
