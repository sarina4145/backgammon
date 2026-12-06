import { playSound } from '../services/SoundService';

export const WHITE = 1 as const;
export const BLACK = -1 as const;
export type PlayerColor = typeof WHITE | typeof BLACK;
export type PointLocation = number | 'bar' | 'off';

export interface BoardPoint {
  count: number;
  color: PlayerColor | null;
}

export interface BackgammonMove {
  from: number | 'bar';
  to: number | 'off';
  die: number;
}

export interface PointLayout {
  x: number;
  sign: number;
  col: number;
  isTop: boolean;
}

export interface ServerGameState {
  board: Array<{ count: number; color: number | null }>;
  bar: Record<string, number>;
  off: Record<string, number>;
  turn: number;
  dice: number[];
  movesRemaining: number[];
  winner?: number | null;
}

export function toPersianDigits(input: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, (d) => digits[Number(d)]);
}

export class BackgammonGame {
  board: BoardPoint[];
  bar: Record<PlayerColor, number>;
  off: Record<PlayerColor, number>;
  turn: PlayerColor;
  dice: number[];
  movesRemaining: number[];

  constructor() {
    this.board = Array(24)
      .fill(0)
      .map(() => ({ count: 0, color: null }));
    this.bar = { [WHITE]: 0, [BLACK]: 0 };
    this.off = { [WHITE]: 0, [BLACK]: 0 };
    this.turn = WHITE;
    this.dice = [];
    this.movesRemaining = [];
    this.setupBoard();
  }

  setupBoard(): void {
    // White moves 0 -> 23 (home = 18..23), Black moves 23 -> 0 (home = 0..5)
    this.setPoint(0, 2, WHITE);
    this.setPoint(11, 5, WHITE);
    this.setPoint(16, 3, WHITE);
    this.setPoint(18, 5, WHITE);

    this.setPoint(23, 2, BLACK);
    this.setPoint(12, 5, BLACK);
    this.setPoint(7, 3, BLACK);
    this.setPoint(5, 5, BLACK);
  }

  setPoint(idx: number, count: number, color: PlayerColor | null): void {
    this.board[idx] = { count, color };
  }

  rollDice(): number[] {
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    this.dice = [d1, d2];
    if (d1 === d2) {
      this.movesRemaining = [d1, d1, d1, d1];
    } else {
      this.movesRemaining = [d1, d2];
    }
    return this.dice;
  }

  setDice(d1: number, d2: number): void {
    this.dice = [d1, d2];
    this.movesRemaining = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
  }

  // All legal single-die moves from one source, each with the die that is used
  getMovesFrom(fromIdx: number | 'bar'): BackgammonMove[] {
    const out: BackgammonMove[] = [];
    if (this.movesRemaining.length === 0) return out;
    const color = this.turn;

    // If player has checkers on bar, they MUST move those first
    if (this.bar[color] > 0 && fromIdx !== 'bar') return out;

    let actualFrom: number;
    if (fromIdx === 'bar') {
      actualFrom = color === WHITE ? -1 : 24;
    } else {
      if (this.board[fromIdx].color !== color) return out;
      actualFrom = fromIdx;
    }

    const uniqueDice = [...new Set(this.movesRemaining)];

    uniqueDice.forEach((die) => {
      const toIdx = actualFrom + die * color;

      // Check for bearing off
      if (this.canBearOff(color) && fromIdx !== 'bar') {
        const beyond = (color === WHITE && toIdx >= 24) || (color === BLACK && toIdx < 0);
        if (beyond && !out.some((m) => m.to === 'off')) {
          const dist = color === WHITE ? 24 - actualFrom : actualFrom + 1;
          const sorted = [...this.movesRemaining].sort((x, y) => x - y);
          const matchingDie = sorted.find(
            (d) => d === dist || (d > dist && this.canOvershoot(color, fromIdx))
          );
          if (matchingDie !== undefined) {
            out.push({ from: fromIdx, to: 'off', die: matchingDie });
          }
        }
      }

      // Normal move
      if (toIdx >= 0 && toIdx < 24) {
        const target = this.board[toIdx];
        if (!target.color || target.color === color || target.count === 1) {
          out.push({ from: fromIdx, to: toIdx, die });
        }
      }
    });

    return out;
  }

  private canOvershoot(color: PlayerColor, from: number): boolean {
    if (color === WHITE) {
      for (let i = 18; i < from; i++) {
        if (this.board[i].color === color) return false;
      }
    } else {
      for (let i = 5; i > from; i--) {
        if (this.board[i].color === color) return false;
      }
    }
    return true;
  }

  getValidMoves(fromIdx: number | 'bar'): Array<number | 'off'> {
    return this.getMovesFrom(fromIdx).map((m) => m.to);
  }

  // Every legal move for the current player (used by the computer)
  getAllMoves(): BackgammonMove[] {
    if (this.bar[this.turn] > 0) return this.getMovesFrom('bar');
    let all: BackgammonMove[] = [];
    for (let i = 0; i < 24; i++) {
      if (this.board[i].color === this.turn) {
        all = all.concat(this.getMovesFrom(i));
      }
    }
    return all;
  }

  hasAnyMove(): boolean {
    if (this.movesRemaining.length === 0) return false;
    if (this.bar[this.turn] > 0) return this.getValidMoves('bar').length > 0;
    for (let i = 0; i < 24; i++) {
      if (this.board[i].color === this.turn && this.getValidMoves(i).length > 0) return true;
    }
    return false;
  }

  canBearOff(color: PlayerColor): boolean {
    if (this.bar[color] > 0) return false;
    const start = color === WHITE ? 0 : 6;
    const end = color === WHITE ? 17 : 23;
    for (let i = start; i <= end; i++) {
      if (this.board[i].color === color) return false;
    }
    return true;
  }

  executeMove(from: number | 'bar', to: number | 'off', dieValue: number): void {
    const color = this.turn;

    // Remove from source
    if (from === 'bar') {
      this.bar[color]--;
    } else {
      this.board[from].count--;
      if (this.board[from].count === 0) this.board[from].color = null;
    }

    // Add to destination
    if (to === 'off') {
      this.off[color]++;
      playSound('move');
    } else {
      const target = this.board[to];
      if (target.color && target.color !== color) {
        // HIT!
        this.bar[target.color]++;
        target.count = 1;
        target.color = color;
        playSound('hit');
      } else {
        target.count++;
        target.color = color;
        playSound('move');
      }
    }

    // Consume die
    const index = this.movesRemaining.indexOf(dieValue);
    if (index !== -1) this.movesRemaining.splice(index, 1);

    if (this.movesRemaining.length === 0) {
      this.turn = this.turn === WHITE ? BLACK : WHITE;
    }
  }
}

// --- Board Layout Mapping ---
// Index 0..11  -> top row,    right to left  (0 = top right, 11 = top left)
// Index 12..23 -> bottom row, left to right  (12 = bottom left, 23 = bottom right)
export function getPointLayout(i: number): PointLayout {
  const isTop = i < 12;
  const col = isTop ? 11 - i : i - 12; // 0..11 from left to right
  const x = col - 5.5 + (col < 6 ? -0.3 : 0.3); // gap for the middle bar
  const sign = isTop ? -1 : 1; // top = -z (far), bottom = +z (near)
  return { x, sign, col, isTop };
}

export function scoreBotMove(game: BackgammonGame, m: BackgammonMove): number {
  const color = game.turn;
  const opp = (color === WHITE ? BLACK : WHITE) as PlayerColor;
  let score = Math.random() * 0.5 + m.die * 0.3;

  if (m.from === 'bar') score += 2;
  if (m.to === 'off') return score + 8;

  const target = game.board[m.to];
  if (target.color === opp && target.count === 1) {
    const oppProgress = opp === WHITE ? m.to : 23 - m.to;
    score += 10 + oppProgress * 0.2;
  } else if (target.color === color) {
    score += 3;
  } else {
    score -= 3;
  }

  if (m.from !== 'bar' && game.board[m.from].count === 2) score -= 3;

  return score;
}

export function chooseBotMove(game: BackgammonGame, moves: BackgammonMove[]): BackgammonMove {
  let best = moves[0];
  let bestScore = -Infinity;
  moves.forEach((m) => {
    const sc = scoreBotMove(game, m);
    if (sc > bestScore) {
      bestScore = sc;
      best = m;
    }
  });
  return best;
}
