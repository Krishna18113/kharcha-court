import { useEffect, useRef, type RefObject } from "react";
import { beat, performanceTrack } from "../../lib/performance";

function frame(index: number) {
  return (index % 3) * 50 + "% " + Math.floor(index / 3) * 50 + "%";
}

export function Actor({
  role,
  player,
}: {
  role: number;
  player: RefObject<HTMLAudioElement | null>;
}) {
  const body = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const clip = player.current;
    const torso = body.current,
      head = face.current;
    if (
      !clip ||
      !torso ||
      !head ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let stopped = false,
      request = 0;
    async function sync() {
      // Decode a copy locally so a failed analysis never interrupts audible playback.
      const bytes = Uint8Array.from(atob(clip.src.split(",")[1]), (c) =>
        c.charCodeAt(0),
      );
      const buffer = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(
        bytes.buffer,
      );
      if (stopped) return;
      const track = performanceTrack(
        buffer.getChannelData(0),
        buffer.sampleRate,
        role,
      );
      const tick = () => {
        if (stopped || player.current !== clip) return;
        const pose = track[Math.floor(clip.currentTime / beat)];
        torso.style.backgroundPosition = frame(pose?.hand ?? 0);
        head.style.backgroundPosition = frame(pose?.mouth ?? 0);
        if (!clip.ended) request = requestAnimationFrame(tick);
      };
      tick();
    }
    void sync().catch(() => {
      /* Leave the still portrait visible on unsupported browsers. */
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(request);
    };
  }, [role, player]);
  const image = { backgroundImage: "url(/actor-" + role + ".webp)" };
  return (
    <div className="actor" ref={body} style={image}>
      <div
        ref={face}
        style={{
          ...image,
          maskImage: `radial-gradient(ellipse 12% 20% at ${[50, 53, 52][role]}% ${[44, 47, 41][role]}%, black 72%, transparent 100%)`,
        }}
      />
    </div>
  );
}
