import path from 'path';
import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';
import healthRouter from './routes/health';
import authRouter from './routes/auth';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Uploaded images live on the server disk (course requirement), not in the DB.
  app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  // TODO: '/api/users', '/api/posts', '/api/comments', '/api/ai'

  return app;
}
