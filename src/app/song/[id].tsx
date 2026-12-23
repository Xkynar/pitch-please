import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AttachmentList } from '@/components/attachment-list';
import { StringStrip } from '@/components/string-strip';
import { Button, SectionLabel } from '@/components/ui';
import { SETTING_TUNER_TUNING, setSetting } from '@/data/settings';
import { deleteSong, useSongs } from '@/data/songs';
import { hasPlayableTab } from '@/domain/song';
import { useLibrary } from '@/data/tunings';
import { colors, fonts, radius, space } from '@/theme';

export default function SongScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { byId, loaded } = useSongs();
  const lib = useLibrary();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const insets = useSafeAreaInsets();
  const song = byId(id);

  if (!song) {
    return <View style={styles.screen}>{loaded && <Text style={[styles.dim, { padding: space.xl }]}>This song no longer exists.</Text>}</View>;
  }
  const tuning = song.tuningId ? lib.byId(song.tuningId) : undefined;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: 64 + insets.bottom }]}>
      <Stack.Screen options={{ title: '' }} />
      <Text style={styles.title}>{song.title}</Text>
      {song.artist ? <Text style={styles.artist}>{song.artist}</Text> : null}

      <View style={styles.facts}>
        {song.capo > 0 && <Fact label="Capo" value={String(song.capo)} />}
        {song.key ? <Fact label="Key" value={song.key} /> : null}
      </View>

      <SectionLabel>Tuning</SectionLabel>
      {tuning ? (
        <View style={styles.tuningCard}>
          <Pressable
            onPress={() => router.push({ pathname: '/tuning/[id]', params: { id: tuning.id } })}
            accessibilityRole="link"
            accessibilityLabel={`Tuning ${tuning.name}, open`}>
            <Text style={styles.tuningName}>{tuning.name} ›</Text>
          </Pressable>
          <StringStrip strings={tuning.strings} a4={tuning.referenceA4Hz} />
        </View>
      ) : (
        <Text style={styles.dim}>{song.tuningId ? 'Its tuning was deleted.' : 'No tuning set.'}</Text>
      )}
      {tuning && (
        <Button
          label={`Tune to ${tuning.name}`}
          variant="primary"
          style={{ marginTop: space.md }}
          onPress={async () => {
            await setSetting(SETTING_TUNER_TUNING, tuning.id);
            router.navigate('/');
          }}
        />
      )}

      {hasPlayableTab(song) && (
        <>
          <SectionLabel>Tab</SectionLabel>
          <View style={styles.tabCard}>
            <Text style={styles.tabName} numberOfLines={1}>
              {song.tabKind === 'file' ? (song.tabFileName ?? 'Tab file') : 'alphaTex tab'}
            </Text>
            <Button
              label="Open tab and play"
              variant="primary"
              onPress={() => router.push({ pathname: '/song/tab', params: { id: song.id } })}
            />
          </View>
        </>
      )}

      {song.tabKind === 'text' && song.tab ? (
        <>
          <SectionLabel>Tab</SectionLabel>
          <ScrollView horizontal style={styles.tabBox} contentContainerStyle={{ padding: space.md }}>
            <Text style={styles.tab} selectable>
              {song.tab}
            </Text>
          </ScrollView>
        </>
      ) : null}

      <AttachmentList songId={song.id} />

      {song.notes ? (
        <>
          <SectionLabel>Notes</SectionLabel>
          <Text style={styles.notes}>{song.notes}</Text>
        </>
      ) : null}

      {song.links.length > 0 && (
        <>
          <SectionLabel>Links</SectionLabel>
          {song.links.map((l) => (
            <Pressable key={l} onPress={() => Linking.openURL(l)} accessibilityRole="link">
              <Text style={styles.link} numberOfLines={1}>
                {l}
              </Text>
            </Pressable>
          ))}
        </>
      )}

      <View style={styles.actions}>
        <Button label="Edit" onPress={() => router.push({ pathname: '/song/edit', params: { id: song.id } })} />
        <Button
          label={confirmDelete ? 'Tap again to delete' : 'Delete'}
          variant="danger"
          onPress={async () => {
            if (!confirmDelete) return setConfirmDelete(true);
            await deleteSong(song.id);
            router.back();
          }}
        />
      </View>
    </ScrollView>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, paddingTop: space.sm },
  title: { fontFamily: fonts.bold, fontSize: 32, color: colors.text, letterSpacing: -1 },
  artist: { fontFamily: fonts.regular, fontSize: 18, color: colors.textDim, marginTop: 2 },
  facts: { flexDirection: 'row', gap: space.sm, marginTop: space.md },
  fact: { flexDirection: 'row', gap: 6, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surface },
  factLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.textDim },
  factValue: { fontFamily: fonts.monoBold, fontSize: 13, color: colors.amber },
  tuningCard: { gap: space.sm },
  tuningName: { fontFamily: fonts.medium, fontSize: 18, color: colors.text },
  tabCard: { gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface },
  tabName: { fontFamily: fonts.mono, fontSize: 14, color: colors.amber },
  tabBox: { backgroundColor: colors.surface, borderRadius: radius.md },
  tab: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 19, color: colors.text },
  notes: { fontFamily: fonts.regular, fontSize: 16, color: colors.text, lineHeight: 24 },
  link: { fontFamily: fonts.regular, fontSize: 15, color: colors.amber, paddingVertical: 6, textDecorationLine: 'underline' },
  dim: { fontFamily: fonts.regular, fontSize: 14, color: colors.textDim },
  actions: { marginTop: space.xxl, gap: space.md },
});
