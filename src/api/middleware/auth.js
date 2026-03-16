import jwt from 'jsonwebtoken';
import config from '../../config/constants.js';
import prisma from '../../config/prisma.js';
import { hashApiKey } from '../../core/utils/encryption.js';

export async function authenticateApiKey(request, reply) {
  const apiKey = request.headers['x-api-key'];
  
  if (!apiKey) {
    return reply.status(401).send({ error: 'API key required. Use X-API-Key header.' });
  }
  
  const keyHash = hashApiKey(apiKey);
  
  const apiKeyRecord = await prisma.apiKey.findUnique({
    where: { keyHash },
    include: { organization: true }
  });
  
  if (!apiKeyRecord) {
    return reply.status(401).send({ error: 'Invalid API key' });
  }
  
  if (apiKeyRecord.expiresAt && new Date(apiKeyRecord.expiresAt) < new Date()) {
    return reply.status(401).send({ error: 'API key expired' });
  }
  
  await prisma.apiKey.update({
    where: { id: apiKeyRecord.id },
    data: { lastUsed: new Date() }
  });
  
  request.organization = apiKeyRecord.organization;
  request.apiKey = apiKeyRecord;
}

export async function authenticateJwt(request, reply) {
  const authHeader = request.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'JWT token required. Use Authorization: Bearer <token>' });
  }
  
  const token = authHeader.slice(7);
  
  try {
    const decoded = jwt.verify(token, config.api.jwtSecret);
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { organization: true }
    });
    
    if (!user) {
      return reply.status(401).send({ error: 'User not found' });
    }
    
    request.user = user;
    request.organization = user.organization;
  } catch (error) {
    return reply.status(401).send({ error: 'Invalid token' });
  }
}

export function generateJwtToken(user) {
  return jwt.sign(
    { userId: user.id, organizationId: user.organizationId },
    config.api.jwtSecret,
    { expiresIn: config.api.jwtExpiresIn }
  );
}

export async function requireRole(...roles) {
  return async (request, reply) => {
    if (!request.user) {
      return reply.status(401).send({ error: 'Authentication required' });
    }
    
    if (!roles.includes(request.user.role)) {
      return reply.status(403).send({ error: 'Insufficient permissions' });
    }
  };
}
