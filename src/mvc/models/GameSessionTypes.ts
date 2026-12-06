export type GameMode = 'pvp' | 'bot' | 'online' | null;

export interface BoardClickMove {
  source: number | 'bar';
  target: number | 'off';
  die: number;
}
