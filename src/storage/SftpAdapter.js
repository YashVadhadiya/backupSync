import SftpClient from 'ssh2-sftp-client';
import fs from 'fs';
import path from 'path';
import { createReadStream, createWriteStream } from 'fs';
import { promisify } from 'util';

const readFileAsync = promisify(fs.readFile);
const writeFileAsync = promisify(fs.writeFile);

export class SftpAdapter {
  constructor(config) {
    this.config = config;
    this.client = new SftpClient();
    this.connected = false;
  }

  async connect() {
    if (this.connected) return;
    
    try {
      await this.client.connect({
        host: this.config.host,
        port: this.config.port || 22,
        username: this.config.username,
        password: this.config.password,
        readyTimeout: 30000,
        retries: 3,
        retry_minTimeout: 2000
      });
      
      this.connected = true;
    } catch (error) {
      throw new Error(`SFTP connection failed: ${error.message}`);
    }
  }

  async disconnect() {
    if (this.connected) {
      await this.client.end();
      this.connected = false;
    }
  }

  async upload(localPath, remotePath) {
    await this.connect();
    
    try {
      const stats = await fs.stat(localPath);
      const result = await this.client.put(localPath, remotePath);
      
      return {
        success: true,
        size: stats.size,
        path: remotePath
      };
    } catch (error) {
      throw new Error(`SFTP upload failed: ${error.message}`);
    }
  }

  async download(remotePath, localPath) {
    await this.connect();
    
    try {
      await this.client.get(remotePath, localPath);
      
      const stats = await fs.stat(localPath);
      return {
        success: true,
        size: stats.size,
        path: localPath
      };
    } catch (error) {
      throw new Error(`SFTP download failed: ${error.message}`);
    }
  }

  async list(remotePath, pattern = '*') {
    await this.connect();
    
    try {
      const list = await this.client.list(remotePath);
      
      return list.map(item => ({
        name: item.name,
        path: path.join(remotePath, item.name),
        size: item.size,
        type: item.type,
        modifyTime: item.modifyTime,
        accessTime: item.accessTime
      }));
    } catch (error) {
      throw new Error(`SFTP list failed: ${error.message}`);
    }
  }

  async delete(remotePath) {
    await this.connect();
    
    try {
      await this.client.delete(remotePath);
      return { success: true, path: remotePath };
    } catch (error) {
      throw new Error(`SFTP delete failed: ${error.message}`);
    }
  }

  async mkdir(remotePath, recursive = true) {
    await this.connect();
    
    try {
      await this.client.mkdir(remotePath, recursive);
      return { success: true, path: remotePath };
    } catch (error) {
      throw new Error(`SFTP mkdir failed: ${error.message}`);
    }
  }

  async exists(remotePath) {
    await this.connect();
    
    try {
      return await this.client.exists(remotePath);
    } catch (error) {
      return false;
    }
  }

  async executeRetention(remotePath, rules) {
    await this.connect();
    
    const files = await this.list(remotePath);
    const deleted = [];
    
    for (const file of files) {
      if (file.type !== '-') continue;
      
      for (const rule of rules) {
        const shouldDelete = this.matchesRule(file.name, rule);
        
        if (shouldDelete) {
          const maxAgeMs = this.parseTimeString(rule.deleteAfter);
          const fileAgeMs = Date.now() - (file.modifyTime * 1000);
          
          if (fileAgeMs > maxAgeMs) {
            await this.delete(file.path);
            deleted.push(file.name);
            break;
          }
        }
      }
    }
    
    return deleted;
  }

  matchesRule(filename, rule) {
    if (!rule.fileContains) return true;
    return filename.toLowerCase().includes(rule.fileContains.toLowerCase());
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

  async testConnection() {
    try {
      await this.connect();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    } finally {
      await this.disconnect();
    }
  }
}

export default SftpAdapter;
