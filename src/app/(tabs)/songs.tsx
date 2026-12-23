import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlusIcon } from '@/components/icons';
import { TabHeader } from '@/components/screen';
import { SongRow } from '@/components/song-row';
import { Button } from '@/components/ui';
import { useSongs } from '@/data/songs';
import { useLibrary } from '@/data/tunings';
import { matchesSong } from '@/domain/song';
import { colors, fonts, radius, space } from '@/theme';

const NO_TUNING = '__none__';

export default function SongsScreen() {
  const { songs, loaded } = useSongs();
  const lib = useLibrary();
  const [query, setQuery] = useState('');
  const [tuningFilter, setTuningFilter] = useState<string | null>(null);

  // Only offer filters for tunings that have songs.
  const usedTunings = useMemo(() => {
    const ids = [...new Set(songs.map((s) => s.tuningId ?? NO_TUNING))];
    return ids
      .map((id) => ({ id, name: id === NO_TUNING ? 'No tuning' : (lib.byId(id)?.name ?? 'Unknown') }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [songs, lib]);

  const visible = songs.filter(
    (s) => matchesSong(s, query) && (tuningFilter === null || (s.tuningId ?? NO_TUNING) === tuningFilter),
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={visible}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
        ListHeaderComponent={
          <View style={{ gap: space.lg, marginBottom: space.lg }}>
            <TabHeader title="Songs" />
            {songs.length > 0 && (
              <>
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search title or artist"
                  placeholderTextColor={colors.muted}
                  style={styles.search}
                  autoCorrect={false}
                  clearButtonMode="while-editing"
                />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                  <Chip label="All" on={tuningFilter === null} onPress={() => setTuningFilter(null)} />
                  {usedTunings.map((t) => (
                    <Chip key={t.id} label={t.name} on={tuningFilter === t.id} onPress={() => setTuningFilter(t.id)} />
                  ))}
                </ScrollView>
              </>
            )}
          </View>
        }
        renderItem={({ item }) => <SongRow song={item} tuningName={item.tuningId ? lib.byId(item.tuningId)?.name : undefined} />}
        ListEmptyComponent={
          loaded ? (
            <Text style={styles.empty}>
              {songs.length === 0
                ? 'No songs yet. Add the songs you play and the tuning each one needs, so “what can I play in DADGAD?” is one tap.'
                : 'No songs match.'}
            </Text>
          ) : undefined
        }
      />
      <View style={styles.fabWrap} pointerEvents="box-none">
        <Button label="New song" variant="primary" icon={<PlusIcon />} onPress={() => router.push('/song/edit')} style={styles.fab} />
      </View>
    </SafeAreaView>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, on && styles.chipOn]}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}>
      <Text style={[styles.chipText, on && { color: colors.bg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: 120 },
  search: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  chip: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.amber, borderColor: colors.amber },
  chipText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.textDim, lineHeight: 20 },
  fabWrap: { position: 'absolute', left: 0, right: 0, bottom: space.xl, alignItems: 'center' },
  fab: { borderRadius: radius.pill, paddingHorizontal: space.xl, minHeight: 52 },
});
