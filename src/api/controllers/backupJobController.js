import prisma from '../../config/prisma.js';
import { v4 as uuidv4 } from 'uuid';

export const backupJobController = {
  async list(request, reply) {
    const { page = 1, limit = 20, isActive } = request.query;
    const skip = (page - 1) * limit;
    
    const where = {
      organizationId: request.organization.id,
      ...(isActive !== undefined && { isActive: isActive === 'true' })
    };
    
    const [jobs, total] = await Promise.all([
      prisma.backupJob.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          description: true,
          jobType: true,
          sourceType: true,
          storageType: true,
          scheduleCron: true,
          isActive: true,
          lastRun: true,
          nextRun: true,
          createdAt: true,
          _count: {
            select: {
              runs: true,
              retentionRules: true
            }
          }
        }
      }),
      prisma.backupJob.count({ where })
    ]);
    
    return reply.send({
      data: jobs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  },

  async create(request, reply) {
    const data = {
      ...request.body,
      organizationId: request.organization.id
    };
    
    const job = await prisma.backupJob.create({
      data
    });
    
    return reply.status(201).send(job);
  },

  async get(request, reply) {
    const { id } = request.params;
    
    const job = await prisma.backupJob.findFirst({
      where: { id, organizationId: request.organization.id },
      include: {
        retentionRules: {
          orderBy: { priority: 'desc' }
        },
        runs: {
          take: 10,
          orderBy: { startedAt: 'desc' }
        },
        _count: {
          select: {
            runs: true,
            retentionRules: true
          }
        }
      }
    });
    
    if (!job) {
      return reply.status(404).send({ error: 'Backup job not found' });
    }
    
    return reply.send(job);
  },

  async update(request, reply) {
    const { id } = request.params;
    
    const existingJob = await prisma.backupJob.findFirst({
      where: { id, organizationId: request.organization.id }
    });
    
    if (!existingJob) {
      return reply.status(404).send({ error: 'Backup job not found' });
    }
    
    const job = await prisma.backupJob.update({
      where: { id },
      data: request.body
    });
    
    return reply.send(job);
  },

  async delete(request, reply) {
    const { id } = request.params;
    
    const existingJob = await prisma.backupJob.findFirst({
      where: { id, organizationId: request.organization.id }
    });
    
    if (!existingJob) {
      return reply.status(404).send({ error: 'Backup job not found' });
    }
    
    await prisma.backupJob.delete({
      where: { id }
    });
    
    return reply.status(204).send();
  },

  async run(request, reply) {
    const { id } = request.params;
    
    const job = await prisma.backupJob.findFirst({
      where: { id, organizationId: request.organization.id },
      include: {
        retentionRules: true
      }
    });
    
    if (!job) {
      return reply.status(404).send({ error: 'Backup job not found' });
    }
    
    const run = await prisma.backupRun.create({
      data: {
        backupJobId: job.id,
        status: 'pending',
        startedAt: new Date()
      }
    });
    
    return reply.status(202).send({
      message: 'Backup job queued',
      runId: run.id,
      jobId: job.id
    });
  },

  async history(request, reply) {
    const { id } = request.params;
    const { page = 1, limit = 20, status } = request.query;
    const skip = (page - 1) * limit;
    
    const job = await prisma.backupJob.findFirst({
      where: { id, organizationId: request.organization.id }
    });
    
    if (!job) {
      return reply.status(404).send({ error: 'Backup job not found' });
    }
    
    const where = {
      backupJobId: id,
      ...(status && { status })
    };
    
    const [runs, total] = await Promise.all([
      prisma.backupRun.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { startedAt: 'desc' }
      }),
      prisma.backupRun.count({ where })
    ]);
    
    return reply.send({
      data: runs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  }
};

export default backupJobController;
