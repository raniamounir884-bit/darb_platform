import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatIQD, supabase } from '../../src/lib/supabase';

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [job, setJob] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    supabase
      .from('jobs')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        if (data) setJob(data);
      });
  }, [id]);

  async function applyJob() {
    const { data: userRes } = await supabase.auth.getUser();
    if (!userRes.user) {
      Alert.alert('تنبيه', 'يرجى تسجيل الدخول أولاً.');
      return;
    }
    const { error } = await supabase.from('applications').insert({
      job_id: job.id,
      applicant_id: userRes.user.id,
      cover_note: 'تقديم عبر تطبيق درب للموبايل',
    });
    if (error) {
      Alert.alert('تنبيه', 'لقد قدمت مسبقاً أو تعذر إرسال الطلب.');
    } else {
      Alert.alert('تم التقديم', 'تم إرسال طلبك بنجاح لصاحب العمل.');
    }
  }

  async function saveJob() {
    const { data: userRes } = await supabase.auth.getUser();
    if (!userRes.user) return;
    await supabase.from('saved_jobs').upsert({ user_id: userRes.user.id, job_id: job.id });
    Alert.alert('تم الحفظ', 'تم حفظ الوظيفة في قائمتك.');
  }

  if (!job) return <SafeAreaView style={styles.container} />;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.company}>{job.company_name}</Text>
        <Text style={styles.title}>{job.title}</Text>
        <Text style={styles.meta}>
          {job.governorate} · {job.work_type}
        </Text>
        <Text style={styles.salary}>
          {formatIQD(job.salary_min_iqd)} – {formatIQD(job.salary_max_iqd)}
        </Text>
        <Text style={styles.desc}>{job.description}</Text>

        <View style={styles.actions}>
          <Pressable style={styles.primaryBtn} onPress={applyJob}>
            <Text style={styles.primaryText}>تقديم الآن</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn} onPress={saveJob}>
            <Text style={styles.secondaryText}>حفظ</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F4ED' },
  scroll: { padding: 20, gap: 12 },
  company: { fontSize: 13, fontWeight: '700', color: '#4B3428', textAlign: 'right' },
  title: { fontSize: 22, fontWeight: '800', color: '#102C25', textAlign: 'right' },
  meta: { fontSize: 13, color: '#77766C', textAlign: 'right' },
  salary: { fontSize: 17, fontWeight: '800', color: '#173D32', textAlign: 'right' },
  desc: { fontSize: 15, lineHeight: 24, color: '#252D27', textAlign: 'right', marginTop: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  primaryBtn: { flex: 2, height: 48, borderRadius: 12, backgroundColor: '#173D32', alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  secondaryBtn: { flex: 1, height: 48, borderRadius: 12, borderWidth: 1, borderColor: '#79543B', backgroundColor: '#EEE8DC', alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#4B3428', fontWeight: '700', fontSize: 15 },
});
