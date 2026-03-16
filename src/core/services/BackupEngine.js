import prisma from '../../config/prisma.js';
import { DatabaseService, PostgreSQLService } from './DatabaseService.js';
import FileBackupService from './FileBackupService.js';
import SftpAdapter from '../../storage/SftpAdapter.js';
import GoogleDriveAdapter from '../../storage/GoogleDriveAdapter.js';
import NotificationService from './NotificationService.js';
import RetentionService from './RetentionService.js';
import { decrypt } from '../utils/encryption.js';

class BackupEngine {
  constructor() {
    this.dbService = new DatabaseService();
    this.pgService = new PostgreSQLService();
    this.fileService = new FileBackupService();
    this.notificationService = new NotificationService();
    this.retentionService = new RetentionService();
  }

  async executeBackup(runId) {
    const run = await prisma.backupRun.findUnique({
      where: { id: runId },
      include: {
        backupJob: {
          include: {
            retentionRules: true
          }
        }
      }
    });
    
    if (!run) {
      throw new Error(`Backup run not found: ${runId}`);
    }
    
    const job = run.backupJob;
    
    try {
      await prisma.backupRun.update({
        where: { id: runId },
        data: { status: 'running' }
      });
      
      const sourceConfig = job.sourceConfig;
      const storageConfig = job.storageConfig;
      const storageCredential = await this.getStorageCredential(job.organizationId, storageConfig.credentialId);
      
      let backupResult;
      
      if (job.jobType === 'db') {
        backupResult = await this.executeDatabaseBackup(job.sourceType, sourceConfig, job.name);
      } else if (job.jobType === 'file') {
        backupResult = await this.executeFileBackup(sourceConfig, job.name);
      } else {
        throw new Error(`Unsupported job type: ${job.jobType}`);
      }
      
      const uploadResult = await this.uploadBackup(
        job.storageType,
        backupResult.filepath,
        storageConfig,
        storageCredential
      );
      
      const completedAt = new Date();
      const durationSeconds = Math.floor((completedAt - run.startedAt) / 1000);
      
      await prisma.backupRun.update({
        where: { id: runId },
        data: {
          status: 'success',
          completedAt,
          fileName: backupResult.filename,
          fileSize: backupResult.size,
          storageLocation: uploadResult.id || uploadResult.path,
          durationSeconds
        }
      });
      
      await prisma.backupJob.update({
        where: { id: job.id },
        data: { lastRun: completedAt }
      });
      
      await this.notificationService.notifySuccess(job, {
        ...run,
        fileName: backupResult.filename,
        fileSize: backupResult.size,
        completedAt,
        durationSeconds
      }, { filename: backupResult.filename, size: backupResult.size });
      
      if (job.retentionConfig?.enabled) {
        setTimeout(async () => {
          try {
            await this.retentionService.evaluateAndClean(job, storageConfig, storageCredential);
          } catch (err) {
            console.error('Retention cleanup failed:', err.message);
          }
        }, 5000);
      }
      
      return { success: true, runId };
      
    } catch (error) {
      await prisma.backupRun.update({
        where: { id: runId },
        data: {
          status: 'failed',
          completedAt: new Date(),
          errorMessage: error.message
        }
      });
      
      await this.notificationService.notifyFailure(job, run, error);
      
      throw error;
    }
  }

  async executeDatabaseBackup(sourceType, config, jobName) {
    if (sourceType === 'mysql') {
      return await this.dbService.createDump(config);
    } else if (sourceType === 'postgresql') {
      return await this.pgService.createDump(config);
    }
    
    throw new Error(`Unsupported source type: ${sourceType}`);
  }

  async executeFileBackup(config, jobName) {
    const path = config.path;
    const filters = config.filters || [];
    
    if (filters.length > 0) {
      return await this.fileService.createArchive([path], jobName, filters);
    } else {
      return await this.fileService.createArchive([path], jobName);
    }
  }

  async uploadBackup(storageType, filePath, storageConfig, credentials) {
    const adapter = this.getStorageAdapter(storageType, credentials);
    
    if (storageType === 'gdrive') {
      return await adapter.upload(filePath, storageConfig.folderId);
    } else if (storageType === 'sftp') {
      const remotePath = storageConfig.remotePath || '/';
      const filename = filePath.split('/').pop();
      return await adapter.upload(filePath, `${remotePath}/${filename}`);
    }
    
    throw new Error(`Unsupported storage type: ${storageType}`);
  }

  getStorageAdapter(storageType, credentials) {
    switch (storageType) {
      case 'sftp':
        return new SftpAdapter({
          host: credentials.host,
          port: credentials.port,
          username: credentials.username,
          password: credentials.password
        });
      
      case 'gdrive':
        return new GoogleDriveAdapter({
          clientId: credentials.clientId,
          clientSecret: credentials.clientSecret,
          refreshToken: credentials.refreshToken
        });
      
      default:
        throw new Error(`Unsupported storage type: ${storageType}`);
    }
  }

  async getStorageCredential(organizationId, credentialId) {
    if (!credentialId) {
      throw new Error('Storage credential ID is required');
    }
    
    const credential = await prisma.storageCredential.findFirst({
      where: {
        id: credentialId,
        organizationId
      }
    });
    
    if (!credential) {
      throw new Error('Storage credential not found');
    }
    
    return decrypt(credential.credentialsEncrypted);
  }
}

export default BackupEngine;
