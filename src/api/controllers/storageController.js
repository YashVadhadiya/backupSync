import { createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';
import { randomUUID } from 'crypto';
import prisma from '../../config/prisma.js';
import { encrypt, decrypt } from '../../core/utils/encryption.js';
import SftpAdapter from '../../storage/SftpAdapter.js';
import GoogleDriveAdapter from '../../storage/GoogleDriveAdapter.js';

export const storageController = {
  async list(request, reply) {
    const credentials = await prisma.storageCredential.findMany({
      where: { organizationId: request.organization.id },
      select: {
        id: true,
        type: true,
        name: true,
        lastValidated: true,
        createdAt: true
      }
    });
    
    return reply.send(credentials);
  },

  async create(request, reply) {
    const { type, name, credentials } = request.body;
    
    const encryptedCredentials = encrypt(credentials);
    
    const credential = await prisma.storageCredential.create({
      data: {
        organizationId: request.organization.id,
        type,
        name,
        credentialsEncrypted: encryptedCredentials
      }
    });
    
    return reply.status(201).send({
      id: credential.id,
      type: credential.type,
      name: credential.name,
      createdAt: credential.createdAt
    });
  },

  async get(request, reply) {
    const { id } = request.params;
    
    const credential = await prisma.storageCredential.findFirst({
      where: { id, organizationId: request.organization.id }
    });
    
    if (!credential) {
      return reply.status(404).send({ error: 'Credential not found' });
    }
    
    return reply.send({
      id: credential.id,
      type: credential.type,
      name: credential.name,
      lastValidated: credential.lastValidated,
      createdAt: credential.createdAt
    });
  },

  async delete(request, reply) {
    const { id } = request.params;
    
    const credential = await prisma.storageCredential.findFirst({
      where: { id, organizationId: request.organization.id }
    });
    
    if (!credential) {
      return reply.status(404).send({ error: 'Credential not found' });
    }
    
    await prisma.storageCredential.delete({
      where: { id }
    });
    
    return reply.status(204).send();
  },

  async test(request, reply) {
    const { id } = request.params;
    
    const credential = await prisma.storageCredential.findFirst({
      where: { id, organizationId: request.organization.id }
    });
    
    if (!credential) {
      return reply.status(404).send({ error: 'Credential not found' });
    }
    
    const decrypted = decrypt(credential.credentialsEncrypted);
    
    let result;
    
    if (credential.type === 'sftp') {
      const adapter = new SftpAdapter(decrypted);
      result = await adapter.testConnection();
      await adapter.disconnect();
    } else if (credential.type === 'gdrive') {
      const adapter = new GoogleDriveAdapter(decrypted);
      result = await adapter.testConnection();
    } else {
      return reply.status(400).send({ error: 'Unsupported storage type' });
    }
    
    if (result.success) {
      await prisma.storageCredential.update({
        where: { id },
        data: { lastValidated: new Date() }
      });
    }
    
    return reply.send(result);
  }
};

export default storageController;
