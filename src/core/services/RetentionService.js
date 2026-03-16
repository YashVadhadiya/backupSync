import SftpAdapter from '../../storage/SftpAdapter.js';
import GoogleDriveAdapter from '../../storage/GoogleDriveAdapter.js';
import NotificationService from './NotificationService.js';

export class RetentionService {
  constructor() {
    this.notificationService = new NotificationService();
  }

  async evaluateAndClean(job, storageConfig, storageCredentials) {
    const retention = job.retentionConfig;
    
    if (!retention || !retention.enabled) {
      return { cleaned: 0, files: [] };
    }
    
    const adapter = this.getAdapter(job.storageType, storageConfig, storageCredentials);
    const rules = job.retentionRules || [];
    
    const remotePath = storageConfig.remotePath || '/';
    const files = await adapter.list(remotePath);
    
    const deleted = [];
    
    for (const file of files) {
      if (file.type && file.type !== '-') continue;
      
      for (const rule of rules) {
        if (this.matchesRule(file.name, rule)) {
          const shouldDelete = await this.shouldDeleteFile(file, rule);
          
          if (shouldDelete) {
            try {
              await adapter.delete(file.path);
              deleted.push(file.name);
            } catch (error) {
              console.error(`Failed to delete ${file.name}:`, error.message);
            }
            break;
          }
        }
      }
    }
    
    if (deleted.length > 0 && job.notifications?.telegram) {
      await this.notificationService.notifyRetentionCleaned(job, deleted.length, deleted);
    }
    
    return { cleaned: deleted.length, files: deleted };
  }

  getAdapter(storageType, storageConfig, credentials) {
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
          accessToken: credentials.accessToken,
          refreshToken: credentials.refreshToken
        });
      
      default:
        throw new Error(`Unsupported storage type: ${storageType}`);
    }
  }

  matchesRule(filename, rule) {
    if (!rule.filePattern) return true;
    
    const pattern = rule.filePattern
      .replace(/\./g, '\\.')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    
    const regex = new RegExp(`^${pattern}$`, 'i');
    return regex.test(filename);
  }

  async shouldDeleteFile(file, rule) {
    const maxAgeMs = this.parseTimeString(rule.deleteAfter);
    
    if (maxAgeMs === Infinity) return false;
    
    const fileModTime = file.modifyTime * 1000;
    const fileAgeMs = Date.now() - fileModTime;
    
    return fileAgeMs > maxAgeMs;
  }

  parseTimeString(timeStr) {
    if (!timeStr || timeStr === '') return Infinity;
    
    const match = timeStr.match(/^(\d+)(h|d|w|m|y)$/);
    if (!match) return Infinity;
    
    const value = parseInt(match[1]);
    const unit = match[2];
    
    const multipliers = {
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
      w: 7 * 24 * 60 * 60 * 1000,
      m: 30 * 24 * 60 * 60 * 1000,
      y: 365 * 24 * 60 * 60 * 1000
    };
    
    return value * (multipliers[unit] || 0);
  }

  getRetentionPeriodMs(period) {
    return this.parseTimeString(period);
  }

  formatRetentionPeriod(ms) {
    if (ms === Infinity) return 'Never';
    
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const weeks = Math.floor(days / 7);
    const months = Math.floor(days / 30);
    const years = Math.floor(days / 365);
    
    if (years > 0) return `${years} year${years > 1 ? 's' : ''}`;
    if (months > 0) return `${months} month${months > 1 ? 's' : ''}`;
    if (weeks > 0) return `${weeks} week${weeks > 1 ? 's' : ''}`;
    if (days > 0) return `${days} day${days > 1 ? 's' : ''}`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''}`;
    
    return `${seconds} second${seconds > 1 ? 's' : ''}`;
  }
}

export default RetentionService;
