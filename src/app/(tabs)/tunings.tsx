import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlusIcon, StarIcon } from '@/components/icons';
import { TabHeader } from '@/components/screen';
import { NotesLabel } from '@/components/string-strip';
import { Button } from '@/components/ui';
import { setFavorite, useLibrary } from '@/data/tunings';
import { shortLabel, type Tuning } from '@/domain/tuning';
import { colors, fonts, radius, space } from '@/theme';

function matches(t: Tuning, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase().replace(/\s+/g, '');
  return (
    t.name.toLowerCase().replace(/\s+/g, '').includes(needle) ||
    shortLabel(t.strings).toLowerCase().replace(/\s+/g, '').includes(needle)
  );
}

export default function TuningsScreen() {
  const lib = useLibrary();
  const [query, setQuery] = useState('');

  const sections = useMemo(() => {
    const f = (list: Tuning[]) => list.filter((t) => matches(t, query.trim()));
    return [
      { key: 'fav', title: 'Favourites', data: f(lib.favorites) },
      { key: 'custom', title: 'My tunings', data: f(lib.custom) },
      { key: 'presets', title: 'Presets', data: f(lib.presets) },
    ].filter((s) => s.data.length > 0 || (s.key === 'custom' && !query));
  }, [lib, query]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <SectionList
        sections={sections}
        keyExtractor={(t, i) => `${t.id}-${i}`}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={{ gap: space.lg }}>
            <TabHeader title="Tunings" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by name or notes, e.g. DADGAD"
              placeholderTextColor={colors.muted}
              style={styles.search}
              autoCorrect={false}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
          </View>
        }
        renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
        renderSectionFooter={({ section }) =>
          section.key === 'custom' && section.data.length === 0 ? (
            <Text style={styles.empty}>No custom tunings yet. Create one, or open a preset and duplicate it.</Text>
          ) : null
        }
        ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
        renderItem={({ item }) => (
          <TuningRowItem tuning={item} favorite={lib.favoriteIds.has(item.id)} />
        )}
        ListEmptyComponent={<Text style={styles.empty}>No tunings match “{query}”.</Text>}
      />
      <View style={styles.fabWrap} pointerEvents="box-none">
        <Button
          label="New tuning"
          variant="primary"
          icon={<PlusIcon />}
          onPress={() => router.push('/tuning/edit')}
          style={styles.fab}
        />
      </View>
    </SafeAreaView>
  );
}

function TuningRowItem({ tuning, favorite }: { tuning: Tuning; favorite: boolean }) {
  // Two sibling buttons (open, favourite) rather than nested ones, for screen readers and web.
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => router.push({ pathname: '/tuning/[id]', params: { id: tuning.id } })}
        style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`${tuning.name}, ${shortLabel(tuning.strings)}`}>
        <Text style={styles.rowName} numberOfLines={1}>
          {tuning.name}
          {tuning.referenceA4Hz !== 440 ? <Text style={styles.a4}>  A4={tuning.referenceA4Hz}</Text> : null}
        </Text>
        <NotesLabel strings={tuning.strings} />
      </Pressable>
      <Pressable
        hitSlop={8}
        onPress={() => setFavorite(tuning.id, !favorite)}
        style={styles.star}
        accessibilityRole="button"
        accessibilityLabel={favorite ? `Remove ${tuning.name} from favourites` : `Add ${tuning.name} to favourites`}>
        <StarIcon filled={favorite} />
      </Pressable>
    </View>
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
  section: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.textDim,
    textTransform: 'uppercase',
    marginTop: space.xl,
    marginBottom: space.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  rowMain: { flex: 1, gap: 4, padding: space.lg },
  star: { paddingHorizontal: space.lg, justifyContent: 'center' },
  rowName: { fontFamily: fonts.medium, fontSize: 17, color: colors.text },
  a4: { fontFamily: fonts.mono, fontSize: 12, color: colors.textDim },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.textDim, lineHeight: 20 },
  fabWrap: { position: 'absolute', left: 0, right: 0, bottom: space.xl, alignItems: 'center' },
  fab: { borderRadius: radius.pill, paddingHorizontal: space.xl, minHeight: 52 },
});
