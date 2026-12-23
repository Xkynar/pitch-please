import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { PLAYER_HTML } from '@/tab-player/player-html.generated';
import { colors, fonts, space } from '@/theme';

export type TabSource = { format: 'file'; base64: string } | { format: 'alphatex'; text: string };

export interface LoadedTab {
  title: string;
  artist: string;
  tempo: number;
  /** MIDI numbers, low string first. */
  tuning: number[];
  tracks: string[];
}

type PlayerMessage =
  | { type: 'ready' }
  | { type: 'loaded' } & LoadedTab
  | { type: 'rendered' }
  | { type: 'soundFontLoaded' }
  | { type: 'state'; playing: boolean }
  | { type: 'sound'; value: string }
  | { type: 'error'; message: string };

/**
 * alphaTab in a WebView: renders the tab (hammer-ons, slides, bends...) and plays it with
 * a bundled soundfont. Playback controls are inside the page, so taps there are real user
 * gestures and web audio is allowed to start.
 */
export function TabPlayer({
  source,
  sound = 'auto',
  onLoaded,
  onSoundChange,
}: {
  source: TabSource | null;
  /** 'auto' or a General MIDI guitar program used for guitar tracks. */
  sound?: string;
  onLoaded?: (t: LoadedTab) => void;
  /** The listener picked another sound in the player. */
  onSoundChange?: (sound: string) => void;
}) {
  const web = useRef<WebView<object>>(null);
  const [error, setError] = useState<string | null>(null);
  const sent = useRef(false);

  const sendLoad = useCallback(() => {
    if (!source || !web.current || sent.current) return;
    sent.current = true;
    web.current.injectJavaScript(`window.pp(${JSON.stringify({ type: 'load', ...source, sound })}); true;`);
  }, [source, sound]);

  const onMessage = (e: WebViewMessageEvent) => {
    let msg: PlayerMessage;
    try {
      msg = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (msg.type === 'ready') sendLoad();
    if (msg.type === 'loaded') onLoaded?.(msg);
    if (msg.type === 'error') setError(msg.message);
    if (msg.type === 'sound') onSoundChange?.(msg.value);
  };

  return (
    <View style={styles.wrap}>
      <WebView<object>
        ref={web}
        // An https base URL gives the page a secure origin, which alphaTab's audio worklet and workers need.
        source={{ html: PLAYER_HTML, baseUrl: 'https://pitchplease.local/' }}
        originWhitelist={['*']}
        onMessage={onMessage}
        onLoadEnd={sendLoad}
        javaScriptEnabled
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        setSupportMultipleWindows={false}
        style={styles.web}
      />
      {error && (
        <View style={styles.error}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  web: { flex: 1, backgroundColor: colors.bg },
  error: { position: 'absolute', left: space.lg, right: space.lg, top: space.lg, padding: space.md, borderRadius: 10, backgroundColor: colors.surface },
  errorText: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger },
});
