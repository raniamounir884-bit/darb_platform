import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '../../src/lib/supabase';

type RoleOption = 'job_seeker' | 'expert' | 'employer';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<RoleOption>('job_seeker');
  const [governorate, setGovernorate] = useState('بغداد');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleRegister() {
    setError('');
    setLoading(true);
    const { data, error: signErr } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (signErr || !data.user) {
      setLoading(false);
      setError(signErr?.message || 'تعذر إنشاء الحساب.');
      return;
    }
    const { error: profErr } = await supabase.from('profiles').insert({
      id: data.user.id,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
      governorate,
      verification_status: role === 'job_seeker' ? 'none' : 'pending',
    });
    setLoading(false);
    if (profErr) {
      setError('تم إنشاء الحساب ولكن تعذر حفظ بيانات الملف.');
      return;
    }
    router.replace('/(tabs)');
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.heading}>إنشاء حساب في درب</Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Text style={styles.label}>نوع الحساب</Text>
          <View style={styles.roleRow}>
            {[
              { id: 'job_seeker', label: 'باحث عن عمل' },
              { id: 'expert', label: 'خبير مهني' },
              { id: 'employer', label: 'صاحب عمل' },
            ].map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setRole(item.id as RoleOption)}
                style={[styles.roleChip, role === item.id && styles.roleChipActive]}
              >
                <Text style={[styles.roleChipText, role === item.id && styles.roleChipTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>الاسم الكامل</Text>
          <TextInput value={name} onChangeText={setName} placeholder="أحمد البياتي" style={styles.input} />

          <Text style={styles.label}>المحافظة</Text>
          <TextInput value={governorate} onChangeText={setGovernorate} placeholder="بغداد" style={styles.input} />

          <Text style={styles.label}>البريد الإلكتروني</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="name@example.iq"
            style={styles.input}
          />

          <Text style={styles.label}>كلمة المرور</Text>
          <TextInput value={password} onChangeText={setPassword} secureTextEntry style={styles.input} />

          <Pressable style={styles.primaryBtn} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryBtnText}>إنشاء الحساب</Text>}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F4ED' },
  scroll: { padding: 20, justifyContent: 'center', flexGrow: 1 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 22, borderWidth: 1, borderColor: '#E5DED1' },
  heading: { fontSize: 22, fontWeight: '800', color: '#102C25', textAlign: 'right', marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '600', color: '#4B3428', textAlign: 'right', marginBottom: 6 },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  roleChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5DED1',
    backgroundColor: '#EEE8DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleChipActive: { borderColor: '#173D32', backgroundColor: '#173D32' },
  roleChipText: { fontSize: 12, fontWeight: '600', color: '#4B3428' },
  roleChipTextActive: { color: '#FFFFFF' },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E5DED1',
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
    textAlign: 'right',
    backgroundColor: '#EEE8DC',
    color: '#252D27',
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#173D32',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  error: { color: '#4B3428', backgroundColor: '#EEE8DC', padding: 10, borderRadius: 10, marginBottom: 12, textAlign: 'right' },
});
