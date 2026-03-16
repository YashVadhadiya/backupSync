import axios from 'axios';
import config from '../../config/constants.js';

export class NotificationService {
  constructor() {
    this.telegramApiUrl = config.telegram.apiUrl;
  }

  async sendTelegram(chatId, message, parseMode = 'Markdown') {
    if (!chatId) return { success: false, error: 'No chat ID provided' };
    
    try {
      const url = `${this.telegramApiUrl}/bot${config.telegram?.botToken || ''}/sendMessage`;
      
      const response = await axios.post(url, {
        chat_id: chatId,
        text: message,
        parse_mode: parseMode
      });
      
      return { success: true, messageId: response.data.result.message_id };
    } catch (error) {
      console.error('Telegram notification failed:', error.message);
      return { success: false, error: error.message };
    }
  }

  async sendEmail(to, subject, body) {
    if (!config.sendgrid.apiKey) {
      console.warn('SendGrid API key not configured');
      return { success: false, error: 'Email service not configured' };
    }
    
    try {
      const response = await axios.post('https://api.sendgrid.com/v3/mail/send', {
        personalizations: [{ to: [{ email: to }] }],
        from: { email: config.sendgrid.fromEmail },
        subject: subject,
        content: [{ type: 'text/plain', value: body }]
      }, {
        headers: {
          'Authorization': `Bearer ${config.sendgrid.apiKey}`,
          'Content-Type': 'application/json'
        }
      });
      
      return { success: true };
    } catch (error) {
      console.error('Email notification failed:', error.message);
      return { success: false, error: error.message };
    }
  }

  async sendWebhook(url, payload) {
    if (!url) return { success: false, error: 'No webhook URL provided' };
    
    try {
      const response = await axios.post(url, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000
      });
      
      return { success: true, statusCode: response.status };
    } catch (error) {
      console.error('Webhook notification failed:', error.message);
      return { success: false, error: error.message };
    }
  }

  async notifySuccess(job, run, fileInfo) {
    const notifications = job.notifications || {};
    
    const message = this.formatSuccessMessage(job, run, fileInfo);
    
    const results = [];
    
    if (notifications.telegram) {
      const chatIds = Array.isArray(notifications.telegram) 
        ? notifications.telegram 
        : [notifications.telegram];
      
      for (const chatId of chatIds) {
        results.push(await this.sendTelegram(chatId, message));
      }
    }
    
    if (notifications.email && notifications.email.length > 0) {
      const subject = `✅ Backup Successful: ${job.name}`;
      
      for (const email of notifications.email) {
        results.push(await this.sendEmail(email, subject, message));
      }
    }
    
    if (notifications.webhook) {
      const payload = {
        event: 'backup_success',
        jobId: job.id,
        jobName: job.name,
        status: 'success',
        fileName: run.fileName,
        fileSize: run.fileSize,
        completedAt: run.completedAt,
        duration: run.durationSeconds
      };
      
      results.push(await this.sendWebhook(notifications.webhook, payload));
    }
    
    return results;
  }

  async notifyFailure(job, run, error) {
    const notifications = job.notifications || {};
    
    const message = this.formatFailureMessage(job, run, error);
    
    const results = [];
    
    if (notifications.telegram) {
      const chatIds = Array.isArray(notifications.telegram) 
        ? notifications.telegram 
        : [notifications.telegram];
      
      for (const chatId of chatIds) {
        results.push(await this.sendTelegram(chatId, message));
      }
    }
    
    if (notifications.email && notifications.email.length > 0) {
      const subject = `❌ Backup Failed: ${job.name}`;
      
      for (const email of notifications.email) {
        results.push(await this.sendEmail(email, subject, message));
      }
    }
    
    if (notifications.webhook) {
      const payload = {
        event: 'backup_failure',
        jobId: job.id,
        jobName: job.name,
        status: 'failed',
        error: error.message,
        startedAt: run.startedAt
      };
      
      results.push(await this.sendWebhook(notifications.webhook, payload));
    }
    
    return results;
  }

  async notifyRetentionCleaned(job, deletedCount, deletedFiles) {
    const notifications = job.notifications || {};
    
    const message = `♻️ *Retention Cleanup Complete*\n\n` +
      `*Job:* ${job.name}\n` +
      `*Files Deleted:* ${deletedCount}\n` +
      `${deletedFiles ? `*Deleted Files:*\n${deletedFiles.slice(0, 5).join('\n')}${deletedFiles.length > 5 ? '\n...' : ''}` : ''}`;
    
    if (notifications.telegram) {
      const chatIds = Array.isArray(notifications.telegram) 
        ? notifications.telegram 
        : [notifications.telegram];
      
      for (const chatId of chatIds) {
        await this.sendTelegram(chatId, message);
      }
    }
  }

  formatSuccessMessage(job, run, fileInfo) {
    const sizeStr = this.formatFileSize(run.fileSize || fileInfo?.size || 0);
    const duration = run.durationSeconds ? `${run.durationSeconds}s` : 'N/A';
    
    return `✅ *Backup Successful*\n\n` +
      `*Job:* ${job.name}\n` +
      `*File:* \`${run.fileName || fileInfo?.filename || 'N/A'}\`\n` +
      `*Size:* ${sizeStr}\n` +
      `*Duration:* ${duration}\n` +
      `*Storage:* ${job.storageType.toUpperCase()}\n` +
      `*Completed:* ${new Date(run.completedAt).toLocaleString()}`;
  }

  formatFailureMessage(job, run, error) {
    return `❌ *Backup Failed*\n\n` +
      `*Job:* ${job.name}\n` +
      `*Error:* ${error.message}\n` +
      `*Started:* ${new Date(run.startedAt).toLocaleString()}`;
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

export default NotificationService;
