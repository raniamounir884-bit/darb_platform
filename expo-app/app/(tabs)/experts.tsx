import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { formatIQD, supabase } from '../../src/lib/supabase';

export default function ExpertsScreen() {
  const [experts, setExperts] = useState<any[]>([]);

  useEffect(() => {
    supabase
      .from('profiles')
      .select('*')
      .eq('role', 'expert')
      .eq('is_suspended', false)
      .then(({ data }) => {
        if (data) setExperts(data);
      });
  }, []);

  async function requestConsultation(expert: any) {
    const { data: userRes } = await supabase.auth.getUser();
    if (!userRes.user) {
      Alert.alert('تنبيه', 'يرجى تسجيل الدخول لطلب استشارة.');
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
      <FlatList
        data={experts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.meta}>
              {item.governorate} · {item.specialty}
            </Text>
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
  list: { padding: 16, gap: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5DED1' },
  name: { fontSize: 16, fontWeight: '700', color: '#102C25', textAlign: 'right' },
  title: { fontSize: 13, color: '#4B3428', textAlign: 'right', marginTop: 4 },
  meta: { fontSize: 12, color: '#77766C', textAlign: 'right', marginTop: 6 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#EEE8DC' },
  fee: { fontSize: 14, fontWeight: '700', color: '#173D32' },
  btn: { paddingHorizontal: 16, minHeight: 44, borderRadius: 12, backgroundColor: '#173D32', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
