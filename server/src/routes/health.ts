import { Router } from 'express';

const router = Router();

/**
 * @openapi
 * /api/health:
 *   get:
 *     summary: Server health check
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Server is up
 */
router.get('/', (_req, res) => {
  res.json({ status: 'ok' });
});

export default router;
