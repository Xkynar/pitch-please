import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabPlayer, type LoadedTab, type TabSource } from '@/components/tab-player';
import { setSongSound, useSongs, updateSong } from '@/data/songs';
import { readTabFileBase64, readTabFileText } from '@/data/tab-files';
import { useLibrary } from '@/data/tunings';
import { toMidi } from '@/domain/notes';
import { isAlphaTexFile, isGuitarSound, type Song } from '@/domain/song';
import type { Tuning } from '@/domain/tuning';
import { colors, fonts, radius, space } from '@/theme';

const midis = (t: Tuning) => t.strings.map((s) => toMidi(s.note, s.octave));
const sameMidis = (a: (number | null)[], b: number[]) => a.length === b.length && a.every((m, i) => m === b[i]);

/** Full-screen tab view with playback. */
export default function SongTabScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { byId, loaded } = useSongs();
  const song = byId(id);
  if (!song) return <View style={styles.screen}>{loaded && <Text style={styles.dim}>This song no longer exists.</Text>}</View>;
  return <Player song={song} />;
}

function Player({ song }: { song: Song }) {
  const lib = useLibrary();
  const insets = useSafeAreaInsets();
  // The sound the player starts with; later changes are saved but don't reload the player.
  const [initialSound] = useState(song.guitarSound);
  const [source, setSource] = useState<TabSource | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [fileTuning, setFileTuning] = useState<number[] | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (song.tabKind === 'alphatex') setSource({ format: 'alphatex', text: song.tab });
        else if (song.tabFile && isAlphaTexFile(song.tabFile)) {
          const text = await readTabFileText(song.tabFile);
          if (alive) setSource({ format: 'alphatex', text });
        } else if (song.tabFile) {
          const base64 = await readTabFileBase64(song.tabFile);
          if (alive) setSource({ format: 'file', base64 });
        }
      } catch (e) {
        if (alive) setReadError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      alive = false;
    };
    // Load once per song; edits come back through a fresh screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id]);

  // If the file's tuning matches one in the library and the song uses another, offer to switch.
  const songTuning = song.tuningId ? lib.byId(song.tuningId) : undefined;
  const all = [...lib.favorites, ...lib.custom, ...lib.presets];
  const match = fileTuning ? all.find((t) => sameMidis(midis(t), fileTuning)) : undefined;
  const suggest = !dismissed && match && match.id !== songTuning?.id && !(songTuning && sameMidis(midis(songTuning), fileTuning ?? []));

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: song.title }} />
      {suggest && match && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            This tab is in <Text style={styles.bannerStrong}>{match.name}</Text>
            {songTuning ? `, but the song is set to ${songTuning.name}.` : '.'}
          </Text>
          <View style={styles.bannerActions}>
            <Pressable onPress={() => setDismissed(true)} hitSlop={8}>
              <Text style={styles.bannerDim}>Ignore</Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                await updateSong(song.id, { ...song, tuningId: match.id });
                setDismissed(true);
              }}
              hitSlop={8}>
              <Text style={styles.bannerAction}>Use {match.name}</Text>
            </Pressable>
          </View>
        </View>
      )}
      {readError ? (
        <Text style={styles.dim}>Could not read the tab file: {readError}</Text>
      ) : (
        <TabPlayer
          source={source}
          sound={initialSound}
          onLoaded={(t: LoadedTab) => setFileTuning(t.tuning.length ? t.tuning : null)}
          onSoundChange={(v) => isGuitarSound(v) && setSongSound(song.id, v)}
        />
      )}
      {/* Keeps the player's controls above Android's navigation bar, in the controls' colour. */}
      <View style={{ height: insets.bottom, backgroundColor: colors.surface }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  dim: { fontFamily: fonts.regular, fontSize: 14, color: colors.textDim, padding: space.xl },
  banner: { margin: space.md, marginBottom: 0, padding: space.md, borderRadius: radius.md, backgroundColor: colors.surface, gap: space.sm },
  bannerText: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  bannerStrong: { fontFamily: fonts.medium, color: colors.amber },
  bannerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.xl },
  bannerDim: { fontFamily: fonts.medium, fontSize: 14, color: colors.textDim },
  bannerAction: { fontFamily: fonts.medium, fontSize: 14, color: colors.amber },
});
