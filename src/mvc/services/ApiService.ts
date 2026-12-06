import type { ServerGameState } from '../models/BackgammonModel';

const API_BASE = '/api';

export interface CreateRoomResponse {
  success: boolean;
  room_code: string;
  player_token: string;
  color: number;
  state: ServerGameState;
  message?: string;
}

export interface JoinRoomResponse {
  success: boolean;
  room_code: string;
  player_token: string;
  color: number;
  state: ServerGameState;
  message?: string;
}

export interface GameStateResponse {
  success: boolean;
  status: 'waiting' | 'playing' | 'finished';
  state: ServerGameState;
  message?: string;
}

export interface RollDiceResponse {
  success: boolean;
  result: { dice: [number, number]; passed: boolean };
  state: ServerGameState;
  message?: string;
}

export interface MoveResponse {
  success: boolean;
  move: { from: number | 'bar'; to: number | 'off'; die: number };
  state: ServerGameState;
  message?: string;
}

async function postJson<T extends { success: boolean; message?: string }>(
  endpoint: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as T;
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'خطا در ارتباط با سرور');
  }
  return data;
}

export const ApiService = {
  createRoom(): Promise<CreateRoomResponse> {
    return postJson<CreateRoomResponse>('rooms/create');
  },
  joinRoom(roomCode: string): Promise<JoinRoomResponse> {
    return postJson<JoinRoomResponse>('rooms/join', { room_code: roomCode });
  },
  fetchState(roomCode: string, playerToken: string): Promise<GameStateResponse> {
    return postJson<GameStateResponse>('game/state', {
      room_code: roomCode,
      player_token: playerToken,
    });
  },
  rollDice(roomCode: string, playerToken: string): Promise<RollDiceResponse> {
    return postJson<RollDiceResponse>('game/roll', {
      room_code: roomCode,
      player_token: playerToken,
    });
  },
  submitMove(
    roomCode: string,
    playerToken: string,
    from: number | 'bar',
    to: number | 'off',
    die: number
  ): Promise<MoveResponse> {
    return postJson<MoveResponse>('game/move', {
      room_code: roomCode,
      player_token: playerToken,
      from,
      to,
      die,
    });
  },
};
