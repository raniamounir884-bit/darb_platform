import { Tabs } from 'expo-router';
import { Briefcase, Home, MessageSquare, User, Users } from 'lucide-react-native';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#173D32',
        tabBarInactiveTintColor: '#77766C',
        tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6, backgroundColor: '#FFFFFF', borderTopColor: '#E5DED1' },
        headerStyle: { backgroundColor: '#102C25' },
        headerTitleStyle: { fontWeight: '700', color: '#FFFFFF' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'الرئيسية',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: 'الوظائف',
          tabBarIcon: ({ color, size }) => <Briefcase color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="experts"
        options={{
          title: 'الخبراء',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'الرسائل',
          tabBarIcon: ({ color, size }) => <MessageSquare color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'حسابي',
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
