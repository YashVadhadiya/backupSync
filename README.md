# BackupVault

[![License](https://img.shields.io/badge/license-ISC-blue.svg)](https://opensource.org/licenses/ISC)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18.0.0-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/react-%3E%3D18.0.0-blue.svg)](https://reactjs.org/)

**BackupVault** is a comprehensive SaaS Backup & Storage Management Platform for automated database and file backups with cloud storage integration. It supports MySQL databases, local file archiving, and storage on Google Drive or SFTP servers.

## 📊 Visual Architecture

```mermaid
graph TD
    User[User Browser] -->|HTTP| Frontend[Vite React Frontend]
    Frontend -->|API Calls| API[Fastify API Server]
    API -->|Jobs| Redis[Redis Queue]
    API -->|Data| DB[(MySQL DB)]
    
    Worker[Background Worker] -->|Poll| Redis
    Worker -->|Backup Ops| DB
    Worker -->|Storage| GDrive[Google Drive]
    Worker -->|Storage| SFTP[SFTP Server]
    
    Scheduler[Cron Scheduler] -->|Trigger| API
    
    style Frontend fill:#61dafb,stroke:#333,stroke-width:2px
    style API fill:#333,stroke:#333,stroke-width:2px,color:#fff
    style Worker fill:#999,stroke:#333,stroke-width:2px
    style Scheduler fill:#999,stroke:#333,stroke-width:2px
    style DB fill:#00758F,stroke:#333,stroke-width:2px,color:#fff
    style Redis fill:#a41e11,stroke:#333,stroke-width:2px,color:#fff
    style GDrive fill:#4285f4,stroke:#333,stroke-width:2px,color:#fff
    style SFTP fill:#666,stroke:#333,stroke-width:2px,color:#fff
```

## ✨ Features

### Core Capabilities
- **Database Backups**: 
  - MySQL (using `mysqldump`)
  - Selective table backups
  - Full database backups with compression
- **File Backups**: 
  - Directory archiving with ZIP compression
  - File type filtering
- **Cloud Storage**: 
  - Google Drive (OAuth2)
  - SFTP Server (SSH2)
- **Scheduling**: 
  - Cron-based scheduling
  - Manual trigger support
- **Retention Management**: 
  - Auto-delete old backups based on rules (age, pattern matching)
  - Configurable retention periods (hours, days, weeks, months, years)

### Notifications
- **Telegram**: Real-time alerts for success/failure
- **Email**: SendGrid integration
- **Webhooks**: Custom integrations

### Security
- **AES-256-GCM** encrypted credentials
- **SHA-256** hashed API keys
- Multi-tenant organization isolation
- Rate limiting on API

### User Features
- **Dashboard**: Overview of backup jobs, recent activity, storage usage statistics
- **Backup Jobs**: Create, edit, delete, and manually trigger database/file backup jobs
- **Job History**: View detailed logs of all backup runs with status, duration, and error messages
- **Storage Management**: Add and manage storage credentials (SFTP servers, Google Drive)
- **API Keys**: Generate and manage API keys for programmatic access
- **Notifications**: Configure Telegram and email notifications for backup events

### Admin Features
- **Organization Settings**: Manage organization name, email, and configuration
- **User Management**: View and manage team members (if multi-user enabled)
- **Usage Statistics**: Monitor backup storage usage and job performance
- **API Access**: Full API access for integration with external systems

---

## 🚀 Quick Start

### Prerequisites
- **Node.js**: 18+
- **MySQL**: 8.0+ (for metadata storage)
- **Redis**: 6+ (for queue management)
- **System Tools**: `mysqldump` (for MySQL backups)

### 1. Database Setup (MySQL)
```bash
# Install MySQL (Ubuntu/Debian)
sudo apt update && sudo apt install mysql-server

# Start and enable service
sudo systemctl start mysql
sudo systemctl enable mysql

# Secure MySQL installation (set root password)
sudo mysql_secure_installation

# Login to MySQL
sudo mysql -u root -p

# Create database and user
CREATE DATABASE backupvault;
CREATE USER 'backupvault'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON backupvault.* TO 'backupvault'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 2. Backend Installation
```bash
# Navigate to project directory
cd backupSync

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Setup database schema
npm run db:push
```

### 3. Start Services
```bash
# Terminal 1: API Server
npm start

# Terminal 2: Worker (processes backups)
npm run worker
```

### 4. Frontend Setup
```bash
# Terminal 3: Frontend
cd frontend
npm install
npm run dev
```

### 5. Access Application
| Service | URL |
|---------|-----|
| **Frontend** | http://localhost:5173 |
| **Backend API** | http://localhost:3000 |
| **Health Check** | http://localhost:3000/health |

---

## 📁 Project Structure

```
backupSync/
├── src/
│   ├── index.js                    # API server entry point
│   ├── worker.js                   # Background job processor
│   ├── api/
│   │   ├── routes/                 # REST endpoints
│   │   ├── controllers/           # Request handlers
│   │   ├── middleware/            # Auth middleware
│   │   └── validators/            # Zod validation schemas
│   ├── core/
│   │   ├── services/
│   │   │   ├── BackupEngine.js     # Orchestrates backup flow
│   │   │   ├── DatabaseService.js  # MySQL dump logic
│   │   │   ├── FileBackupService.js # File archiving logic
│   │   │   ├── NotificationService.js # Telegram/Email alerts
│   │   │   └── RetentionService.js # Auto-cleanup logic
│   │   ├── scheduler/
│   │   │   └── JobScheduler.js     # Cron job scheduler
│   │   └── utils/
│   │       └── encryption.js       # AES-256-GCM helpers
│   ├── storage/
│   │   ├── GoogleDriveAdapter.js   # GDrive OAuth2 upload/list/delete
│   │   └── SftpAdapter.js          # SFTP upload/list/delete
│   └── config/
│       ├── constants.js            # Env config
│       └── prisma.js               # Prisma client setup
├── frontend/                       # React + Vite Frontend
│   ├── src/
│   │   ├── pages/                  # Dashboard, Jobs, Storage, Settings
│   │   ├── context/                # Auth context
│   │   ├── services/               # API client
│   │   └── styles/                 # CSS
│   └── package.json
├── prisma/
│   └── schema.prisma               # Database schema
├── .env.example                    # Template for environment vars
└── README.md
```

---

## ⚙️ Configuration

### Environment Variables (`.env`)
Create a `.env` file from the example:

```bash
cp .env.example .env
```

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | MySQL connection string | Yes |
| `REDIS_URL` | Redis connection string | Yes |
| `API_HOST` | Server host (default: 0.0.0.0) | No |
| `API_PORT` | Server port (default: 3000) | No |
| `JWT_SECRET` | Secret for JWT tokens | Yes |
| `VAULT_MASTER_KEY` | 32+ char encryption key (for credentials) | Yes |
| `TELEGRAM_API_URL` | Telegram API base URL | No |
| `SENDGRID_API_KEY` | For email notifications | No |

### Example `.env`
```env
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/backupvault
REDIS_URL=redis://localhost:6379
API_PORT=3000
JWT_SECRET=change-this-secret-key-in-production
VAULT_MASTER_KEY=your-32-character-encryption-key!
```

---

## 🔌 API Endpoints

### Organizations
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/v1/organizations` | Create organization |
| GET | `/v1/organizations/:id` | Get details |
| GET | `/v1/organizations/:id/usage` | Usage stats |

### Backup Jobs
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/v1/backup-jobs` | List jobs |
| POST | `/v1/backup-jobs` | Create job |
| GET | `/v1/backup-jobs/:id` | Get job |
| PATCH | `/v1/backup-jobs/:id` | Update job |
| DELETE | `/v1/backup-jobs/:id` | Delete job |
| POST | `/v1/backup-jobs/:id/run` | Run backup now |
| GET | `/v1/backup-jobs/:id/history` | Run history |

### Storage Credentials
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/v1/storage` | List credentials |
| POST | `/v1/storage` | Add credential |
| GET | `/v1/storage/:id/test` | Test connection |
| DELETE | `/v1/storage/:id` | Remove credential |

### API Keys
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/v1/api-keys` | List keys |
| POST | `/v1/api-keys` | Create key |
| DELETE | `/v1/api-keys/:id` | Revoke key |

---

## 📝 Usage Examples

### 1. Create Organization & API Key
```bash
# Create organization
curl -X POST http://localhost:3000/v1/organizations \
  -H "Content-Type: application/json" \
  -d '{"name":"My Company","email":"admin@example.com","password":"securepass123"}'

# Create API key (via database query)
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const crypto = require('crypto');
async function main() {
  const org = await prisma.organization.findFirst();
  const key = 'sk_live_' + crypto.randomBytes(24).toString('hex');
  const hash = crypto.createHash('sha256').update(key).digest('hex');
  const apiKey = await prisma.apiKey.create({
    data: { organizationId: org.id, keyHash: hash, name: 'Main Key', permissions: ['read','write'] }
  });
  console.log('Org ID:', org.id);
  console.log('API Key:', key);
}
main().finally(() => prisma.\$disconnect());
"
```

### 2. Add Storage Credential (SFTP)
```bash
curl -X POST http://localhost:3000/v1/storage \
  -H "X-API-Key: sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "sftp",
    "name": "Backup Server",
    "credentials": {
      "host": "backup.example.com",
      "port": 22,
      "username": "user",
      "password": "pass"
    }
  }'
```

### 3. Create Backup Job
```bash
curl -X POST http://localhost:3000/v1/backup-jobs \
  -H "X-API-Key: sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Daily DB Backup",
    "jobType": "db",
    "sourceType": "mysql",
    "sourceConfig": {
      "host": "localhost",
      "database": "mydb",
      "username": "root",
      "password": "password"
    },
    "storageType": "sftp",
    "storageConfig": {
      "credentialId": "cred-id-from-step-2",
      "remotePath": "/backups"
    },
    "scheduleCron": "0 2 * * *",
    "retentionConfig": { "enabled": true },
    "retentionRules": [
      { "filePattern": "*.sql.gz", "deleteAfter": "7d" }
    ]
  }'
```

### 4. Run Backup Manually
```bash
curl -X POST http://localhost:3000/v1/backup-jobs/<job-id>/run \
  -H "X-API-Key: sk_live_xxx"
```

---

## ⏰ Cron Schedule Examples

| Expression | Description |
|------------|-------------|
| `0 2 * * *` | Daily at 2 AM |
| `0 */6 * * *` | Every 6 hours |
| `0 0 * * 0` | Weekly (Sunday) |
| `0 0 1 * *` | Monthly |

---

## 🐳 Production Deployment

### Using PM2
```bash
# Install PM2
npm install -g pm2

# Start API
pm2 start src/index.js --name backupvault-api

# Start Worker
pm2 start src/worker.js --name backupvault-worker

# Save process list
pm2 save
pm2 startup
```

### Using Docker
```yaml
# docker-compose.yml
version: '3.8'
services:
  api:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env
    depends_on:
      - postgres
      - redis

  worker:
    build: .
    command: npm run worker
    env_file:
      - .env
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:15
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: backupvault
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7

volumes:
  pgdata:
```

Run with: `docker-compose up -d`

---

## 🐛 Troubleshooting

### Database Connection Error
```bash
# Check MySQL status
sudo systemctl status mysql

# Test connection
mysql -u backupvault -p backupvault
```

### Port Already in Use
```bash
# Find and kill process
lsof -ti:3000 | xargs kill -9
```

### Reset Database
```bash
npx prisma db push --force-reset
```

### Google Drive Authentication
First run requires OAuth2 flow:
1. Run the backup job or test connection.
2. Visit the generated URL in browser.
3. Authorize and copy the code.
4. Paste into console when prompted.

---

## 📄 License

ISC License
