export const config = {
  env: process.env.NODE_ENV || 'development',
  
  api: {
    host: process.env.API_HOST || '0.0.0.0',
    port: parseInt(process.env.API_PORT || '3000', 10),
    url: process.env.API_URL || 'http://localhost:3000',
    jwtSecret: process.env.JWT_SECRET || 'dev-secret',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  
  database: {
    url: process.env.DATABASE_URL,
  },
  
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  
  security: {
    vaultMasterKey: process.env.VAULT_MASTER_KEY,
  },
  
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  },
  
  telegram: {
    apiUrl: process.env.TELEGRAM_API_URL || 'https://api.telegram.org',
  },
  
  sendgrid: {
    apiKey: process.env.SENDGRID_API_KEY,
    fromEmail: process.env.SENDGRID_FROM_EMAIL || 'noreply@backupvault.io',
  },
  
  paths: {
    creds: process.env.CREDS_DIR || './creds',
    temp: process.env.TEMP_DIR || './creds/temp',
  },

  limits: {
    free: {
      maxJobs: 1,
      maxStorageGB: 5,
      maxRetentionRules: 3,
      historyDays: 7,
    },
    starter: {
      maxJobs: 5,
      maxStorageGB: 50,
      maxRetentionRules: 10,
      historyDays: 30,
    },
    pro: {
      maxJobs: -1,
      maxStorageGB: 500,
      maxRetentionRules: -1,
      historyDays: 90,
    },
    enterprise: {
      maxJobs: -1,
      maxStorageGB: -1,
      maxRetentionRules: -1,
      historyDays: -1,
    },
  },
};

export default config;
