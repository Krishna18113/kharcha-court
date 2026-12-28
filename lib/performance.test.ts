import { expect, test } from "vitest";
import { performanceTrack } from "./performance";
test.each([0, 1, 2])(
  "actor %i rests in silence and gestures on speech",
  (role) => {
    const samples = new Float32Array(24000);
    for (let i = 4800; i < 14400; i++) samples[i] = Math.sin(i * 0.24);
    const track = performanceTrack(samples, 16000, role);
    expect(track[0]).toEqual({ mouth: 0, hand: 0 });
    expect(track.some((p) => p.mouth === 2 && p.hand === 8)).toBe(true);
    expect(track.at(-1)).toEqual({ mouth: 0, hand: 0 });
    expect(
      track.every((p, i) => Math.abs(p.hand - (track[i - 1]?.hand ?? 0)) <= 1),
    ).toBe(true);
  },
);
