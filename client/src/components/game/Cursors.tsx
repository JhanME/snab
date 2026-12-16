import { useEffect, useState } from "react";
import type { MousePosition, Player } from "./types";

interface CursorProps {
  position: MousePosition;
  color: string;
  label: string | undefined;
  className?: string;
}

function Cursor({ position, color, label, className = "" }: CursorProps) {
  return (
    <div className={`pointer-events-none fixed z-50 ${className}`} style={{ left: position.x, top: position.y }}>
      <svg width="18" height="18" viewBox="0 0 20 20" fill={color}>
        <path d="M0 0L20 8L10 10L8 20L0 0Z" />
      </svg>
      <span
        className="font-mono text-[10px] uppercase tracking-widest px-1.5 py-0.5 ml-1 whitespace-nowrap"
        style={{ backgroundColor: color, color: "#fff" }}
      >
        {label}
      </span>
    </div>
  );
}

interface RemoteCursorsProps {
  cursors: Map<string, MousePosition>;
  players: Player[];
}

export function RemoteCursors({ cursors, players }: RemoteCursorsProps) {
  return (
    <>
      {Array.from(cursors.entries()).map(([socketId, position]) => {
        const player = players.find((p) => p.socketId === socketId);
        return (
          <Cursor
            key={socketId}
            position={position}
            color={player?.color ?? "#888"}
            label={player?.username ?? "???"}
            className="transition-all duration-75"
          />
        );
      })}
    </>
  );
}

/** Cursor propio: sigue al ratón sin volver a renderizar el resto de la página. */
export function LocalCursor({ color, label }: { color: string; label: string | undefined }) {
  const [position, setPosition] = useState<MousePosition | null>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => setPosition({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return position ? <Cursor position={position} color={color} label={label} /> : null;
}
