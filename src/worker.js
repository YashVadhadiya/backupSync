import prisma from './config/prisma.js';
import BackupEngine from './core/services/BackupEngine.js';
import JobScheduler from './core/scheduler/JobScheduler.js';

async function startWorker() {
  console.log('🚀 Starting BackupVault Worker...');
  
  const engine = new BackupEngine();
  const scheduler = new JobScheduler();
  
  await scheduler.start();
  
  console.log('✅ Worker started successfully');
  
  const processPendingRuns = async () => {
    try {
      const pendingRuns = await prisma.backupRun.findMany({
        where: {
          status: 'pending'
        },
        include: {
          backupJob: {
            include: {
              retentionRules: true
            }
          }
        }
      });
      
      for (const run of pendingRuns) {
        if (run.backupJob.isActive) {
          try {
            await engine.executeBackup(run.id);
          } catch (error) {
            console.error(`Failed to execute backup ${run.id}:`, error.message);
          }
        }
      }
    } catch (error) {
      console.error('Error processing pending runs:', error.message);
    }
  };
  
  setInterval(processPendingRuns, 30000);
  
  process.on('SIGTERM', async () => {
    console.log('🛑 Shutting down worker...');
    await scheduler.stopAll();
    await prisma.$disconnect();
    process.exit(0);
  });
}

startWorker().catch(error => {
  console.error('Worker failed to start:', error);
  process.exit(1);
});
