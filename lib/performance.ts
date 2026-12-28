// One pose per 60 ms. Frame numbers address the three-by-three cast sheets.
export const beat = 0.06;
export function performanceTrack(
  samples: Float32Array,
  rate: number,
  role: number,
) {
  const width = Math.max(1, Math.round(rate * beat));
  const levels = [];
  let peak = 0;
  for (let start = 0; start < samples.length; start += width) {
    let power = 0,
      change = 0;
    const end = Math.min(samples.length, start + width);
    for (let i = start; i < end; i++) {
      power += samples[i] ** 2;
      change += (samples[i] - (samples[i - 1] ?? 0)) ** 2;
    }
    const rms = Math.sqrt(power / (end - start));
    peak = Math.max(peak, rms);
    levels.push({ rms, brightness: change / (power || 1) });
  }
  let hand = 0,
    target = 0,
    rest = 0;
  return levels.map(({ rms, brightness }, i) => {
    const energy = rms / Math.max(peak, 0.01);
    // Soft consonants, rounded vowels and progressively wider jaw openings.
    const mouth =
      energy < 0.075
        ? 0
        : energy < 0.23 || brightness > 0.32
          ? 1
          : brightness < 0.012
            ? 3
            : energy < 0.55
              ? 5
              : 2;
    if (rest > 0) rest--;
    if (!rest && energy > 0.38) {
      target = energy > 0.68 || role === 2 ? 8 : 5;
      rest = [34, 28, 48][role];
    }
    if (rest < 15 || levels.length - i <= 9) target = 0;
    hand += Math.sign(target - hand);
    return { mouth, hand };
  });
}
