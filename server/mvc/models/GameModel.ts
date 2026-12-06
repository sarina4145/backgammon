import fs from 'node:fs';
import path from 'node:path';
import type { EngineGameState } from '../services/BackgammonEngine.ts';

export type GameStatus = 'waiting' | 'playing' | 'finished';

export interface GameRecord {
  room_code: string;
  host_token: string;
  guest_token: string | null;
  status: GameStatus;
  state: EngineGameState;
  created_at: string;
  updated_at: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'games.json');

export class GameModel {
  private games = new Map<string, GameRecord>();

  constructor() {
    this.loadFromDisk();
  }

  private assertSafeStorePath(): void {
    if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid storage path configuration.');
    }
  }

  private loadFromDisk(): void {
    try {
      this.assertSafeStorePath();
      if (!fs.existsSync(STORE_PATH)) return;
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      if (!raw.trim()) return;
      const parsed = JSON.parse(raw) as Record<string, GameRecord>;
      if (parsed && typeof parsed === 'object') {
        for (const [code, record] of Object.entries(parsed)) {
          if (record && typeof record.room_code === 'string') {
            this.games.set(code.toUpperCase(), record);
          }
        }
      }
    } catch {
      // Start cleanly with an empty store if disk data is missing or corrupted
      this.games.clear();
    }
  }

  private saveToDisk(): void {
    try {
      this.assertSafeStorePath();
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const serialized = JSON.stringify(
        Object.fromEntries(this.games.entries()),
        null,
        2
      );
      const tempPath = `${STORE_PATH}.tmp`;
      fs.writeFileSync(tempPath, serialized, 'utf8');
      fs.renameSync(tempPath, STORE_PATH);
    } catch {
      // Non-fatal in read-only or ephemeral environments; in-memory Map stays authoritative
    }
  }

  create(roomCode: string, hostToken: string, state: EngineGameState): void {
    const code = roomCode.toUpperCase();
    const now = new Date().toISOString();
    this.games.set(code, {
      room_code: code,
      host_token: hostToken,
      guest_token: null,
      status: 'waiting',
      state: structuredClone(state),
      created_at: now,
      updated_at: now,
    });
    this.saveToDisk();
  }

  findByCode(roomCode: string): GameRecord | null {
    const record = this.games.get(roomCode.toUpperCase());
    return record ? structuredClone(record) : null;
  }

  join(roomCode: string, guestToken: string): boolean {
    const code = roomCode.toUpperCase();
    const record = this.games.get(code);
    if (!record || record.guest_token !== null || record.status !== 'waiting') {
      return false;
    }
    record.guest_token = guestToken;
    record.status = 'playing';
    record.updated_at = new Date().toISOString();
    this.saveToDisk();
    return true;
  }

  updateState(roomCode: string, state: EngineGameState): void {
    const code = roomCode.toUpperCase();
    const record = this.games.get(code);
    if (!record) return;
    record.state = structuredClone(state);
    record.status = state.winner === null ? 'playing' : 'finished';
    record.updated_at = new Date().toISOString();
    this.saveToDisk();
  }
}
