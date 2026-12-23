import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronIcon } from '@/components/icons';
import { NotesLabel } from '@/components/string-strip';
import { Button, SectionLabel } from '@/components/ui';
import { createSong, updateSong, useSongs } from '@/data/songs';
import { deleteTabFile, importTabFile, TAB_FILE_HINT } from '@/data/tab-files';
import { useLibrary } from '@/data/tunings';
import { emptySong, GUITAR_SOUNDS, MAX_CAPO, parseLinks, songIsValid, validateSong, type Song, type SongDraft, type TabKind } from '@/domain/song';
import type { Tuning } from '@/domain/tuning';
import { colors, fonts, radius, space } from '@/theme';

/** Create (no params, optional ?tuningId=) or edit (?id=) a song. */
export default function EditSongScreen() {
  const { id, tuningId } = useLocalSearchParams<{ id?: string; tuningId?: string }>();
  const { byId, loaded } = useSongs();
  if (!loaded) return <View style={styles.screen} />;
  const editing = id ? byId(id) : undefined;
  if (id && !editing) return <Text style={[styles.hint, { padding: space.xl }]}>This song no longer exists.</Text>;
  return <Editor editing={editing} initialTuning={tuningId ?? null} />;
}

function Editor({ editing, initialTuning }: { editing?: Song; initialTuning: string | null }) {
  const lib = useLibrary();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<SongDraft>(() => (editing ? { ...editing } : emptySong(initialTuning)));
  const [linksText, setLinksText] = useState((editing?.links ?? []).join('\n'));
  const [pickTuning, setPickTuning] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importNote, setImportNote] = useState<string | null>(null);
  // Files imported while editing; any not kept on save (or all, on cancel) are removed.
  const imported = useRef<string[]>([]);
  const savedFile = useRef<string | null | undefined>(undefined);
  useEffect(
    () => () => {
      imported.current.filter((f) => f !== savedFile.current).forEach(deleteTabFile);
    },
    [],
  );

  const onImport = async () => {
    setImportNote(null);
    try {
      const r = await importTabFile();
      if (r.status === 'unsupported') setImportNote(`Can't open “${r.name}”. Use ${TAB_FILE_HINT}`);
      if (r.status === 'ok') {
        imported.current.push(r.tabFile);
        set({ tabKind: 'file', tabFile: r.tabFile, tabFileName: r.tabFileName });
      }
    } catch (e) {
      setImportNote(`Import failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const errors = validateSong(draft);
  const tuning = draft.tuningId ? lib.byId(draft.tuningId) : undefined;
  const set = (patch: Partial<SongDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const onSave = async () => {
    setShowErrors(true);
    if (!songIsValid(errors) || saving) return;
    setSaving(true);
    try {
      // A file is only kept when the tab is a file.
      const final = draft.tabKind === 'file' ? draft : { ...draft, tabFile: null, tabFileName: null };
      savedFile.current = final.tabFile;
      if (editing) {
        await updateSong(editing.id, final);
        router.back();
      } else {
        const newId = await createSong(final);
        router.dismiss();
        router.push({ pathname: '/song/[id]', params: { id: newId } });
      }
    } finally {
      setSaving(false);
    }
  };

  const tuningOptions: { title: string; data: Tuning[] }[] = [
    { title: 'Favourites', data: lib.favorites },
    { title: 'My tunings', data: lib.custom },
    { title: 'Presets', data: lib.presets },
  ].filter((s) => s.data.length > 0);

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: editing ? 'Edit song' : 'New song' }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 64 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <SectionLabel>Title</SectionLabel>
        <TextInput
          value={draft.title}
          onChangeText={(title) => set({ title })}
          placeholder="e.g. Blackwaterside"
          placeholderTextColor={colors.muted}
          style={[styles.input, showErrors && errors.title && styles.inputError]}
          autoFocus={!editing}
          accessibilityLabel="Song title"
        />
        {showErrors && errors.title && <Text style={styles.error}>{errors.title}</Text>}

        <SectionLabel>Artist</SectionLabel>
        <TextInput
          value={draft.artist}
          onChangeText={(artist) => set({ artist })}
          placeholder="Optional"
          placeholderTextColor={colors.muted}
          style={styles.input}
          accessibilityLabel="Artist"
        />

        <SectionLabel>Tuning</SectionLabel>
        <Pressable
          onPress={() => setPickTuning((p) => !p)}
          style={[styles.input, styles.select]}
          accessibilityRole="button"
          accessibilityLabel={`Tuning: ${tuning?.name ?? 'none'}. Change`}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.selectText}>{tuning?.name ?? 'No tuning'}</Text>
            {tuning && <NotesLabel strings={tuning.strings} />}
          </View>
          <ChevronIcon direction={pickTuning ? 'up' : 'down'} color={colors.textDim} />
        </Pressable>
        {pickTuning && (
          <View style={styles.options}>
            <Option label="No tuning" selected={draft.tuningId === null} onPress={() => (set({ tuningId: null }), setPickTuning(false))} />
            {tuningOptions.map((section) => (
              <View key={section.title}>
                <Text style={styles.optionHeader}>{section.title}</Text>
                {section.data.map((t) => (
                  <Option
                    key={`${section.title}-${t.id}`}
                    label={t.name}
                    sub={t.strings.map((s) => s.note).join(' ')}
                    selected={draft.tuningId === t.id}
                    onPress={() => (set({ tuningId: t.id }), setPickTuning(false))}
                  />
                ))}
              </View>
            ))}
          </View>
        )}

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <SectionLabel>Capo</SectionLabel>
            <View style={styles.stepper}>
              <StepBtn label="Capo down" dir="down" disabled={draft.capo <= 0} onPress={() => set({ capo: draft.capo - 1 })} />
              <Text style={styles.capo}>{draft.capo === 0 ? 'None' : draft.capo}</Text>
              <StepBtn label="Capo up" dir="up" disabled={draft.capo >= MAX_CAPO} onPress={() => set({ capo: draft.capo + 1 })} />
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <SectionLabel>Key</SectionLabel>
            <TextInput
              value={draft.key}
              onChangeText={(key) => set({ key })}
              placeholder="e.g. D"
              placeholderTextColor={colors.muted}
              style={styles.input}
              autoCapitalize="characters"
              accessibilityLabel="Key"
            />
          </View>
        </View>

        <SectionLabel>Tab</SectionLabel>
        <View style={styles.segment}>
          {TAB_KINDS.map((k) => (
            <Pressable
              key={k.kind}
              onPress={() => set({ tabKind: k.kind })}
              style={[styles.segmentItem, draft.tabKind === k.kind && styles.segmentOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: draft.tabKind === k.kind }}>
              <Text style={[styles.segmentText, draft.tabKind === k.kind && { color: colors.bg }]}>{k.label}</Text>
            </Pressable>
          ))}
        </View>
        {draft.tabKind === 'file' ? (
          <View style={{ gap: space.sm, marginTop: space.sm }}>
            {draft.tabFile ? (
              <View style={styles.fileRow}>
                <Text style={styles.fileName} numberOfLines={1}>
                  {draft.tabFileName ?? draft.tabFile}
                </Text>
                <Pressable onPress={() => set({ tabFile: null, tabFileName: null })} hitSlop={8} accessibilityRole="button">
                  <Text style={styles.remove}>Remove</Text>
                </Pressable>
              </View>
            ) : null}
            <Button label={draft.tabFile ? 'Replace file' : 'Import tab file'} onPress={onImport} />
            <Text style={styles.hint}>{TAB_FILE_HINT} It plays back with hammer-ons, slides and bends.</Text>
            {importNote && <Text style={styles.error}>{importNote}</Text>}
            {showErrors && errors.tab && <Text style={styles.error}>{errors.tab}</Text>}
          </View>
        ) : (
          <>
            <TextInput
              value={draft.tab}
              onChangeText={(tab) => set({ tab })}
              placeholder={draft.tabKind === 'alphatex' ? ALPHATEX_PLACEHOLDER : 'Paste a text tab here, e.g.\ne|-----0-----|\nB|---3---3---|'}
              placeholderTextColor={colors.muted}
              style={[styles.input, styles.tabInput, { marginTop: space.sm }]}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel={draft.tabKind === 'alphatex' ? 'alphaTex' : 'Tab or chords'}
            />
            {draft.tabKind === 'alphatex' && (
              <Text style={[styles.hint, { marginTop: space.xs }]}>
                fret.string, e.g. 0.6 is the open low string. {'{h}'} hammer-on, {'{sl}'} slide, {'{b (0 4)}'} bend, {'{v}'} vibrato.
                Plays back from the song page. Syntax: alphatab.net/docs/alphatex
              </Text>
            )}
          </>
        )}

        {draft.tabKind !== 'text' && (
          <>
            <SectionLabel>Playback sound</SectionLabel>
            <View style={styles.chips}>
              {GUITAR_SOUNDS.map((g) => {
                const on = draft.guitarSound === g.value;
                return (
                  <Pressable
                    key={g.value}
                    onPress={() => set({ guitarSound: g.value })}
                    style={[styles.chip, on && styles.segmentOn]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}>
                    <Text style={[styles.segmentText, on && { color: colors.bg }]}>{g.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.hint, { marginTop: space.xs }]}>Guitar tracks play with this sound. You can also change it in the player.</Text>
          </>
        )}

        <SectionLabel>Notes</SectionLabel>
        <TextInput
          value={draft.notes}
          onChangeText={(notes) => set({ notes })}
          placeholder="Strumming pattern, tricky bits, where you learned it…"
          placeholderTextColor={colors.muted}
          style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
          multiline
          accessibilityLabel="Notes"
        />

        <SectionLabel>Links</SectionLabel>
        <TextInput
          value={linksText}
          onChangeText={(t) => {
            setLinksText(t);
            set({ links: parseLinks(t) });
          }}
          placeholder="One per line: video lesson, tab page…"
          placeholderTextColor={colors.muted}
          style={[styles.input, { minHeight: 64, textAlignVertical: 'top' }, showErrors && errors.links && styles.inputError]}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          accessibilityLabel="Links"
        />
        {showErrors && errors.links && <Text style={styles.error}>{errors.links}</Text>}

        <View style={{ marginTop: space.xxl, gap: space.md }}>
          {showErrors && !songIsValid(errors) && <Text style={styles.error}>{errors.title ?? errors.capo ?? errors.links ?? errors.tab}</Text>}
          <Button label={editing ? 'Save changes' : 'Add song'} variant="primary" onPress={onSave} disabled={saving} />
          <Button label="Cancel" onPress={() => router.back()} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const TAB_KINDS: { kind: TabKind; label: string }[] = [
  { kind: 'text', label: 'Text' },
  { kind: 'file', label: 'File' },
  { kind: 'alphatex', label: 'alphaTex' },
];

const ALPHATEX_PLACEHOLDER = '\\tempo 90\n.\n:8 0.6 2.6{h} 4.6 2.5{sl} 4.5 7.3{b (0 4)} |';

function Option({ label, sub, selected, onPress }: { label: string; sub?: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.option, selected && styles.optionOn, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityState={{ selected }}>
      <Text style={styles.optionText}>{label}</Text>
      {sub ? <Text style={styles.optionSub}>{sub}</Text> : null}
    </Pressable>
  );
}

function StepBtn({ dir, label, disabled, onPress }: { dir: 'up' | 'down'; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.step, pressed && { backgroundColor: colors.muted }, disabled && { opacity: 0.3 }]}>
      <ChevronIcon direction={dir} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, paddingTop: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  input: {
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
  inputError: { borderColor: colors.danger },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginTop: space.xs },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.textDim },
  select: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  selectText: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  options: { marginTop: space.sm, padding: space.sm, borderRadius: radius.md, backgroundColor: colors.surface, gap: 2 },
  optionHeader: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 2, color: colors.textDim, textTransform: 'uppercase', marginTop: space.md, marginBottom: 4, marginLeft: space.sm },
  option: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.md, paddingVertical: space.md, borderRadius: radius.sm },
  optionOn: { backgroundColor: colors.surfaceRaised },
  optionText: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  optionSub: { fontFamily: fonts.mono, fontSize: 12, color: colors.amber },
  twoCol: { flexDirection: 'row', gap: space.lg },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: radius.md, padding: 4 },
  step: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  capo: { fontFamily: fonts.monoBold, fontSize: 18, color: colors.text },
  segment: { flexDirection: 'row', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: space.sm },
  segmentOn: { backgroundColor: colors.amber },
  segmentText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: colors.surface },
  fileName: { flex: 1, fontFamily: fonts.mono, fontSize: 14, color: colors.amber },
  remove: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
  tabInput: { fontFamily: fonts.mono, fontSize: 13, minHeight: 140, textAlignVertical: 'top' },
});
