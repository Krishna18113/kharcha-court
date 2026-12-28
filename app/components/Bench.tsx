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

export function Bench({ role, caption }: { role?: number; caption?: string }) {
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
      {caption && <strong style={{ left: focus }}>{caption}</strong>}
    </div>
  );
}
