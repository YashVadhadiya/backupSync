import fs from 'fs/promises';
import path from 'path';
import archiver from 'archiver';
import { createWriteStream } from 'fs';
import { promisify } from 'util';
import crypto from 'crypto';
import config from '../../config/constants.js';

const tempDir = config.paths.temp;

async function ensureTempDir() {
  try {
    await fs.mkdir(tempDir, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
}

export class FileBackupService {
  async scanDirectory(dirPath, filters = []) {
    const files = [];
    
    async function scan(currentPath, relativePath = '') {
      const entries = await fs.readdir(currentPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        const relPath = path.join(relativePath, entry.name);
        
        if (entry.isDirectory()) {
          await scan(fullPath, relPath);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          
          if (filters.length === 0 || filters.includes(ext) || filters.includes('*')) {
            const stats = await fs.stat(fullPath);
            files.push({
              path: fullPath,
              relativePath: relPath,
              name: entry.name,
              extension: ext,
              size: stats.size,
              modifiedAt: stats.mtime
            });
          }
        }
      }
    }
    
    await scan(dirPath);
    return files;
  }

  async createArchive(sourcePaths, outputName, filters = []) {
    await ensureTempDir();
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${outputName}_${timestamp}.zip`;
    const outputPath = path.join(tempDir, filename);
    
    return new Promise(async (resolve, reject) => {
      const output = createWriteStream(outputPath);
      const archive = archiver('zip', { zlib: { level: 9 } });
      
      output.on('close', async () => {
        try {
          const stats = await fs.stat(outputPath);
          resolve({
            filepath: outputPath,
            filename,
            size: stats.size,
            createdAt: new Date()
          });
        } catch (err) {
          reject(err);
        }
      });
      
      archive.on('error', reject);
      archive.pipe(output);
      
      for (const sourcePath of sourcePaths) {
        const stats = await fs.stat(sourcePath);
        
        if (stats.isDirectory()) {
          const files = await this.scanDirectory(sourcePath, filters);
          
          for (const file of files) {
            archive.file(file.path, { name: file.relativePath });
          }
        } else {
          archive.file(sourcePath, { name: path.basename(sourcePath) });
        }
      }
      
      await archive.finalize();
    });
  }

  async listFiles(dirPath, recursive = true) {
    const files = [];
    
    async function scan(currentPath) {
      const entries = await fs.readdir(currentPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        
        if (entry.isDirectory() && recursive) {
          await scan(fullPath);
        } else if (entry.isFile()) {
          const stats = await fs.stat(fullPath);
          files.push({
            path: fullPath,
            name: entry.name,
            size: stats.size,
            modifiedAt: new Date(stats.mtime),
            modifyTime: Math.floor(stats.mtime.getTime() / 1000)
          });
        }
      }
    }
    
    await scan(dirPath);
    return files;
  }

  async getFileInfo(filePath) {
    const stats = await fs.stat(filePath);
    return {
      path: filePath,
      name: path.basename(filePath),
      size: stats.size,
      modifiedAt: stats.mtime,
      createdAt: stats.birthtime
    };
  }
}

export default FileBackupService;
