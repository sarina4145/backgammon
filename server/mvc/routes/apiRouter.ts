import { Router } from 'express';
import { ApiResponse } from '../core/Response.ts';
import { GameController } from '../controllers/GameController.ts';

export function createApiRouter(): Router {
  const router = Router();
  const controller = new GameController();

  router.post('/rooms/create', controller.create);
  router.post('/rooms/join', controller.join);
  router.post('/game/state', controller.state);
  router.post('/game/roll', controller.roll);
  router.post('/game/move', controller.move);

  router.use((_req, res) => {
    ApiResponse.json(res, { success: false, message: 'مسیر پیدا نشد.' }, 404);
  });

  return router;
}
