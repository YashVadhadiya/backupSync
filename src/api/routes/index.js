import { authenticateApiKey } from '../middleware/auth.js';
import organizationController from '../controllers/organizationController.js';
import backupJobController from '../controllers/backupJobController.js';
import storageController from '../controllers/storageController.js';

export async function organizationRoutes(fastify) {
  fastify.post('/organizations', organizationController.create);
  
  fastify.get('/organizations/:id', {
    preHandler: authenticateApiKey
  }, organizationController.get);
  
  fastify.patch('/organizations/:id', {
    preHandler: authenticateApiKey
  }, organizationController.update);
  
  fastify.delete('/organizations/:id', {
    preHandler: authenticateApiKey
  }, organizationController.delete);
  
  fastify.get('/organizations/:id/usage', {
    preHandler: authenticateApiKey
  }, organizationController.getUsage);
}

export async function backupJobRoutes(fastify) {
  fastify.get('/backup-jobs', {
    preHandler: authenticateApiKey
  }, backupJobController.list);
  
  fastify.post('/backup-jobs', {
    preHandler: authenticateApiKey
  }, backupJobController.create);
  
  fastify.get('/backup-jobs/:id', {
    preHandler: authenticateApiKey
  }, backupJobController.get);
  
  fastify.patch('/backup-jobs/:id', {
    preHandler: authenticateApiKey
  }, backupJobController.update);
  
  fastify.delete('/backup-jobs/:id', {
    preHandler: authenticateApiKey
  }, backupJobController.delete);
  
  fastify.post('/backup-jobs/:id/run', {
    preHandler: authenticateApiKey
  }, backupJobController.run);
  
  fastify.get('/backup-jobs/:id/history', {
    preHandler: authenticateApiKey
  }, backupJobController.history);
}

export async function apiKeyRoutes(fastify) {
  fastify.post('/api-keys', {
    preHandler: authenticateApiKey
  }, async (request, reply) => {
    const { generateApiKey, hashApiKey } = await import('../../core/utils/encryption.js');
    const prisma = (await import('../../config/prisma.js')).default;
    
    const apiKey = generateApiKey();
    const keyHash = hashApiKey(apiKey);
    
    const key = await prisma.apiKey.create({
      data: {
        organizationId: request.organization.id,
        keyHash,
        name: request.body.name,
        permissions: (() => {
          const perms = request.body.permissions;
          if (typeof perms === 'string') {
            return perms;
          }
          if (Array.isArray(perms)) {
            return JSON.stringify(perms);
          }
          return JSON.stringify(['read']);
        })(),
        expiresAt: request.body.expiresAt ? new Date(request.body.expiresAt) : null
      }
    });
    
    return reply.status(201).send({
      id: key.id,
      key: apiKey,
      name: key.name,
      createdAt: key.createdAt,
      expiresAt: key.expiresAt
    });
  });
  
  fastify.get('/api-keys', {
    preHandler: authenticateApiKey
  }, async (request, reply) => {
    const prisma = (await import('../../config/prisma.js')).default;
    
    const keys = await prisma.apiKey.findMany({
      where: { organizationId: request.organization.id },
      select: {
        id: true,
        name: true,
        permissions: true,
        lastUsed: true,
        expiresAt: true,
        createdAt: true
      }
    });
    
    return reply.send(keys);
  });
  
  fastify.delete('/api-keys/:id', {
    preHandler: authenticateApiKey
  }, async (request, reply) => {
    const prisma = (await import('../../config/prisma.js')).default;
    
    await prisma.apiKey.delete({
      where: { id: request.params.id }
    });
    
    return reply.status(204).send();
  });
}

export async function storageRoutes(fastify) {
  fastify.get('/storage', {
    preHandler: authenticateApiKey
  }, storageController.list);
  
  fastify.post('/storage', {
    preHandler: authenticateApiKey
  }, storageController.create);
  
  fastify.get('/storage/:id', {
    preHandler: authenticateApiKey
  }, storageController.get);
  
  fastify.delete('/storage/:id', {
    preHandler: authenticateApiKey
  }, storageController.delete);
  
  fastify.get('/storage/:id/test', {
    preHandler: authenticateApiKey
  }, storageController.test);
}

export async function healthRoutes(fastify) {
  fastify.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });
}
