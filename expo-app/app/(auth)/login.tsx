import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '../../src/lib/supabase';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    setError('');
    setLoading(true);
    const { error: authErr } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (authErr) {
      setError('بيانات الدخول غير صحيحة.');
      return;
    }
    router.replace('/(tabs)');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.brand}>درب · DARB</Text>
        <Text style={styles.heading}>تسجيل الدخول</Text>
        <Text style={styles.sub}>ادخل إلى مسارك المهني في العراق</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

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
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="••••••••"
          style={styles.input}
        />

        <Pressable style={styles.primaryBtn} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryBtnText}>دخول</Text>}
        </Pressable>

        <Pressable style={styles.linkBtn} onPress={() => router.push('/(auth)/register')}>
          <Text style={styles.linkText}>ليس لديك حساب؟ أنشئ حساباً جديداً</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F4ED', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: '#E5DED1' },
  brand: { fontSize: 14, fontWeight: '800', color: '#B69A68', textAlign: 'right', marginBottom: 8 },
  heading: { fontSize: 24, fontWeight: '800', color: '#102C25', textAlign: 'right' },
  sub: { fontSize: 13, color: '#77766C', textAlign: 'right', marginBottom: 20, marginTop: 4 },
  label: { fontSize: 13, fontWeight: '600', color: '#4B3428', textAlign: 'right', marginBottom: 6 },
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
  linkBtn: { marginTop: 16, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  linkText: { color: '#79543B', fontSize: 13, fontWeight: '600' },
  error: { color: '#4B3428', backgroundColor: '#EEE8DC', padding: 10, borderRadius: 10, marginBottom: 12, textAlign: 'right' },
});
