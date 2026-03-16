import { exec } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import { promisify } from 'util';
import crypto from 'crypto';
import config from '../../config/constants.js';

const execAsync = promisify(exec);

export class DatabaseService {
  constructor() {
    this.tempDir = config.paths.temp;
  }

  async ensureTempDir() {
    try {
      await fs.mkdir(this.tempDir, { recursive: true });
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
  }

  async createDump(config) {
    const { host, port, database, username, password, tables, compression = true } = config;
    
    await this.ensureTempDir();
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const ext = compression ? '.sql.gz' : '.sql';
    const filename = `${database}_${timestamp}${ext}`;
    const filepath = path.join(this.tempDir, filename);
    
    const tableArg = tables && tables.length > 0 ? tables.join(' ') : '';
    
    let cmd = `mysqldump`;
    cmd += ` -h ${host}`;
    cmd += ` -P ${port || 3300}`;
    cmd += ` -u ${username}`;
    cmd += ` -p'${password}'`;
    cmd += ` ${database}`;
    if (tableArg) cmd += ` ${tableArg}`;
    if (compression) cmd += ' | gzip';
    cmd += ` > "${filepath}"`;
    
    try {
      await execAsync(cmd, { maxBuffer: 1024 * 1024 * 1024 });
      
      const stats = await fs.stat(filepath);
      return {
        filepath,
        filename,
        size: stats.size,
        createdAt: new Date()
      };
    } catch (error) {
      throw new Error(`Database dump failed: ${error.message}`);
    }
  }

  async testConnection(config) {
    const { host, port, database, username, password } = config;
    
    const cmd = `mysql -h ${host} -P ${port || 3300} -u ${username} -p'${password}' -e "SELECT 1" ${database}`;
    
    try {
      await execAsync(cmd);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getTables(config) {
    const { host, port, database, username, password } = config;
    
    const cmd = `mysql -h ${host} -P ${port || 3300} -u ${username} -p'${password}' -e "SHOW TABLES" ${database}`;
    
    try {
      const { stdout } = await execAsync(cmd);
      const tables = stdout.split('\n').slice(1).filter(Boolean);
      return tables;
    } catch (error) {
      throw new Error(`Failed to get tables: ${error.message}`);
    }
  }

  async restoreDump(config, dumpFile) {
    const { host, port, database, username, password } = config;
    
    const ext = path.extname(dumpFile);
    let cmd;
    
    if (ext === '.gz') {
      cmd = `gunzip < "${dumpFile}" | mysql -h ${host} -P ${port || 3300} -u ${username} -p'${password}' ${database}`;
    } else {
      cmd = `mysql -h ${host} -P ${port || 3300} -u ${username} -p'${password}' ${database} < "${dumpFile}"`;
    }
    
    try {
      await execAsync(cmd, { maxBuffer: 1024 * 1024 * 1024 });
      return { success: true };
    } catch (error) {
      throw new Error(`Restore failed: ${error.message}`);
    }
  }
}

export class PostgreSQLService {
  constructor() {
    this.tempDir = config.paths.temp;
  }

  async ensureTempDir() {
    try {
      await fs.mkdir(this.tempDir, { recursive: true });
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
  }

  async createDump(config) {
    const { host, port, database, username, password, tables, compression = true } = config;
    
    await this.ensureTempDir();
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const ext = compression ? '.dump.gz' : '.dump';
    const filename = `${database}_${timestamp}${ext}`;
    const filepath = path.join(this.tempDir, filename);
    
    const tableArg = tables && tables.length > 0 ? `-t ${tables.join(' ')}` : '';
    
    let cmd = `pg_dump`;
    cmd += ` -h ${host}`;
    cmd += ` -p ${port || 5432}`;
    cmd += ` -U ${username}`;
    cmd += ` -d ${database}`;
    if (tableArg) cmd += ` ${tableArg}`;
    if (compression) cmd += ' | gzip';
    cmd += ` > "${filepath}"`;
    
    try {
      await execAsync(cmd, { maxBuffer: 1024 * 1024 * 1024 });
      
      const stats = await fs.stat(filepath);
      return {
        filepath,
        filename,
        size: stats.size,
        createdAt: new Date()
      };
    } catch (error) {
      throw new Error(`PostgreSQL dump failed: ${error.message}`);
    }
  }

  async testConnection(config) {
    const { host, port, database, username, password } = config;
    
    const cmd = `PGPASSWORD=${password} psql -h ${host} -p ${port || 5432} -U ${username} -d ${database} -c "SELECT 1"`;
    
    try {
      await execAsync(cmd);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

export default { DatabaseService, PostgreSQLService };
