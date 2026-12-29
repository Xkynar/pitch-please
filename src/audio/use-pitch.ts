import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioManager, AudioRecorder } from 'react-native-audio-api';

import { detectPitchFast, PitchSmoother } from '@/domain/pitch';

export type MicStatus = 'idle' | 'starting' | 'listening' | 'error';

export interface Reading {
  hz: number;
  clarity: number;
  at: number;
}

const SAMPLE_RATE = 44100;
/** Analysis window: ~93 ms, enough for two periods of a low C (65 Hz). */
const WINDOW = 4096;
/** New samples per callback: the window slides by half, so ~21 readings a second. */
const HOP = 2048;
const MIN_CLARITY = 0.8;

/** If the recorder hasn't started by then, report an error instead of spinning forever. */
const START_TIMEOUT_MS = 6000;

function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${what} timed out`)), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}

/**
 * Streams the microphone and reports the detected pitch while `enabled`.
 * The caller must have microphone permission first (see useMicPermission).
 * Readings below MIN_CLARITY (noise, the attack of a pluck) are dropped; the last
 * good reading stays until a new one arrives. `retry` restarts the mic after an error.
 */
export function usePitch(enabled: boolean): {
  status: MicStatus;
  reading: Reading | null;
  error?: string;
  retry: () => void;
} {
  const [status, setStatus] = useState<MicStatus>('idle');
  const [reading, setReading] = useState<Reading | null>(null);
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const smoother = useRef(new PitchSmoother(3));

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let recorder: AudioRecorder | null = null;
    const ring = new Float32Array(WINDOW);
    smoother.current.reset();

    (async () => {
      setStatus('starting');
      setError(undefined);
      try {
        // iOS: "measurement" turns off the voice processing that would bend the signal.
        AudioManager.setSystemOptions({
          ios: { category: 'playAndRecord', mode: 'measurement', options: ['defaultToSpeaker', 'allowBluetoothA2DP'] },
        });
        recorder = new AudioRecorder();
        recorder.onAudioReady({ sampleRate: SAMPLE_RATE, bufferLength: HOP, channelCount: 1 }, ({ buffer }) => {
          const data = buffer.getChannelData(0);
          if (data.length >= WINDOW) {
            ring.set(data.subarray(data.length - WINDOW));
          } else {
            ring.copyWithin(0, data.length);
            ring.set(data, WINDOW - data.length);
          }
          // ~5-10 ms on the JS thread (a full-rate YIN took ~90 ms and froze the app).
          const r = detectPitchFast(ring, buffer.sampleRate || SAMPLE_RATE);
          if (r && r.clarity >= MIN_CLARITY) {
            setReading({ hz: smoother.current.push(r.hz), clarity: r.clarity, at: Date.now() });
          }
        });
        const res = await withTimeout(recorder.start(), START_TIMEOUT_MS, 'Starting the microphone');
        if (cancelled) return;
        if (res.status === 'error') {
          setError(res.message);
          setStatus('error');
          return;
        }
        setStatus('listening');
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      if (recorder) {
        recorder.clearOnAudioReady();
        recorder.stop().catch(() => {});
      }
    };
  }, [enabled, attempt]);

  return { status: enabled ? status : 'idle', reading, error, retry };
}
