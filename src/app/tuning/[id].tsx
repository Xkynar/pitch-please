import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StarIcon } from '@/components/icons';
import { StringStrip } from '@/components/string-strip';
import { Button, SectionLabel } from '@/components/ui';
import { SongRow } from '@/components/song-row';
import { SETTING_TUNER_TUNING, setSetting } from '@/data/settings';
import { useSongs } from '@/data/songs';
import { deleteTuning, setFavorite, useLibrary } from '@/data/tunings';
import { STANDARD } from '@/domain/presets';
import { formatOffset, samePitches, semitoneOffsets } from '@/domain/tuning';
import { colors, fonts, radius, space } from '@/theme';

export default function TuningDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lib = useLibrary();
  const tuning = lib.byId(id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { songs } = useSongs();
  const insets = useSafeAreaInsets();

  if (!lib.loaded && !tuning) return <View style={styles.screen} />;

  if (!tuning) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ title: '' }} />
        <Text style={styles.dim}>This tuning no longer exists.</Text>
      </View>
    );
  }

  const favorite = lib.favoriteIds.has(tuning.id);
  const songsHere = songs.filter((s) => s.tuningId === tuning.id);
  const offsets = semitoneOffsets(STANDARD.strings, tuning.strings);
  const twin = [...lib.presets, ...lib.custom].find(
    (t) => t.id !== tuning.id && samePitches(t.strings, tuning.strings),
  );

  const onDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    await deleteTuning(tuning.id);
    router.back();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: 64 + insets.bottom }]}>
      <Stack.Screen options={{ title: '' }} />
      <View style={styles.titleRow}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.kicker}>{tuning.isBuiltIn ? 'PRESET' : 'MY TUNING'}</Text>
          <Text style={styles.title}>{tuning.name}</Text>
        </View>
        <Button
          label={favorite ? 'Favourited' : 'Favourite'}
          icon={<StarIcon filled={favorite} size={18} />}
          onPress={() => setFavorite(tuning.id, !favorite)}
          accessibilityLabel={favorite ? 'Remove from favourites' : 'Add to favourites'}
          style={{ minHeight: 40, paddingHorizontal: space.md }}
        />
      </View>

      <SectionLabel>Strings · low to high</SectionLabel>
      <StringStrip strings={tuning.strings} a4={tuning.referenceA4Hz} />

      {tuning.id !== STANDARD.id && (
        <View style={styles.offsets}>
          <Text style={styles.offsetsLabel}>From Standard</Text>
          <View style={styles.offsetsRow}>
            {offsets.map((o, i) => (
              <Text key={i} style={[styles.offset, o !== 0 && { color: colors.amber }]}>
                {formatOffset(o)}
              </Text>
            ))}
          </View>
        </View>
      )}

      <View style={styles.meta}>
        <Text style={styles.dim}>
          Reference <Text style={styles.mono}>A4 = {tuning.referenceA4Hz} Hz</Text>
        </Text>
        {twin && <Text style={styles.dim}>Same pitches as {twin.name}.</Text>}
      </View>

      {tuning.notes ? (
        <>
          <SectionLabel>Notes</SectionLabel>
          <Text style={styles.notes}>{tuning.notes}</Text>
        </>
      ) : null}

      <Button
        label="Tune to this"
        variant="primary"
        style={{ marginTop: space.xl }}
        onPress={async () => {
          await setSetting(SETTING_TUNER_TUNING, tuning.id);
          router.navigate('/');
        }}
      />

      <SectionLabel>Songs in this tuning</SectionLabel>
      <View style={{ gap: space.sm }}>
        {songsHere.map((s) => (
          <SongRow key={s.id} song={s} tuningName={tuning.name} />
        ))}
        {songsHere.length === 0 && <Text style={styles.dim}>None yet.</Text>}
        <Button label="Add a song in this tuning" onPress={() => router.push({ pathname: '/song/edit', params: { tuningId: tuning.id } })} />
      </View>

      <View style={styles.actions}>
        {!tuning.isBuiltIn && (
          <Button
            label="Edit"
            onPress={() => router.push({ pathname: '/tuning/edit', params: { id: tuning.id } })}
          />
        )}
        <Button
          label={tuning.isBuiltIn ? 'Duplicate and edit' : 'Duplicate'}
          onPress={() => router.push({ pathname: '/tuning/edit', params: { from: tuning.id } })}
        />
        {!tuning.isBuiltIn && (
          <Button
            label={
              confirmDelete
                ? songsHere.length
                  ? `Tap again: delete, ${songsHere.length} song${songsHere.length > 1 ? 's' : ''} keep no tuning`
                  : 'Tap again to delete'
                : 'Delete'
            }
            variant="danger"
            onPress={onDelete}
            onBlur={() => setConfirmDelete(false)}
          />
        )}
        {tuning.isBuiltIn && <Text style={styles.dim}>Presets can’t be changed. Duplicate one to make your own version.</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, paddingTop: space.sm },
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.md },
  kicker: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: 2, color: colors.amber },
  title: { fontFamily: fonts.bold, fontSize: 34, color: colors.text, letterSpacing: -1 },
  offsets: {
    marginTop: space.md,
    padding: space.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    gap: space.xs,
  },
  offsetsLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDim },
  offsetsRow: { flexDirection: 'row' },
  offset: { flex: 1, textAlign: 'center', fontFamily: fonts.mono, fontSize: 14, color: colors.textDim },
  meta: { marginTop: space.lg, gap: space.xs },
  dim: { fontFamily: fonts.regular, fontSize: 14, color: colors.textDim, lineHeight: 20 },
  mono: { fontFamily: fonts.mono, color: colors.text },
  notes: { fontFamily: fonts.regular, fontSize: 16, color: colors.text, lineHeight: 24 },
  actions: { marginTop: space.xxl, gap: space.md },
});
