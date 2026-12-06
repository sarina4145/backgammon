import type { Response as ExpressResponse } from 'express';

export class ApiResponse {
  static json(
    res: ExpressResponse,
    data: Record<string, unknown>,
    status = 200
  ): void {
    res.status(status);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.send(JSON.stringify(data));
  }
}
