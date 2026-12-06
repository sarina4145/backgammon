import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { DomainError } from '../core/DomainError.ts';
import { ApiResponse } from '../core/Response.ts';
import { GameModel, type GameRecord } from '../models/GameModel.ts';
import {
  BLACK,
  BackgammonEngine,
  type PlayerColor,
  WHITE,
} from '../services/BackgammonEngine.ts';

interface AuthorizedGame extends GameRecord {
  player_color: PlayerColor;
}

function timingSafeMatch(expected: string, actual: string): boolean {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(actual, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export class GameController {
  private readonly games: GameModel;
  private readonly engine: BackgammonEngine;

  constructor(games = new GameModel(), engine = new BackgammonEngine()) {
    this.games = games;
    this.engine = engine;
  }

  private fail(res: Response, err: unknown, defaultStatus = 422): void {
    if (err instanceof DomainError) {
      ApiResponse.json(res, { success: false, message: err.message }, err.status);
      return;
    }
    const message =
      err instanceof Error ? err.message : 'خطای غیرمنتظره در سرور رخ داد.';
    ApiResponse.json(res, { success: false, message }, defaultStatus);
  }

  private authorized(body: Record<string, unknown>): AuthorizedGame {
    const code =
      typeof body.room_code === 'string'
        ? body.room_code.trim().toUpperCase()
        : '';
    const token =
      typeof body.player_token === 'string' ? body.player_token : '';

    if (code === '' || token === '') {
      throw new DomainError('کد اتاق یا توکن بازیکن ارسال نشده است.');
    }
    if (!/^[A-F0-9]{5}$/.test(code)) {
      throw new DomainError('فرمت کد اتاق معتبر نیست.');
    }

    const game = this.games.findByCode(code);
    if (!game) {
      throw new DomainError('اتاق پیدا نشد.');
    }

    const isHost = timingSafeMatch(game.host_token, token);
    const isGuest =
      game.guest_token !== null && timingSafeMatch(game.guest_token, token);

    if (!isHost && !isGuest) {
      throw new DomainError('توکن بازیکن معتبر نیست.', 403);
    }

    return {
      ...game,
      player_color: isHost ? WHITE : BLACK,
    };
  }

  private assertTurn(game: AuthorizedGame): void {
    if (game.status !== 'playing') {
      throw new DomainError('هنوز بازیکن دوم وارد اتاق نشده است.');
    }
    if (game.state.turn !== game.player_color) {
      throw new DomainError('الان نوبت شما نیست.');
    }
  }

  create = (_req: Request, res: Response): void => {
    try {
      const state = this.engine.newGame();
      const token = crypto.randomBytes(32).toString('hex');
      let code = '';
      for (let i = 0; i < 10; i++) {
        const candidate = crypto.randomBytes(4).toString('hex').slice(0, 5).toUpperCase();
        if (!this.games.findByCode(candidate)) {
          code = candidate;
          break;
        }
      }
      if (code === '') {
        throw new DomainError('ساخت کد اتاق ممکن نشد؛ دوباره تلاش کن.', 500);
      }

      this.games.create(code, token, state);
      ApiResponse.json(
        res,
        {
          success: true,
          room_code: code,
          player_token: token,
          color: WHITE,
          state,
        },
        201
      );
    } catch (err) {
      this.fail(res, err, 500);
    }
  };

  join = (req: Request, res: Response): void => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const code =
        typeof body.room_code === 'string'
          ? body.room_code.trim().toUpperCase()
          : '';
      if (code === '') {
        throw new DomainError('کد اتاق را وارد کن.');
      }
      if (!/^[A-F0-9]{5}$/.test(code)) {
        throw new DomainError('کد اتاق باید ۵ کاراکتر معتبر باشد.');
      }

      const existing = this.games.findByCode(code);
      if (!existing) {
        throw new DomainError('اتاق پیدا نشد.');
      }
      if (existing.status !== 'waiting') {
        throw new DomainError('این اتاق قبلاً پر شده است.');
      }

      const token = crypto.randomBytes(32).toString('hex');
      if (!this.games.join(code, token)) {
        throw new DomainError('اتاق همین الان توسط بازیکن دیگری پر شد.');
      }

      const updated = this.games.findByCode(code);
      if (!updated) {
        throw new DomainError('اتاق پیدا نشد.');
      }

      ApiResponse.json(res, {
        success: true,
        room_code: code,
        player_token: token,
        color: BLACK,
        state: updated.state,
      });
    } catch (err) {
      this.fail(res, err);
    }
  };

  state = (req: Request, res: Response): void => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const game = this.authorized(body);
      ApiResponse.json(res, {
        success: true,
        status: game.status,
        state: game.state,
      });
    } catch (err) {
      this.fail(res, err);
    }
  };

  roll = (req: Request, res: Response): void => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const game = this.authorized(body);
      this.assertTurn(game);

      const state = structuredClone(game.state);
      const result = this.engine.roll(state);
      this.games.updateState(game.room_code, state);

      ApiResponse.json(res, {
        success: true,
        result,
        state,
      });
    } catch (err) {
      this.fail(res, err);
    }
  };

  move = (req: Request, res: Response): void => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const game = this.authorized(body);
      this.assertTurn(game);

      if (body.from === undefined || body.to === undefined) {
        throw new DomainError('مبدا و مقصد حرکت الزامی است.');
      }

      const fromValid =
        body.from === 'bar' ||
        (typeof body.from === 'number' && Number.isInteger(body.from)) ||
        (typeof body.from === 'string' && /^\d+$/.test(body.from));
      const toValid =
        body.to === 'off' ||
        (typeof body.to === 'number' && Number.isInteger(body.to)) ||
        (typeof body.to === 'string' && /^\d+$/.test(body.to));

      if (!fromValid || !toValid) {
        throw new DomainError('مبدا یا مقصد حرکت نامعتبر است.');
      }

      let die: number | null = null;
      if (body.die !== undefined && body.die !== null) {
        const parsedDie = Number(body.die);
        if (!Number.isInteger(parsedDie) || parsedDie < 1 || parsedDie > 6) {
          throw new DomainError('مقدار تاس نامعتبر است.');
        }
        die = parsedDie;
      }

      const state = structuredClone(game.state);
      const move = this.engine.move(
        state,
        body.from as number | string,
        body.to as number | string,
        die
      );
      this.games.updateState(game.room_code, state);

      ApiResponse.json(res, {
        success: true,
        move,
        state,
      });
    } catch (err) {
      this.fail(res, err);
    }
  };
}
