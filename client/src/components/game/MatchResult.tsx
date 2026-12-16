import { Button } from "@/components/ui/button";
import type { PlayerScore } from "./types";

interface MatchResultProps {
  results: PlayerScore[];
  onBack: () => void;
}

export function MatchResult({ results, onBack }: MatchResultProps) {
  return (
    <div className="mb-8 border border-border bg-card rounded-lg p-8 w-full max-w-md">
      <p className="font-mono text-[10px] uppercase tracking-widest text-accent mb-4">Match complete</p>
      <div className="space-y-3">
        {results.map((p, i) => (
          <div key={p.username} className="flex items-center justify-between py-2 border-b border-border last:border-0">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-muted-foreground w-4">{i + 1}.</span>
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
              <span className="text-foreground text-sm font-medium uppercase">{p.username}</span>
            </div>
            <span className="font-mono text-sm font-bold" style={{ color: p.color }}>{p.score}</span>
          </div>
        ))}
      </div>
      <Button onClick={onBack} className="w-full mt-6 font-mono text-xs uppercase tracking-widest">
        Back to lobby
      </Button>
    </div>
  );
}
