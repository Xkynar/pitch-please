import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Wordmark } from '@/components/logo';
import { colors, fonts, space } from '@/theme';

/** Wordmark + big title, used at the top of each tab. */
export function TabHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.wrap}>
      <Wordmark size={18} />
      <View style={styles.row}>
        <Text style={styles.title}>{title}</Text>
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md, paddingBottom: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  title: { fontFamily: fonts.bold, fontSize: 34, color: colors.text, letterSpacing: -1 },
});
