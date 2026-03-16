import cron from 'node-cron';
import prisma from '../../config/prisma.js';
import BackupEngine from '../services/BackupEngine.js';

const scheduledTasks = new Map();

export class JobScheduler {
  constructor() {
    this.engine = new BackupEngine();
  }

  async start() {
    console.log('🔄 Starting job scheduler...');
    
    const jobs = await prisma.backupJob.findMany({
      where: {
        isActive: true,
        scheduleCron: {
          not: null
        }
      }
    });
    
    for (const job of jobs) {
      this.scheduleJob(job);
    }
    
    console.log(`📅 Scheduled ${jobs.length} backup jobs`);
  }

  scheduleJob(job) {
    if (!job.scheduleCron || !cron.validate(job.scheduleCron)) {
      console.warn(`Invalid cron expression for job ${job.id}: ${job.scheduleCron}`);
      return;
    }
    
    if (scheduledTasks.has(job.id)) {
      scheduledTasks.get(job.id).stop();
    }
    
    const task = cron.schedule(job.scheduleCron, async () => {
      console.log(`⏰ Triggering scheduled backup: ${job.name}`);
      
      await this.triggerBackup(job.id);
    }, {
      scheduled: true
    });
    
    scheduledTasks.set(job.id, task);
    
    const nextRun = this.getNextRunTime(job.scheduleCron);
    console.log(`✓ Scheduled "${job.name}" - Next run: ${nextRun.toLocaleString()}`);
  }

  async stopJob(jobId) {
    if (scheduledTasks.has(jobId)) {
      scheduledTasks.get(jobId).stop();
      scheduledTasks.delete(jobId);
      console.log(`⏹️ Stopped scheduled job: ${jobId}`);
    }
  }

  async triggerBackup(jobId) {
    const job = await prisma.backupJob.findUnique({
      where: { id: jobId },
      include: {
        retentionRules: true
      }
    });
    
    if (!job || !job.isActive) {
      console.warn(`Job ${jobId} is not active`);
      return;
    }
    
    const run = await prisma.backupRun.create({
      data: {
        backupJobId: job.id,
        status: 'pending',
        startedAt: new Date()
      }
    });
    
    const engine = new BackupEngine();
    
    try {
      await engine.executeBackup(run.id);
    } catch (error) {
      console.error(`Backup failed for job ${jobId}:`, error.message);
    }
  }

  async refreshJob(jobId) {
    const job = await prisma.backupJob.findUnique({
      where: { id: jobId }
    });
    
    if (!job) return;
    
    if (job.isActive && job.scheduleCron) {
      this.scheduleJob(job);
    } else {
      await this.stopJob(jobId);
    }
  }

  getNextRunTime(cronExpression) {
    const interval = cron.schedule(cronExpression, () => {});
    const next = new Date();
    next.setMinutes(next.getMinutes() + 5);
    return next;
  }

  async stopAll() {
    for (const [jobId, task] of scheduledTasks) {
      task.stop();
    }
    scheduledTasks.clear();
    console.log('🛑 All scheduled jobs stopped');
  }
}

export default JobScheduler;
