import { useCallback, useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { AudioManager } from 'react-native-audio-api';

/** unknown: not checked yet. ask: never asked, or asked and can ask again. blocked: only Settings can fix it. */
export type MicPermission = 'unknown' | 'granted' | 'ask' | 'blocked';

async function check(): Promise<MicPermission> {
  if (Platform.OS === 'android') {
    return (await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO)) ? 'granted' : 'ask';
  }
  const s = await AudioManager.checkRecordingPermissions();
  return s === 'Granted' ? 'granted' : s === 'Denied' ? 'blocked' : 'ask';
}

/**
 * Microphone permission, checked on mount and whenever the app comes back to the
 * foreground (the user may have changed it in Settings). Requesting is a separate,
 * user-triggered step so the system dialog never races the tuner's start/stop.
 */
export function useMicPermission(): { permission: MicPermission; request: () => Promise<void> } {
  const [permission, setPermission] = useState<MicPermission>('unknown');

  useEffect(() => {
    let alive = true;
    const refresh = () =>
      check()
        .then((p) => alive && setPermission((prev) => (prev === 'blocked' && p === 'ask' ? 'blocked' : p)))
        .catch(() => alive && setPermission('ask'));
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const request = useCallback(async () => {
    if (Platform.OS === 'android') {
      const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
        title: 'Microphone',
        message: 'PitchPlease listens to your guitar to tune it. Audio never leaves your phone.',
        buttonPositive: 'Allow',
      });
      setPermission(
        r === PermissionsAndroid.RESULTS.GRANTED ? 'granted' : r === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ? 'blocked' : 'ask',
      );
      return;
    }
    const s = await AudioManager.requestRecordingPermissions();
    setPermission(s === 'Granted' ? 'granted' : 'blocked');
  }, []);

  return { permission, request };
}
