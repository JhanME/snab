import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useGameRoom } from "@/hooks/useGameRoom";
import { useElapsedTime, formatTime } from "@/hooks/useElapsedTime";
import { Button } from "@/components/ui/button";
import { Grid } from "@/components/game/Grid";
import { WordList } from "@/components/game/WordList";
import { Scoreboard } from "@/components/game/Scoreboard";
import { MatchResult } from "@/components/game/MatchResult";
import { LocalCursor, RemoteCursors } from "@/components/game/Cursors";

export default function Game() {
  const { roomId } = useParams<{ roomId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    connected,
    room,
    error,
    myColor,
    isHost,
    scores,
    gameResult,
    flash,
    remoteCursors,
    startGame,
    submitSelection,
  } = useGameRoom(roomId);
  const elapsed = useElapsedTime(room?.status === "playing");
  const [copied, setCopied] = useState(false);

  const goToLobby = () => navigate("/lobby");

  const copyInviteLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/join/${roomId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 font-mono text-sm mb-4">{error}</p>
          <button onClick={goToLobby} className="font-mono text-xs uppercase tracking-widest text-accent">
            &larr; Back to lobby
          </button>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground animate-pulse">Connecting to session...</p>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-background text-foreground cursor-none"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.03) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }}
    >
      <RemoteCursors cursors={remoteCursors} players={room.players} />
      <LocalCursor color={myColor} label={user?.username} />

      {/* Aviso de palabra encontrada */}
      {flash && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-40">
          <div className="px-6 py-3 border text-foreground font-mono text-xs uppercase tracking-widest" style={{ borderColor: flash.color, backgroundColor: flash.color + "15" }}>
            {flash.playerName} found "{flash.word}"
          </div>
        </div>
      )}

      {/* Navbar */}
      <nav className="border-b border-border px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <span className="text-foreground font-bold text-lg tracking-tight">SNAB</span>
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Home</span>
          <span className="font-mono text-xs uppercase tracking-widest text-accent border-b border-accent pb-1">Lobby</span>
        </div>
        <div className="flex items-center gap-6">
          <span className="font-mono text-xs uppercase tracking-widest text-foreground">Sopa de letras</span>
          <button
            onClick={goToLobby}
            className="font-mono text-[10px] uppercase tracking-widest border border-border px-4 py-2 text-muted-foreground hover:text-foreground hover:border-text-muted transition-colors"
          >
            &larr; Back to lobby
          </button>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${connected ? "bg-teal" : "bg-red-500"}`} />
            <div className="w-7 h-7 rounded-full border border-border flex items-center justify-center">
              <span className="text-[10px] text-foreground font-mono">{user?.username?.charAt(0).toUpperCase()}</span>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex h-[calc(100vh-53px)]">
        {/* Área principal */}
        <div className="flex-1 flex flex-col">
          {/* Barra superior: progreso y tiempo */}
          <div className="border-b border-border px-8 py-4 flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                {room.status === "waiting" ? "Waiting for players" : "Session active"}
              </p>
              <p className="text-foreground text-2xl font-bold mt-1">
                {room.foundWords.length}/{room.words.length}
              </p>
            </div>
            {room.status === "playing" && (
              <div className="text-right">
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Time elapsed</p>
                <p className="text-accent text-2xl font-bold font-mono mt-1">{formatTime(elapsed)}</p>
              </div>
            )}
          </div>

          <div className="flex-1 flex flex-col items-center justify-center px-8 py-6">
            {room.status === "waiting" && (
              <div className="mb-6 text-center space-y-4">
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  Waiting for host to start...
                </p>
                <div className="flex items-center gap-3 justify-center">
                  {isHost && (
                    <Button onClick={startGame} className="font-mono text-xs uppercase tracking-widest">
                      Start game
                    </Button>
                  )}
                  <Button
                    variant={copied ? "secondary" : "outline"}
                    onClick={copyInviteLink}
                    className="font-mono text-xs uppercase tracking-widest"
                  >
                    {copied ? "Link copied!" : "Invite friend"}
                  </Button>
                </div>
              </div>
            )}

            {gameResult && <MatchResult results={gameResult} onBack={goToLobby} />}

            <Grid
              grid={room.grid}
              size={room.size}
              foundWords={room.foundWords}
              myColor={myColor}
              enabled={room.status === "playing"}
              onSelect={submitSelection}
            />

            <WordList words={room.words} foundWords={room.foundWords} />
          </div>
        </div>

        {/* Barra lateral */}
        <div className="w-72 border-l border-border flex flex-col">
          <Scoreboard scores={scores} status={room.status} />

          <div className="p-6 mt-auto border-t border-border">
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Session</p>
            <p className="font-mono text-xs text-foreground">{room.id}</p>
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mt-3 mb-2">Status</p>
            <p className="font-mono text-xs text-accent uppercase">{room.status}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
