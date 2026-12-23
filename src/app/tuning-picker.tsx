import { router } from 'expo-router';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

import { NotesLabel } from '@/components/string-strip';
import { SETTING_TUNER_TUNING, setSetting, useSetting } from '@/data/settings';
import { useLibrary } from '@/data/tunings';
import { STANDARD } from '@/domain/presets';
import { colors, fonts, radius, space } from '@/theme';

/** Modal: choose the tuning the tuner listens for. */
export default function TuningPicker() {
  const lib = useLibrary();
  const { value } = useSetting(SETTING_TUNER_TUNING);
  const current = value ?? STANDARD.id;
  const sections = [
    { title: 'Favourites', data: lib.favorites },
    { title: 'My tunings', data: lib.custom },
    { title: 'Presets', data: lib.presets },
  ].filter((s) => s.data.length > 0);

  return (
    <SectionList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: space.xl, paddingTop: 0 }}
      sections={sections}
      keyExtractor={(t, i) => `${t.id}-${i}`}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
      ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
      renderItem={({ item }) => {
        const selected = item.id === current;
        return (
          <Pressable
            onPress={async () => {
              await setSetting(SETTING_TUNER_TUNING, item.id);
              router.back();
            }}
            style={({ pressed }) => [styles.row, selected && styles.selected, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityState={{ selected }}>
            <Text style={styles.name}>{item.name}</Text>
            <NotesLabel strings={item.strings} />
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  section: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.textDim,
    textTransform: 'uppercase',
    marginTop: space.xl,
    marginBottom: space.sm,
  },
  row: { padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface, gap: 4, borderWidth: 1, borderColor: 'transparent' },
  selected: { borderColor: colors.amber },
  name: { fontFamily: fonts.medium, fontSize: 17, color: colors.text },
});
