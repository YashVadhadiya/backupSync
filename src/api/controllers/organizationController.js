import prisma from '../../config/prisma.js';
import { hashPassword, generateApiKey, hashApiKey } from '../../core/utils/encryption.js';

export const organizationController = {
  async create(request, reply) {
    const { name, email, password } = request.body;
    
    const existingOrg = await prisma.organization.findUnique({ where: { email } });
    if (existingOrg) {
      return reply.status(409).send({ error: 'Organization with this email already exists' });
    }
    
    const organization = await prisma.organization.create({
      data: {
        name,
        email,
        status: 'trial'
      }
    });
    
    const passwordHash = hashPassword(password);
    
    const user = await prisma.user.create({
      data: {
        organizationId: organization.id,
        email,
        passwordHash,
        role: 'admin'
      }
    });
    
    // Generate API key for the new organization
    const apiKey = generateApiKey();
    const keyHash = hashApiKey(apiKey);
    
    await prisma.apiKey.create({
      data: {
        organizationId: organization.id,
        keyHash,
        name: 'Default API Key',
        permissions: JSON.stringify(['read', 'write']),
        expiresAt: null
      }
    });
    
    return reply.status(201).send({
      id: organization.id,
      name: organization.name,
      email: organization.email,
      plan: organization.plan,
      status: organization.status,
      createdAt: organization.createdAt,
      apiKey: apiKey
    });
  },

  async get(request, reply) {
    const { id } = request.params;
    
    const organization = await prisma.organization.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        plan: true,
        status: true,
        settings: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            backupJobs: true,
            users: true,
            apiKeys: true
          }
        }
      }
    });
    
    if (!organization) {
      return reply.status(404).send({ error: 'Organization not found' });
    }
    
    return reply.send(organization);
  },

  async update(request, reply) {
    const { id } = request.params;
    const { name, settings } = request.body;
    
    if (request.organization.id !== id) {
      return reply.status(403).send({ error: 'Cannot update other organizations' });
    }
    
    const organization = await prisma.organization.update({
      where: { id },
      data: {
        name,
        settings
      }
    });
    
    return reply.send(organization);
  },

  async delete(request, reply) {
    const { id } = request.params;
    
    if (request.organization.id !== id) {
      return reply.status(403).send({ error: 'Cannot delete other organizations' });
    }
    
    await prisma.organization.delete({
      where: { id }
    });
    
    return reply.status(204).send();
  },

  async getUsage(request, reply) {
    const { id } = request.params;
    
    if (request.organization.id !== id) {
      return reply.status(403).send({ error: 'Cannot view other organizations' });
    }
    
    const [jobCount, runs, credentials] = await Promise.all([
      prisma.backupJob.count({ where: { organizationId: id } }),
      prisma.backupRun.findMany({
        where: { backupJob: { organizationId: id } },
        select: { fileSize: true }
      }),
      prisma.storageCredential.count({ where: { organizationId: id } })
    ]);
    
    const totalStorageUsed = runs.reduce((sum, run) => sum + (run.fileSize || BigInt(0)), BigInt(0));
    
    return reply.send({
      backupJobs: jobCount,
      totalStorageUsed: totalStorageUsed.toString(),
      storageCredentials: credentials,
      lastBackup: runs.length > 0 ? runs[0].startedAt : null
    });
  }
};

export default organizationController;
