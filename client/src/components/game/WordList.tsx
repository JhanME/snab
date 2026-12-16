import type { FoundWord } from "./types";

interface WordListProps {
  words: string[];
  foundWords: FoundWord[];
}

export function WordList({ words, foundWords }: WordListProps) {
  return (
    <div className="flex flex-wrap gap-2 mt-6 justify-center">
      {words.map((word) => {
        const found = foundWords.find((f) => f.word === word);
        return (
          <span
            key={word}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1.5 border transition-colors"
            style={
              found
                ? { borderColor: found.color, color: found.color, backgroundColor: found.color + "15", textDecoration: "line-through" }
                : { borderColor: "#1e1e2e", color: "#a1a1aa" }
            }
          >
            {word}
          </span>
        );
      })}
    </div>
  );
}
