# Arquitectura de Snab

Este documento describe la arquitectura actual de **Snab** (sopa de letras multijugador en tiempo real), las decisiones que la sostienen y la deuda técnica conocida.

## 1. Visión general

```
┌──────────────────────────┐        HTTP /api/*         ┌──────────────────────────────┐
│  Cliente (React + Vite)  │ ─────────────────────────▶ │  Servidor (Express)          │
│  :5173                   │                            │  :3001                       │
│                          │   WebSocket /socket.io     │  ┌────────────────────────┐  │
│  AuthContext ──JWT──┐    │ ◀────────────────────────▶ │  │ Socket.IO (game.ts)    │  │
│  SocketContext ◀────┘    │                            │  └──────────┬─────────────┘  │
└──────────────────────────┘                            │             │                │
                                                        │  ┌──────────▼─────────────┐  │
                                                        │  │ Estado en memoria      │  │
                                                        │  │ Map<roomId, Room>      │  │
                                                        │  └────────────────────────┘  │
                                                        │  ┌────────────────────────┐  │
                                                        │  │ SQLite + Drizzle       │  │
                                                        │  │ (solo usuarios)        │  │
                                                        │  └────────────────────────┘  │
                                                        └──────────────────────────────┘
```

Monorepo con tres `package.json`:

| Paquete  | Rol |
|----------|-----|
| `/`      | Orquestación de desarrollo (`concurrently`) |
| `server/`| API REST de autenticación + servidor de juego en tiempo real |
| `client/`| SPA React; en desarrollo Vite proxea `/api` y `/socket.io` a `:3001` |

## 2. Servidor

### 2.1 Capas

| Capa | Archivo | Responsabilidad |
|------|---------|-----------------|
| Entrada | `src/index.ts` | Crea Express + HTTP server + Socket.IO, CORS, middleware de auth del socket |
| REST | `src/routes/auth.ts` | `register`, `login`, `guest`, `me` |
| Seguridad | `src/middleware/auth.ts` | Firma/verificación JWT (7 días), middleware Express, tipo `TokenPayload` |
| Transporte en tiempo real | `src/socket/game.ts` | Traduce eventos Socket.IO a operaciones de dominio y difunde resultados |
| Dominio | `src/games/word-search.ts` | Generación de cuadrícula, colocación de palabras, jugadores, validación de selección |
| Persistencia | `src/db/` | SQLite (`better-sqlite3`, modo WAL) + Drizzle; tabla `users` |

Regla de dependencias: `index → routes/socket → games/db → (nada)`. La capa de dominio (`games/`) no conoce Socket.IO ni Express; mantener esa separación al añadir nuevos juegos.

### 2.2 Modelo de datos

**Persistente (SQLite)** — `users(id, username UNIQUE, email UNIQUE, password bcrypt, created_at)`.

**Volátil (memoria)** — `rooms: Map<string, WordSearchState>`:

```ts
WordSearchState {
  id, grid: string[][], size: 12, words: string[7],
  foundWords: FoundWord[], players: Map<socketId, Player>,
  status: "waiting" | "playing" | "finished", createdBy: username
}
```

Las salas, partidas y puntajes se pierden al reiniciar el servidor, y el servidor no puede escalar horizontalmente sin un adaptador compartido (p. ej. Redis).

### 2.3 Autenticación

1. El cliente obtiene un JWT vía REST (usuario registrado o invitado).
2. Se guarda en `localStorage` y se envía como `Bearer` en REST y como `handshake.auth.token` en Socket.IO.
3. `io.use(...)` rechaza conexiones sin token válido y deja el payload en `socket.data.user`.

Invitados: `id = null`, `isGuest = true`; su identidad de jugador es el `socket.id`.

### 2.4 Protocolo Socket.IO

| Evento (cliente → servidor) | Respuesta / difusión |
|-----------------------------|----------------------|
| `room:create(cb)` | `cb({ roomId, room, player })` |
| `room:join(roomId, cb)` | `cb({ room, player })` o `cb({ error })`; difunde `player:joined` |
| `game:start(roomId)` | Solo el host; difunde `game:started` |
| `game:cursor({roomId,row,col})` | Difunde `game:cursor:update` |
| `game:mouse({roomId,x,y})` | Difunde `game:mouse` |
| `game:select({roomId,cells}, cb)` | `cb({found})`; difunde `game:word-found` y, si terminó, `game:finished` |
| `disconnect` | Difunde `player:left`; borra la sala si queda vacía |

El servidor es la autoridad: valida las selecciones y asigna los puntos.

## 3. Cliente

| Carpeta | Responsabilidad |
|---------|-----------------|
| `App.tsx` | Rutas: públicas (`/`, `/login`, `/register`), protegidas (`/lobby`, `/game/:roomId`) dentro de `SocketProvider`, y `/join/:roomId` |
| `hooks/useAuth.tsx` | `AuthContext`; valida el token con `/auth/me` al montar |
| `hooks/useSocket.ts` | `SocketContext`; abre la conexión autenticada |
| `lib/api.ts` | `apiGet` / `apiPost` con token |
| `lib/socket.ts` | Socket singleton (duplica a `useSocket`; ver deuda técnica) |
| `hooks/useGameRoom.ts` | Estado de la partida: unión a la sala, eventos Socket.IO, acciones `startGame` / `submitSelection` |
| `pages/` | Pantallas; `Game.tsx` solo compone hooks y componentes de juego |
| `components/game/` | `Grid` (con la lógica de selección), `WordList`, `Scoreboard`, `MatchResult`, `Cursors` y tipos compartidos |
| `components/ui/` | Componentes shadcn/ui |

## 4. Deuda técnica y riesgos detectados

### Correctitud / robustez del servidor
- **Validación de `game:select`**: `checkWord` no comprueba que las celdas estén dentro de la cuadrícula ni que formen una línea recta contigua. Una celda fuera de rango lanza `TypeError` dentro del handler; un cliente puede enviar celdas dispersas que deletreen la palabra.
- **Palabras no colocadas**: `placeWord` devuelve `false` tras 100 intentos pero el resultado se ignora; la palabra queda en `words`, no está en la cuadrícula y la partida nunca puede terminar.
- **Host por `username`**: `createdBy` y la comprobación de `game:start` usan el nombre de usuario; si el host se desconecta no hay transferencia de host. `game:start` tampoco verifica el estado actual de la sala.
- **Eventos sin verificar pertenencia**: `game:cursor` y `game:mouse` difunden a cualquier `roomId` sin comprobar que el socket esté en esa sala.
- **Colores repetidos**: el color se asigna por `players.size`, por lo que tras una salida dos jugadores pueden compartir color.

### Configuración / seguridad
- `JWT_SECRET` tiene un valor por defecto en código; debe ser obligatorio en producción.
- CORS fijo a `http://localhost:5173`; mover a variable de entorno.
- La ruta de la BD (`data/snab.db`) es relativa al directorio de trabajo.

### Repositorio
- Las BD de `server/data/` ya no se versionan, pero siguen en el historial de git (incluidos los hashes de contraseñas).
- Archivo vacío `git` en la raíz y `.claude/settings.local.json` versionados.
- `CLAUDE.md` está en `.gitignore` pero ya está versionado.
- El README muestra la raíz como `web-cob/`.

### Cliente
- Dos fuentes de socket (`lib/socket.ts` y `useSocket`); unificar en el contexto.

## 5. Dirección propuesta

1. **Endurecer el dominio**: validar celdas (rango + línea recta), garantizar que todas las palabras se colocan (reintentar o descartar), identificar al host por id de jugador.
2. **Configuración por entorno**: `JWT_SECRET`, `CORS_ORIGIN`, `DB_PATH`, `PORT`.
3. **Limpieza del repo**: sacar archivos locales (`git`, `.claude/settings.local.json`) del control de versiones.
4. **Abstracción de juegos**: la estructura `games/` permite añadir nuevos modos; definir una interfaz común (`createRoom`, `applyMove`, `isFinished`, `serialize`) para que `socket/` no dependa de la sopa de letras.
5. **Persistencia opcional**: guardar resultados de partidas (tabla `matches`) si se requiere historial o ranking; adaptador Redis para Socket.IO si se escala a varias instancias.
6. **Pruebas**: el dominio (`word-search.ts`) es puro y es el primer candidato para tests unitarios.
