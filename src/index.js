import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import config from './config/constants.js';
import prisma from './config/prisma.js';
import {
  organizationRoutes,
  backupJobRoutes,
  apiKeyRoutes,
  storageRoutes,
  healthRoutes
} from './api/routes/index.js';

const fastify = Fastify({
  logger: config.env === 'development'
});

async function start() {
  try {
    await fastify.register(helmet, {
      contentSecurityPolicy: false
    });
    
    await fastify.register(cors, {
      origin: true
    });
    
    await fastify.register(rateLimit, {
      max: 100,
      timeWindow: '1 minute'
    });
    
    await fastify.register(organizationRoutes, { prefix: '/v1' });
    await fastify.register(backupJobRoutes, { prefix: '/v1' });
    await fastify.register(apiKeyRoutes, { prefix: '/v1' });
    await fastify.register(storageRoutes, { prefix: '/v1' });
    await fastify.register(healthRoutes);
    
    fastify.setErrorHandler((error, request, reply) => {
      fastify.log.error(error);
      
      if (error.statusCode === 429) {
        return reply.status(429).send({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded'
        });
      }
      
      return reply.status(error.statusCode || 500).send({
        error: error.name || 'Internal Server Error',
        message: error.message
      });
    });
    
    await fastify.ready();
    
    await fastify.listen({
      host: config.api.host,
      port: config.api.port
    });
    
    console.log(`🚀 Server running on http://${config.api.host}:${config.api.port}`);
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  await fastify.close();
  await prisma.$disconnect();
  process.exit(0);
});

start();
