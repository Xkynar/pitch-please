import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { addAttachments, deleteAttachment, openAttachment, shareAttachment, useAttachments } from '@/data/attachments';
import { fileBadge, formatBytes, type Attachment } from '@/domain/attachment';
import { colors, fonts, radius, space } from '@/theme';

import { PlusIcon } from './icons';
import { Button, SectionLabel } from './ui';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** The song's files (PDF tabs, photos of chord sheets...): open, share, remove, attach more. */
export function AttachmentList({ songId }: { songId: string }) {
  const files = useAttachments(songId);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(message(e));
    }
  };

  return (
    <>
      <SectionLabel>Files</SectionLabel>
      {files.length === 0 && <Text style={styles.dim}>Keep the song&apos;s PDF tab, sheet music or photos here.</Text>}
      <View style={{ gap: space.sm }}>
        {files.map((f) => (
          <Row
            key={f.id}
            file={f}
            confirming={confirm === f.id}
            onOpen={() => run(() => openAttachment(f))}
            onShare={() => run(() => shareAttachment(f))}
            onRemove={() => {
              if (confirm !== f.id) return setConfirm(f.id);
              setConfirm(null);
              run(() => deleteAttachment(f));
            }}
          />
        ))}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
      <Button
        label={files.length ? 'Attach more files' : 'Attach files'}
        icon={<PlusIcon color={colors.text} size={18} />}
        style={{ marginTop: space.md }}
        onPress={() => run(() => addAttachments(songId))}
      />
    </>
  );
}

function Row({
  file,
  confirming,
  onOpen,
  onShare,
  onRemove,
}: {
  file: Attachment;
  confirming: boolean;
  onOpen: () => void;
  onShare: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onOpen}
        style={({ pressed }) => [styles.main, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`Open ${file.name}`}>
        <View style={[styles.badge, file.mimeType === 'application/pdf' && styles.badgePdf]}>
          <Text style={styles.badgeText}>{fileBadge(file.name)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={2}>
            {file.name}
          </Text>
          <Text style={styles.size}>{formatBytes(file.size)}</Text>
        </View>
      </Pressable>
      <Pressable onPress={onShare} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Share ${file.name}`}>
        <Text style={styles.action}>Share</Text>
      </Pressable>
      <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" accessibilityLabel={confirming ? `Tap again to remove ${file.name}` : `Remove ${file.name}`}>
        <Text style={[styles.action, { color: colors.danger }]}>{confirming ? 'Sure?' : 'Remove'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { fontFamily: fonts.regular, fontSize: 14, color: colors.textDim },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginTop: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingRight: space.md, borderRadius: radius.md, backgroundColor: colors.surface },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  badge: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  badgePdf: { backgroundColor: 'rgba(245,165,36,0.15)' },
  badgeText: { fontFamily: fonts.mono, fontSize: 11, color: colors.amber, letterSpacing: 0.5 },
  name: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  size: { fontFamily: fonts.mono, fontSize: 12, color: colors.textDim, marginTop: 2 },
  action: { fontFamily: fonts.medium, fontSize: 13, color: colors.textDim },
});
