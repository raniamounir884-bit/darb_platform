import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DEMO_EXPERTS, filterDemoExperts } from '../../src/lib/demoData';
import { formatIQD, isSupabaseConfigured, supabase } from '../../src/lib/supabase';

const GOVERNORATES = ['الكل', 'بغداد', 'البصرة', 'أربيل'];
const MAX_FREE_CONSULTATIONS = 4;
const FREE_QUOTA_STORAGE_KEY = 'darb_expo_free_consults';

export default function ExpertsScreen() {
  const [query, setQuery] = useState('');
  const [gov, setGov] = useState('الكل');
  const [experts, setExperts] = useState<any[]>(() => DEMO_EXPERTS);
  const [freeUsed, setFreeUsed] = useState(0);
  const hasLiveExpertsRef = useRef<boolean | null>(null);

  const freeRemaining = Math.max(0, MAX_FREE_CONSULTATIONS - freeUsed);
  const hasExhaustedFree = freeRemaining === 0;

  async function persistFreeUsed(nextCount: number) {
    const clamped = Math.max(0, Math.min(MAX_FREE_CONSULTATIONS, nextCount));
    setFreeUsed(clamped);
    try {
      await AsyncStorage.setItem(FREE_QUOTA_STORAGE_KEY, String(clamped));
    } catch {
      // ignore storage error
    }
  }

  useEffect(() => {
    AsyncStorage.getItem(FREE_QUOTA_STORAGE_KEY)
      .then((val) => {
        const parsed = Number(val || '0');
        if (Number.isFinite(parsed) && parsed >= 0) {
          setFreeUsed(Math.min(MAX_FREE_CONSULTATIONS, parsed));
        }
      })
      .catch(() => {
        // ignore
      });

    if (isSupabaseConfigured) {
      supabase.auth.getUser().then(({ data }) => {
        if (!data.user) return;
        supabase
          .from('consultations')
          .select('id', { count: 'exact', head: true })
          .eq('seeker_id', data.user.id)
          .eq('fee_iqd', 0)
          .neq('status', 'cancelled')
          .then(({ count, error }) => {
            if (!error && typeof count === 'number') {
              void persistFreeUsed(count);
            }
          });
      });
    }
  }, []);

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

  async function processRequest(expert: any, mode: 'consultation' | 'paid_consultation' | 'course') {
    const isCourse = mode === 'course';
    const isPaidConsult = mode === 'paid_consultation';
    const fee = isCourse || isPaidConsult ? expert.consultation_fee_iqd || 40000 : 0;

    if (!isSupabaseConfigured || hasLiveExpertsRef.current === false) {
      if (!isCourse && !isPaidConsult) {
        await persistFreeUsed(freeUsed + 1);
      }
      const nextRem = !isCourse && !isPaidConsult ? Math.max(0, MAX_FREE_CONSULTATIONS - (freeUsed + 1)) : freeRemaining;
      Alert.alert(
        'تم بنجاح',
        isCourse
          ? `تم إرسال طلب التسجيل في الكورس مع ${expert.name} (${formatIQD(fee)}).`
          : isPaidConsult
            ? `تم حجز الاستشارة المدفوعة مع ${expert.name} (${formatIQD(fee)}).`
            : nextRem === 0
              ? `تم حجز الاستشارة المجانية الرابعة والأخيرة مع ${expert.name}. الاستشارات القادمة ستكون مدفوعة أو عبر التسجيل في كورس.`
              : `تم حجز الاستشارة المجانية مع ${expert.name} (متبقي ${nextRem} من ${MAX_FREE_CONSULTATIONS} مجانية).`
      );
      return;
    }

    const { data: userRes } = await supabase.auth.getUser();
    if (!userRes.user) {
      if (!isCourse && !isPaidConsult) {
        await persistFreeUsed(freeUsed + 1);
      }
      Alert.alert(
        'تم بنجاح',
        isCourse
          ? `تم تسجيل طلب الالتحاق بالكورس مع ${expert.name} (${formatIQD(fee)}).`
          : isPaidConsult
            ? `تم تسجيل طلب الاستشارة المدفوعة مع ${expert.name} (${formatIQD(fee)}).`
            : `تم تسجيل طلب الاستشارة المجانية مع ${expert.name}.`
      );
      return;
    }

    const { error } = await supabase.from('consultations').insert({
      seeker_id: userRes.user.id,
      expert_id: expert.id,
      topic: isCourse
        ? `التسجيل في كورس: ${expert.specialty}`
        : isPaidConsult
          ? 'استشارة مهنية مدفوعة ومراجعة السيرة الذاتية'
          : 'استشارة مجانية للطلبة ومراجعة السيرة الذاتية',
      scheduled_date: '2026-12-22',
      scheduled_time: '18:00',
      fee_iqd: fee,
    });

    if (error) {
      Alert.alert('خطأ', 'تعذر إرسال الطلب.');
    } else {
      if (!isCourse && !isPaidConsult) {
        await persistFreeUsed(freeUsed + 1);
      }
      Alert.alert(
        'تم بنجاح',
        isCourse
          ? 'تم إرسال طلب التسجيل في الكورس للخبير.'
          : isPaidConsult
            ? `تم إرسال طلب الاستشارة المدفوعة للخبير (${formatIQD(fee)}).`
            : 'تم إرسال طلب الاستشارة المجانية للخبير.'
      );
    }
  }

  function submitExpertRequest(expert: any, mode: 'consultation' | 'course') {
    if (mode === 'course') {
      void processRequest(expert, 'course');
      return;
    }

    if (hasExhaustedFree) {
      const consultFee = expert.consultation_fee_iqd || 40000;
      Alert.alert(
        'انتهى الرصيد المجاني (4 / 4)',
        `لقد استهلكت 4 استشارات مجانية. للمتابعة مع ${expert.name} يجب الدفع مقابل الاستشارة (${formatIQD(consultFee)}) أو التسجيل في الكورس التدريبي.`,
        [
          { text: 'إلغاء', style: 'cancel' },
          { text: 'تسجيل في الكورس', onPress: () => void processRequest(expert, 'course') },
          { text: `دفع الاستشارة (${formatIQD(consultFee)})`, onPress: () => void processRequest(expert, 'paid_consultation') },
        ]
      );
      return;
    }

    void processRequest(expert, 'consultation');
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
        <View style={[styles.quotaBanner, hasExhaustedFree && styles.quotaBannerExhausted]}>
          <Text style={[styles.quotaText, hasExhaustedFree && styles.quotaTextExhausted]}>
            {hasExhaustedFree
              ? 'استهلكت جميع الاستشارات المجانية (4 / 4) — يتطلب الحجز الآن الدفع أو التسجيل في كورس'
              : `رصيد الاستشارات المجانية: متبقي ${freeRemaining} من أصل ${MAX_FREE_CONSULTATIONS} استشارات`}
          </Text>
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
            <View style={styles.pricingStrip}>
              {hasExhaustedFree ? (
                <Text style={styles.paidConsult}>
                  الاستشارة: {formatIQD(item.consultation_fee_iqd)}
                </Text>
              ) : (
                <Text style={styles.freeConsult}>
                  الاستشارة: مجاناً ({freeRemaining}/4)
                </Text>
              )}
              <Text style={styles.fee}>رسوم الكورس: {formatIQD(item.consultation_fee_iqd)}</Text>
            </View>
            <View style={styles.footer}>
              <Pressable style={styles.btn} onPress={() => submitExpertRequest(item, 'course')}>
                <Text style={styles.btnText}>تسجيل في الكورس</Text>
              </Pressable>
              <Pressable
                style={[styles.btnSecondary, hasExhaustedFree && styles.btnPaidConsult]}
                onPress={() => submitExpertRequest(item, 'consultation')}
              >
                <Text style={styles.btnText}>
                  {hasExhaustedFree ? `استشارة مدفوعة (${formatIQD(item.consultation_fee_iqd)})` : 'طلب استشارة مجانية'}
                </Text>
              </Pressable>
              <Pressable
                style={styles.btnOutline}
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/messages',
                    params: { partnerId: item.id, partnerName: item.name, partnerTitle: item.title },
                  })
                }
              >
                <Text style={styles.btnOutlineText}>مراسلة</Text>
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
  quotaBanner: { marginTop: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#EEE8DC', borderWidth: 1, borderColor: '#E5DED1' },
  quotaBannerExhausted: { backgroundColor: '#F6ECE4', borderColor: '#79543B' },
  quotaText: { fontSize: 11, fontWeight: '700', color: '#173D32', textAlign: 'right' },
  quotaTextExhausted: { color: '#4B3428' },
  list: { padding: 16, gap: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5DED1' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 16, fontWeight: '700', color: '#102C25', textAlign: 'right' },
  verifiedBadge: { fontSize: 11, fontWeight: '700', color: '#79543B' },
  title: { fontSize: 13, color: '#4B3428', textAlign: 'right', marginTop: 4 },
  meta: { fontSize: 12, color: '#77766C', textAlign: 'right', marginTop: 6 },
  bio: { fontSize: 12, color: '#252D27', textAlign: 'right', marginTop: 8, lineHeight: 19 },
  pricingStrip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#EEE8DC', gap: 8 },
  freeConsult: { fontSize: 12, fontWeight: '700', color: '#687C5B' },
  paidConsult: { fontSize: 12, fontWeight: '700', color: '#79543B' },
  fee: { fontSize: 13, fontWeight: '700', color: '#173D32' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8 },
  btn: { flex: 1, paddingHorizontal: 12, minHeight: 44, borderRadius: 12, backgroundColor: '#173D32', justifyContent: 'center', alignItems: 'center' },
  btnSecondary: { flex: 1, paddingHorizontal: 12, minHeight: 44, borderRadius: 12, backgroundColor: '#79543B', justifyContent: 'center', alignItems: 'center' },
  btnPaidConsult: { backgroundColor: '#4B3428' },
  btnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  btnOutline: { paddingHorizontal: 14, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: '#E5DED1', backgroundColor: '#EEE8DC', justifyContent: 'center', alignItems: 'center' },
  btnOutlineText: { color: '#4B3428', fontSize: 12, fontWeight: '700' },
});
