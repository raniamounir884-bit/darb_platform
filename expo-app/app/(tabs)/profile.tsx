import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../../src/lib/supabase';

export default function ProfileScreen() {
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single()
        .then(({ data: prof }) => {
          if (prof) setProfile(prof);
        });
    });
  }, []);

  async function uploadCv() {
    if (!profile) return;
    const pick = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' });
    if (pick.canceled || !pick.assets[0]) return;
    const asset = pick.assets[0];
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    const path = `${profile.id}/${Date.now()}_${asset.name}`;
    const { error } = await supabase.storage.from('cvs').upload(path, blob, { upsert: true });
    if (error) {
      Alert.alert('خطأ', 'تعذر رفع السيرة الذاتية.');
      return;
    }
    await supabase.from('profiles').update({ cv_storage_path: path, cv_filename: asset.name }).eq('id', profile.id);
    setProfile({ ...profile, cv_storage_path: path, cv_filename: asset.name });
    Alert.alert('تم الحفظ', 'تم رفع السيرة الذاتية بنجاح.');
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace('/(auth)/login');
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.name}>يرجى تسجيل الدخول لإدارة ملفك</Text>
          <Pressable style={styles.btn} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.btnText}>تسجيل الدخول</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.name}>{profile.name}</Text>
        <Text style={styles.meta}>
          {profile.governorate} · {profile.email}
        </Text>
        <Text style={styles.cvLabel}>
          السيرة الذاتية: {profile.cv_filename || 'لم يتم رفع ملف بعد'}
        </Text>
        <Pressable style={styles.btn} onPress={uploadCv}>
          <Text style={styles.btnText}>رفع السيرة الذاتية (PDF)</Text>
        </Pressable>
        <Pressable style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>تسجيل الخروج</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F4ED', padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#E5DED1', gap: 12 },
  name: { fontSize: 20, fontWeight: '800', color: '#102C25', textAlign: 'right' },
  meta: { fontSize: 13, color: '#77766C', textAlign: 'right' },
  cvLabel: { fontSize: 13, color: '#173D32', textAlign: 'right', fontWeight: '600' },
  btn: { height: 48, borderRadius: 12, backgroundColor: '#173D32', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
  logoutBtn: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: '#79543B', backgroundColor: '#EEE8DC', alignItems: 'center', justifyContent: 'center' },
  logoutText: { color: '#4B3428', fontWeight: '600' },
});
