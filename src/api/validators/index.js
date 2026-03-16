import { z } from 'zod';

export const createOrganizationSchema = z.object({
  name: z.string().min(1).max(255),
  email: z.string().email(),
  password: z.string().min(8)
});

export const updateOrganizationSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  settings: z.record(z.unknown()).optional()
});

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  role: z.enum(['admin', 'member', 'viewer']).optional()
});

export const createApiKeySchema = z.object({
  name: z.string().max(100).optional(),
  expiresAt: z.string().datetime().optional()
});

export const createBackupJobSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  jobType: z.enum(['db', 'file', 'mixed']),
  sourceType: z.enum(['mysql', 'postgresql', 'directory']),
  sourceConfig: z.object({
    host: z.string().optional(),
    port: z.number().optional(),
    database: z.string().optional(),
    username: z.string().optional(),
    password: z.string().optional(),
    path: z.string().optional(),
    filters: z.array(z.string()).optional(),
    tables: z.array(z.string()).optional()
  }),
  storageType: z.enum(['gdrive', 'sftp', 's3']),
  storageConfig: z.object({
    credentialId: z.string().optional(),
    folderId: z.string().optional(),
    remotePath: z.string().optional()
  }),
  scheduleCron: z.string().optional(),
  retentionConfig: z.object({
    enabled: z.boolean().optional(),
    defaultRetention: z.string().optional()
  }).optional(),
  notifications: z.object({
    telegram: z.union([z.string(), z.array(z.string())]).optional(),
    email: z.array(z.string()).optional(),
    webhook: z.string().optional()
  }).optional()
});

export const updateBackupJobSchema = createBackupJobSchema.partial().extend({
  isActive: z.boolean().optional(),
  scheduleCron: z.string().nullable().optional()
});

export const createRetentionRuleSchema = z.object({
  filePattern: z.string().optional(),
  deleteAfter: z.string(),
  priority: z.number().int().optional()
});

export const runBackupJobSchema = z.object({
  force: z.boolean().optional()
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

export function validateBody(schema) {
  return async (request, reply) => {
    try {
      request.body = schema.parse(request.body);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          error: 'Validation failed',
          details: error.errors
        });
      }
      throw error;
    }
  };
}

export function validateParams(schema) {
  return async (request, reply) => {
    try {
      request.params = schema.parse(request.params);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          error: 'Validation failed',
          details: error.errors
        });
      }
      throw error;
    }
  };
}

export function validateQuery(schema) {
  return async (request, reply) => {
    try {
      request.query = schema.parse(request.query);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          error: 'Validation failed',
          details: error.errors
        });
      }
      throw error;
    }
  };
}
