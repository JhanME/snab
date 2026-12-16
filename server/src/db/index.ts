import { mkdirSync } from "fs";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "./schema.js";

// La BD no se versiona: se crea al arrancar si no existe.
mkdirSync("data", { recursive: true });

const sqlite = new Database("data/snab.db");
sqlite.pragma("journal_mode = WAL");

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    username text NOT NULL,
    email text NOT NULL,
    password text NOT NULL,
    created_at text NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users (username);
  CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (email);
`);

export const db = drizzle(sqlite, { schema });
