import { AudioContext, type AudioBuffer } from 'react-native-audio-api';

import { renderPluck } from '@/domain/pluck';

let ctx: AudioContext | null = null;
const cache = new Map<string, AudioBuffer>();

function context(): AudioContext {
  ctx ??= new AudioContext();
  return ctx;
}

/** A plucked-string note, rendered once per pitch and length and then reused. */
function buffer(c: AudioContext, hz: number, seconds: number): AudioBuffer {
  const key = `${hz.toFixed(3)}:${seconds}`;
  let b = cache.get(key);
  if (!b) {
    const data = renderPluck(hz, c.sampleRate, { seconds });
    b = c.createBuffer(1, data.length, c.sampleRate);
    b.copyToChannel(data, 0, 0);
    if (cache.size > 64) cache.clear();
    cache.set(key, b);
  }
  return b;
}

/** Plays one plucked note `delay` seconds from now. */
function pluck(c: AudioContext, hz: number, delay: number, seconds: number) {
  const src = c.createBufferSource();
  src.buffer = buffer(c, hz, seconds);
  const gain = c.createGain();
  gain.gain.value = 0.9;
  src.connect(gain);
  gain.connect(c.destination);
  src.start(c.currentTime + delay);
}

/** Plays a reference note at `hz`, sounding like a plucked guitar string. */
export function playReferenceTone(hz: number, seconds = 2.5) {
  pluck(context(), hz, 0, seconds);
}

/** Plays each string in turn, low to high, like a slow strum. */
export function playStrum(hz: number[], gapSeconds = 0.45, seconds = 2.5) {
  const c = context();
  // Render everything first so the notes keep an even spacing.
  hz.forEach((f) => buffer(c, f, seconds));
  hz.forEach((f, i) => pluck(c, f, 0.05 + i * gapSeconds, seconds));
}
