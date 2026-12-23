import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SongsTabIcon, TunerTabIcon, TuningsTabIcon } from '@/components/icons';
import { colors, fonts } from '@/theme';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  // A little more room than the bare inset so the tabs don't sit on Android's navigation bar.
  const bottom = insets.bottom + 8;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.amber,
        tabBarInactiveTintColor: colors.textDim,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border, height: 56 + bottom, paddingTop: 6, paddingBottom: bottom },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Tuner', tabBarIcon: ({ color }) => <TunerTabIcon color={color} /> }} />
      <Tabs.Screen name="tunings" options={{ title: 'Tunings', tabBarIcon: ({ color }) => <TuningsTabIcon color={color} /> }} />
      <Tabs.Screen name="songs" options={{ title: 'Songs', tabBarIcon: ({ color }) => <SongsTabIcon color={color} /> }} />
    </Tabs>
  );
}
