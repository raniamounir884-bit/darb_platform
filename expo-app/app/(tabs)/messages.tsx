import { useEffect, useState } from 'react';
import { FlatList, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '../../src/lib/supabase';

export default function MessagesScreen() {
  const [userId, setUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [receiverId, setReceiverId] = useState('');
  const [text, setText] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      const uid = data.user.id;
      setUserId(uid);

      supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`)
        .order('created_at', { ascending: true })
        .then(({ data: rows }) => {
          if (rows) setMessages(rows);
        });

      const channel = supabase
        .channel('darb-messages')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
          const msg = payload.new as any;
          if (msg.sender_id === uid || msg.receiver_id === uid) {
            setMessages((prev) => [...prev, msg]);
          }
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    });
  }, []);

  async function sendMessage() {
    if (!userId || !receiverId.trim() || !text.trim()) return;
    await supabase.from('messages').insert({
      sender_id: userId,
      receiver_id: receiverId.trim(),
      content: text.trim(),
    });
    setText('');
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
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
          value={receiverId}
          onChangeText={setReceiverId}
          placeholder="معرّف المستلم"
          style={styles.idInput}
        />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="اكتب رسالتك..."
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
  list: { padding: 16, gap: 10 },
  bubble: { maxWidth: '78%', padding: 12, borderRadius: 14 },
  mine: { alignSelf: 'flex-start', backgroundColor: '#173D32' },
  theirs: { alignSelf: 'flex-end', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5DED1' },
  mineText: { color: '#FFFFFF', textAlign: 'right' },
  theirsText: { color: '#252D27', textAlign: 'right' },
  composer: { padding: 12, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5DED1', gap: 8 },
  idInput: { height: 40, borderWidth: 1, borderColor: '#E5DED1', backgroundColor: '#EEE8DC', color: '#252D27', borderRadius: 10, paddingHorizontal: 10, textAlign: 'right' },
  input: { height: 46, borderWidth: 1, borderColor: '#E5DED1', backgroundColor: '#EEE8DC', color: '#252D27', borderRadius: 12, paddingHorizontal: 12, textAlign: 'right' },
  sendBtn: { height: 46, borderRadius: 12, backgroundColor: '#173D32', alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#FFFFFF', fontWeight: '700' },
});
