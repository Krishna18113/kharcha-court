import { Actor } from "./Actor";
import type { RefObject } from "react";
const positions = ["85%", "15%", "50%"];
export function Portrait({ role }: { role: number }) {
  return (
    <span
      aria-hidden
      className="courtPortrait"
      style={{ backgroundPosition: positions[role] + " 34%" }}
    />
  );
}

export function Bench({
  role,
  caption,
  player,
}: {
  role?: number;
  caption?: string;
  player?: RefObject<HTMLAudioElement | null>;
}) {
  const focus = role === undefined ? undefined : positions[role];
  return (
    <div
      className="courtScene"
      aria-hidden
      style={{
        backgroundImage: focus
          ? `radial-gradient(ellipse 36% 92% at ${focus} 40%, transparent 20%, #140806a8 100%),url(/hearing.webp)`
          : undefined,
      }}
    >
      {player && role !== undefined && <Actor role={role} player={player} />}
      {caption && (
        <strong style={{ left: player ? "50%" : focus }}>{caption}</strong>
      )}
    </div>
  );
}
