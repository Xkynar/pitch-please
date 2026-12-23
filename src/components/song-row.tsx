import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Song } from '@/domain/song';
import { colors, fonts, radius, space } from '@/theme';

export function SongRow({ song, tuningName }: { song: Song; tuningName?: string }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/song/[id]', params: { id: song.id } })}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityLabel={`${song.title}${song.artist ? ` by ${song.artist}` : ''}`}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.title} numberOfLines={1}>
          {song.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {[song.artist, tuningName ?? (song.tuningId ? 'Unknown tuning' : 'No tuning')].filter(Boolean).join(' · ')}
        </Text>
      </View>
      {song.capo > 0 && <Text style={styles.capo}>Capo {song.capo}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface },
  title: { fontFamily: fonts.medium, fontSize: 17, color: colors.text },
  meta: { fontFamily: fonts.mono, fontSize: 13, color: colors.amber },
  capo: { fontFamily: fonts.mono, fontSize: 12, color: colors.textDim },
});
