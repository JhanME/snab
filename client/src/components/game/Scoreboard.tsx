import type { PlayerScore, RoomState } from "./types";

interface ScoreboardProps {
  scores: PlayerScore[];
  status: RoomState["status"];
  maxPlayers?: number;
}

export function Scoreboard({ scores, status, maxPlayers = 4 }: ScoreboardProps) {
  return (
    <div className="p-6 border-b border-border">
      <div className="flex items-center justify-between mb-4">
        <p className="font-mono text-[10px] uppercase tracking-widest text-foreground">Active players</p>
        <span className="font-mono text-[10px] uppercase tracking-widest text-accent border border-teal/30 px-1.5 py-0.5">
          {scores.length}/{maxPlayers}
        </span>
      </div>
      <div className="space-y-3">
        {scores.map((p) => (
          <div key={p.username} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full border border-border bg-background-card flex items-center justify-center relative">
                <span className="text-[10px] font-mono text-foreground">{p.username.charAt(0).toUpperCase()}</span>
                <div
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-background"
                  style={{ backgroundColor: p.color }}
                />
              </div>
              <div>
                <p className="text-foreground text-xs font-medium uppercase">{p.username}</p>
                <p className="font-mono text-[10px] text-muted-foreground uppercase">
                  {status === "playing" ? "Searching..." : "Ready"}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm font-bold" style={{ color: p.color }}>{p.score}</p>
              <p className="font-mono text-[10px] text-muted-foreground uppercase">Score</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
