import crypto from 'node:crypto';
import { DomainError } from '../core/DomainError.ts';

export const WHITE = 1 as const;
export const BLACK = -1 as const;
export type PlayerColor = typeof WHITE | typeof BLACK;

export interface EngineBoardPoint {
  count: number;
  color: PlayerColor | null;
}

export interface EngineGameState {
  board: EngineBoardPoint[];
  bar: { '1': number; '-1': number };
  off: { '1': number; '-1': number };
  turn: PlayerColor;
  dice: number[];
  movesRemaining: number[];
  winner: PlayerColor | null;
}

export interface LegalMove {
  from: number | 'bar';
  to: number | 'off';
  die: number;
}

export interface RollResult {
  dice: [number, number];
  passed: boolean;
}

export class BackgammonEngine {
  newGame(): EngineGameState {
    const board: EngineBoardPoint[] = Array.from({ length: 24 }, () => ({
      count: 0,
      color: null,
    }));

    this.setPoint(board, 0, 2, WHITE);
    this.setPoint(board, 11, 5, WHITE);
    this.setPoint(board, 16, 3, WHITE);
    this.setPoint(board, 18, 5, WHITE);

    this.setPoint(board, 23, 2, BLACK);
    this.setPoint(board, 12, 5, BLACK);
    this.setPoint(board, 7, 3, BLACK);
    this.setPoint(board, 5, 5, BLACK);

    return {
      board,
      bar: { '1': 0, '-1': 0 },
      off: { '1': 0, '-1': 0 },
      turn: WHITE,
      dice: [],
      movesRemaining: [],
      winner: null,
    };
  }

  private setPoint(
    board: EngineBoardPoint[],
    index: number,
    count: number,
    color: PlayerColor
  ): void {
    board[index] = { count, color };
  }

  roll(state: EngineGameState): RollResult {
    if (state.winner !== null) {
      throw new DomainError('بازی تمام شده است.');
    }
    if (state.movesRemaining.length > 0) {
      throw new DomainError('اول تاس‌های قبلی را بازی کن.');
    }

    const d1 = crypto.randomInt(1, 7);
    const d2 = crypto.randomInt(1, 7);
    const dice: [number, number] = [d1, d2];

    state.dice = dice;
    state.movesRemaining = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];

    if (!this.hasAnyMove(state)) {
      state.movesRemaining = [];
      state.turn = state.turn === WHITE ? BLACK : WHITE;
      return { dice, passed: true };
    }

    return { dice, passed: false };
  }

  legalMoves(state: EngineGameState, from: number | string): LegalMove[] {
    const color = state.turn;
    const colorKey = String(color) as '1' | '-1';

    if (state.movesRemaining.length === 0) return [];
    if (state.bar[colorKey] > 0 && from !== 'bar') return [];

    let start: number;
    let normalizedFrom: number | 'bar';

    if (from === 'bar') {
      start = color === WHITE ? -1 : 24;
      normalizedFrom = 'bar';
    } else {
      const idx =
        typeof from === 'number'
          ? from
          : /^\d+$/.test(from)
            ? Number(from)
            : NaN;
      if (!Number.isInteger(idx) || idx < 0 || idx > 23) return [];
      if (state.board[idx].color !== color) return [];
      start = idx;
      normalizedFrom = idx;
    }

    const moves: LegalMove[] = [];
    const uniqueDice = Array.from(new Set(state.movesRemaining));

    for (const die of uniqueDice) {
      const target = start + die * color;

      if (this.canBearOff(state, color) && normalizedFrom !== 'bar') {
        const beyond = color === WHITE ? target >= 24 : target < 0;
        if (beyond) {
          const distance = color === WHITE ? 24 - start : start + 1;
          if (
            die === distance ||
            (die > distance && this.canOvershoot(state, color, normalizedFrom))
          ) {
            moves.push({ from: normalizedFrom, to: 'off', die });
          }
        }
      }

      if (target >= 0 && target < 24) {
        const point = state.board[target];
        if (
          point.color === null ||
          point.color === color ||
          point.count === 1
        ) {
          moves.push({ from: normalizedFrom, to: target, die });
        }
      }
    }

    return moves;
  }

  private canOvershoot(
    state: EngineGameState,
    color: PlayerColor,
    from: number
  ): boolean {
    if (color === WHITE) {
      for (let i = 18; i < from; i++) {
        if (state.board[i].color === color) return false;
      }
    } else {
      for (let i = 5; i > from; i--) {
        if (state.board[i].color === color) return false;
      }
    }
    return true;
  }

  private canBearOff(state: EngineGameState, color: PlayerColor): boolean {
    const colorKey = String(color) as '1' | '-1';
    if (state.bar[colorKey] > 0) return false;
    const start = color === WHITE ? 0 : 6;
    const end = color === WHITE ? 17 : 23;
    for (let i = start; i <= end; i++) {
      if (state.board[i].color === color) return false;
    }
    return true;
  }

  move(
    state: EngineGameState,
    from: number | string,
    to: number | string,
    die: number | null = null
  ): LegalMove {
    if (state.winner !== null) {
      throw new DomainError('بازی تمام شده است.');
    }

    const chosen = this.legalMoves(state, from).find(
      (candidate) =>
        String(candidate.to) === String(to) &&
        (die === null || candidate.die === die)
    );

    if (!chosen) {
      throw new DomainError('این حرکت طبق قوانین بازی مجاز نیست.');
    }

    const color = state.turn;
    const colorKey = String(color) as '1' | '-1';

    if (chosen.from === 'bar') {
      state.bar[colorKey]--;
    } else {
      state.board[chosen.from].count--;
      if (state.board[chosen.from].count === 0) {
        state.board[chosen.from].color = null;
      }
    }

    if (chosen.to === 'off') {
      state.off[colorKey]++;
    } else {
      const target = state.board[chosen.to];
      if (target.color !== null && target.color !== color && target.count === 1) {
        const oppKey = String(target.color) as '1' | '-1';
        state.bar[oppKey]++;
        state.board[chosen.to] = { count: 1, color };
      } else if (target.color === null) {
        state.board[chosen.to] = { count: 1, color };
      } else {
        target.count++;
      }
    }

    const dieIdx = state.movesRemaining.indexOf(chosen.die);
    if (dieIdx !== -1) {
      state.movesRemaining.splice(dieIdx, 1);
    }

    if (state.off[colorKey] === 15) {
      state.winner = color;
      state.movesRemaining = [];
    } else if (state.movesRemaining.length === 0 || !this.hasAnyMove(state)) {
      state.movesRemaining = [];
      state.turn = state.turn === WHITE ? BLACK : WHITE;
    }

    return chosen;
  }

  hasAnyMove(state: EngineGameState): boolean {
    const color = state.turn;
    const colorKey = String(color) as '1' | '-1';
    if (state.bar[colorKey] > 0) {
      return this.legalMoves(state, 'bar').length > 0;
    }
    for (let i = 0; i < 24; i++) {
      if (state.board[i].color === color && this.legalMoves(state, i).length > 0) {
        return true;
      }
    }
    return false;
  }
}
