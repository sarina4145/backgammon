import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { createApiRouter } from './server/mvc/routes/apiRouter.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Handle malformed JSON payloads gracefully with localized error
  app.use(
    (
      err: Error & { status?: number; type?: string },
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err && err.type === 'entity.parse.failed') {
        res.status(400).json({ success: false, message: 'درخواست نامعتبر است.' });
        return;
      }
      next(err);
    }
  );

  // Mount MVC Backgammon API routes
  app.use('/api', createApiRouter());

  // Redirect exact /history (without trailing slash) to /history/ so ./assets/* resolve accurately
  app.use((req, res, next) => {
    if (req.method === 'GET' && req.path === '/history') {
      res.redirect(301, '/history/');
      return;
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const publicHistoryDir = path.resolve(__dirname, 'public', 'history');
    app.use('/history', express.static(publicHistoryDir));
    app.get('/history/*', (_req, res) => {
      res.sendFile(path.join(publicHistoryDir, 'index.html'));
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const historyIndex = path.join(distDir, 'history', 'index.html');
    const mainIndex = path.join(distDir, 'index.html');

    app.use(express.static(distDir));

    app.get('/history/*', (_req, res) => {
      if (fs.existsSync(historyIndex)) {
        res.sendFile(historyIndex);
      } else {
        res.status(404).send('Not found');
      }
    });

    app.get('*', (_req, res) => {
      res.sendFile(mainIndex);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
