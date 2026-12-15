import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DEMO_EXPERTS } from '../../src/lib/demoData';
import { isSupabaseConfigured, supabase } from '../../src/lib/supabase';

const STORAGE_KEY = 'darb_expo_messages_v1';

interface LocalMsg {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
}

export default function MessagesScreen() {
  const params = useLocalSearchParams<{ partnerId?: string; partnerName?: string; partnerTitle?: string }>();
  const [userId, setUserId] = useState<string>('guest_mobile');
  const [isSupaUser, setIsSupaUser] = useState(false);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(
    params.partnerId || DEMO_EXPERTS[0]?.id || 'usr_expert_noor'
  );
  const [selectedPartnerName, setSelectedPartnerName] = useState<string>(
    params.partnerName || DEMO_EXPERTS[0]?.name || 'أ. نور الهدى الجبوري'
  );
  const [messages, setMessages] = useState<LocalMsg[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    if (params.partnerId) {
      setSelectedPartnerId(params.partnerId);
    }
    if (params.partnerName) {
      setSelectedPartnerName(params.partnerName);
    } else if (params.partnerId) {
      const match = DEMO_EXPERTS.find((e) => e.id === params.partnerId);
      if (match) setSelectedPartnerName(match.name);
    }
  }, [params.partnerId, params.partnerName]);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const loadLocal = async (partnerId: string) => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        const store: Record<string, LocalMsg[]> = raw ? JSON.parse(raw) : {};
        setMessages(Array.isArray(store[partnerId]) ? store[partnerId] : []);
      } catch {
        setMessages([]);
      }
    };

    if (!isSupabaseConfigured) {
      void loadLocal(selectedPartnerId);
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        setIsSupaUser(false);
        void loadLocal(selectedPartnerId);
        return;
      }
      const uid = data.user.id;
      setUserId(uid);
      setIsSupaUser(true);

      supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${uid},receiver_id.eq.${selectedPartnerId}),and(sender_id.eq.${selectedPartnerId},receiver_id.eq.${uid})`)
        .order('created_at', { ascending: true })
        .then(({ data: rows, error }) => {
          if (!error && rows) {
            setMessages(rows as LocalMsg[]);
          } else {
            void loadLocal(selectedPartnerId);
          }
        });

      channel = supabase
        .channel(`darb-messages-${uid}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
          const msg = payload.new as LocalMsg;
          if (
            (msg.sender_id === uid && msg.receiver_id === selectedPartnerId) ||
            (msg.sender_id === selectedPartnerId && msg.receiver_id === uid)
          ) {
            setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
          }
        })
        .subscribe();
    });

    return () => {
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [selectedPartnerId]);

  async function appendLocal(msg: LocalMsg) {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const store: Record<string, LocalMsg[]> = raw ? JSON.parse(raw) : {};
      const existing = Array.isArray(store[selectedPartnerId]) ? store[selectedPartnerId] : [];
      const updated = [...existing, msg];
      store[selectedPartnerId] = updated;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      setMessages(updated);
    } catch {
      setMessages((prev) => [...prev, msg]);
    }
  }

  async function sendMessage() {
    const clean = text.trim();
    if (!clean || !selectedPartnerId) return;
    setText('');

    if (isSupabaseConfigured && isSupaUser) {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: userId,
          receiver_id: selectedPartnerId,
          content: clean,
        })
        .select()
        .single();
      if (!error && data) {
        setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data as LocalMsg]));
        return;
      }
    }

    const userMsg: LocalMsg = {
      id: `m_${Date.now()}`,
      sender_id: userId,
      receiver_id: selectedPartnerId,
      content: clean,
      created_at: new Date().toISOString(),
    };
    await appendLocal(userMsg);

    setTimeout(() => {
      const replyMsg: LocalMsg = {
        id: `r_${Date.now()}`,
        sender_id: selectedPartnerId,
        receiver_id: userId,
        content: `أهلاً بك! استلمنا رسالتك في محادثتك مع ${selectedPartnerName} وسنرد عليك في أقرب وقت.`,
        created_at: new Date().toISOString(),
      };
      void appendLocal(replyMsg);
    }, 650);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.partnersBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.partnersRow}>
          {DEMO_EXPERTS.map((exp) => {
            const active = selectedPartnerId === exp.id;
            return (
              <Pressable
                key={exp.id}
                onPress={() => {
                  setSelectedPartnerId(exp.id);
                  setSelectedPartnerName(exp.name);
                }}
                style={[styles.partnerChip, active && styles.partnerChipActive]}
              >
                <Text style={[styles.partnerChipText, active && styles.partnerChipTextActive]}>{exp.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Text style={styles.activePartnerLabel}>المحادثة الحالية: {selectedPartnerName}</Text>
      </View>

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>ابدأ المحادثة مع {selectedPartnerName} بكتابة رسالتك أدناه.</Text>
        }
        renderItem={({ item }) => {
          const mine = item.sender_id === userId;
          return (
            <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <Text style={mine ? styles.mineText : styles.theirsText}>{item.content}</Text>
            </View>
          );
        }}
      />

      <View style={styles.composer}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={`اكتب رسالتك إلى ${selectedPartnerName}...`}
          style={styles.input}
        />
        <Pressable style={styles.sendBtn} onPress={sendMessage}>
          <Text style={styles.sendText}>إرسال</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F4ED' },
  partnersBar: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5DED1', paddingVertical: 10 },
  partnersRow: { paddingHorizontal: 12, gap: 8 },
  partnerChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: '#EEE8DC' },
  partnerChipActive: { backgroundColor: '#173D32' },
  partnerChipText: { fontSize: 12, fontWeight: '600', color: '#4B3428' },
  partnerChipTextActive: { color: '#FFFFFF' },
  activePartnerLabel: { fontSize: 12, fontWeight: '700', color: '#102C25', textAlign: 'right', paddingHorizontal: 16, marginTop: 8 },
  list: { padding: 16, gap: 10, flexGrow: 1 },
  emptyText: { textAlign: 'center', color: '#77766C', fontSize: 13, marginTop: 40 },
  bubble: { maxWidth: '78%', padding: 12, borderRadius: 14 },
  mine: { alignSelf: 'flex-start', backgroundColor: '#173D32' },
  theirs: { alignSelf: 'flex-end', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5DED1' },
  mineText: { color: '#FFFFFF', textAlign: 'right' },
  theirsText: { color: '#252D27', textAlign: 'right' },
  composer: { padding: 12, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5DED1', flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, height: 46, borderWidth: 1, borderColor: '#E5DED1', backgroundColor: '#EEE8DC', color: '#252D27', borderRadius: 12, paddingHorizontal: 12, textAlign: 'right' },
  sendBtn: { height: 46, paddingHorizontal: 18, borderRadius: 12, backgroundColor: '#173D32', alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#FFFFFF', fontWeight: '700' },
});
