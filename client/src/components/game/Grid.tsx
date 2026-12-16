import { useEffect, useMemo, useState } from "react";
import type { Cell, FoundWord } from "./types";

interface GridProps {
  grid: string[][];
  size: number;
  foundWords: FoundWord[];
  myColor: string;
  /** Si es false no se puede seleccionar (partida no iniciada o terminada). */
  enabled: boolean;
  onSelect: (cells: Cell[]) => void;
}

const cellKey = (r: number, c: number) => `${r},${c}`;

/** Celdas en línea desde `start` en la dirección de `target`. */
function lineCells([startR, startC]: Cell, [row, col]: Cell): Cell[] {
  const dr = Math.sign(row - startR);
  const dc = Math.sign(col - startC);
  const steps = Math.max(Math.abs(row - startR), Math.abs(col - startC));
  const cells: Cell[] = [];
  for (let i = 0; i <= steps; i++) cells.push([startR + dr * i, startC + dc * i]);
  return cells;
}

export function Grid({ grid, size, foundWords, myColor, enabled, onSelect }: GridProps) {
  // null = no hay selección en curso
  const [selection, setSelection] = useState<Cell[] | null>(null);

  const foundColors = useMemo(() => {
    const map = new Map<string, string>();
    for (const fw of foundWords) {
      for (const [r, c] of fw.cells) map.set(cellKey(r, c), fw.color);
    }
    return map;
  }, [foundWords]);

  const selectedSet = useMemo(
    () => new Set((selection ?? []).map(([r, c]) => cellKey(r, c))),
    [selection]
  );

  // Soltar el botón en cualquier parte de la ventana termina la selección
  useEffect(() => {
    if (!selection) return;
    const handleMouseUp = () => {
      if (selection.length >= 2) onSelect(selection);
      setSelection(null);
    };
    window.addEventListener("mouseup", handleMouseUp);
    return () => window.removeEventListener("mouseup", handleMouseUp);
  }, [selection, onSelect]);

  const handleDown = (r: number, c: number) => {
    if (enabled) setSelection([[r, c]]);
  };

  const handleEnter = (r: number, c: number) => {
    if (selection) setSelection(lineCells(selection[0], [r, c]));
  };

  return (
    <div
      className="grid gap-[1px] select-none bg-border"
      style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
    >
      {grid.map((row, r) =>
        row.map((letter, c) => {
          const key = cellKey(r, c);
          const isSelected = selectedSet.has(key);
          const foundColor = foundColors.get(key);

          return (
            <div
              key={key}
              onMouseDown={() => handleDown(r, c)}
              onMouseEnter={() => handleEnter(r, c)}
              className="w-11 h-11 flex items-center justify-center font-mono text-sm font-medium cursor-none transition-colors"
              style={{
                backgroundColor: isSelected ? myColor + "55" : foundColor ? foundColor + "30" : "#111113",
                color: isSelected ? "#fff" : foundColor ?? "#71717a",
              }}
            >
              {letter}
            </div>
          );
        })
      )}
    </div>
  );
}
