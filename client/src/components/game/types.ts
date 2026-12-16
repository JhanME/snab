export type Cell = [number, number];

export interface Player {
  socketId: string;
  username: string;
  color: string;
  score: number;
  cursor: { row: number; col: number } | null;
}

export interface FoundWord {
  word: string;
  playerName: string;
  color: string;
  cells: Cell[];
}

export interface RoomState {
  id: string;
  grid: string[][];
  size: number;
  words: string[];
  foundWords: FoundWord[];
  players: Player[];
  status: "waiting" | "playing" | "finished";
  createdBy: string;
}

export interface PlayerScore {
  username: string;
  score: number;
  color: string;
}

export interface MousePosition {
  x: number;
  y: number;
}
