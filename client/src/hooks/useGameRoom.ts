import { useCallback, useEffect, useState } from "react";
import { useSocket } from "@/hooks/useSocket";
import { useAuth } from "@/hooks/useAuth";
import type {
  Cell,
  FoundWord,
  MousePosition,
  Player,
  PlayerScore,
  RoomState,
} from "@/components/game/types";

type JoinResponse = { error: string } | { room: RoomState; player: Player };

const MOUSE_EMIT_INTERVAL_MS = 50;
const FLASH_DURATION_MS = 2000;

const toScore = (p: Player): PlayerScore => ({ username: p.username, score: p.score, color: p.color });

/**
 * Conecta la página de juego con la sala en el servidor: se une al conectar,
 * escucha los eventos de Socket.IO y expone el estado y las acciones de la partida.
 */
export function useGameRoom(roomId: string | undefined) {
  const { socket, connected } = useSocket();
  const { user } = useAuth();

  const [room, setRoom] = useState<RoomState | null>(null);
  const [myColor, setMyColor] = useState("#7c3aed");
  const [error, setError] = useState("");
  const [scores, setScores] = useState<PlayerScore[]>([]);
  const [gameResult, setGameResult] = useState<PlayerScore[] | null>(null);
  const [flash, setFlash] = useState<Omit<FoundWord, "cells"> | null>(null);
  const [remoteCursors, setRemoteCursors] = useState<Map<string, MousePosition>>(new Map());

  // Unirse a la sala y escuchar eventos
  useEffect(() => {
    if (!socket || !connected || !roomId) return;

    socket.emit("room:join", roomId, (res: JoinResponse) => {
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setRoom(res.room);
      setMyColor(res.player.color);
      setScores(res.room.players.map(toScore));
    });

    socket.on("player:joined", (player: Player) => {
      setRoom((prev) => (prev ? { ...prev, players: [...prev.players, player] } : prev));
      setScores((prev) => [...prev, toScore(player)]);
    });

    socket.on("player:left", ({ socketId, players }: { socketId: string; players: Player[] }) => {
      setRoom((prev) => (prev ? { ...prev, players } : prev));
      setRemoteCursors((prev) => {
        const next = new Map(prev);
        next.delete(socketId);
        return next;
      });
      setScores(players.map(toScore));
    });

    socket.on("game:started", (roomState: RoomState) => {
      setRoom(roomState);
    });

    socket.on("game:mouse", ({ socketId, x, y }: { socketId: string } & MousePosition) => {
      setRemoteCursors((prev) => new Map(prev).set(socketId, { x, y }));
    });

    let flashTimeout: ReturnType<typeof setTimeout> | undefined;
    socket.on("game:word-found", (data: FoundWord & { scores: PlayerScore[] }) => {
      setRoom((prev) => (prev ? { ...prev, foundWords: [...prev.foundWords, data] } : prev));
      setScores(data.scores);
      setFlash({ word: data.word, playerName: data.playerName, color: data.color });
      clearTimeout(flashTimeout);
      flashTimeout = setTimeout(() => setFlash(null), FLASH_DURATION_MS);
    });

    socket.on("game:finished", ({ scores }: { scores: PlayerScore[] }) => {
      setGameResult(scores);
      setRoom((prev) => (prev ? { ...prev, status: "finished" } : prev));
    });

    return () => {
      clearTimeout(flashTimeout);
      socket.off("player:joined");
      socket.off("player:left");
      socket.off("game:started");
      socket.off("game:mouse");
      socket.off("game:word-found");
      socket.off("game:finished");
    };
  }, [socket, connected, roomId]);

  // Enviar la posición del ratón (limitada a una cada 50 ms)
  useEffect(() => {
    if (!socket || !roomId) return;

    let lastEmit = 0;
    const handleMouseMove = (e: MouseEvent) => {
      const now = Date.now();
      if (now - lastEmit < MOUSE_EMIT_INTERVAL_MS) return;
      lastEmit = now;
      socket.emit("game:mouse", { roomId, x: e.clientX, y: e.clientY });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [socket, roomId]);

  const startGame = useCallback(() => {
    if (socket && roomId) socket.emit("game:start", roomId);
  }, [socket, roomId]);

  const submitSelection = useCallback(
    (cells: Cell[]) => {
      if (socket && roomId) socket.emit("game:select", { roomId, cells }, () => {});
    },
    [socket, roomId]
  );

  return {
    connected,
    room,
    error,
    myColor,
    isHost: !!room && room.createdBy === user?.username,
    scores,
    gameResult,
    flash,
    remoteCursors,
    startGame,
    submitSelection,
  };
}
