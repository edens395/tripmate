import path from 'path';
import swaggerJsdoc from 'swagger-jsdoc';

// Document each route with an @openapi JSDoc block in src/routes/*.ts.
export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'TripMate API', version: '0.1.0' },
  },
  // Works both from src (.ts in dev) and dist (.js in production).
  apis: [path.join(__dirname, '..', 'routes', '*.{ts,js}')],
});
