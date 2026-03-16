import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { createReadStream, createWriteStream } from 'fs';
import crypto from 'crypto';
import config from '../config/constants.js';

const readFileAsync = promisify(fs.readFile);
const writeFileAsync = promisify(fs.writeFile);
const mkdirAsync = promisify(fs.mkdir);

export class GoogleDriveAdapter {
  async ensureCredsDir() {
    try {
      await mkdirAsync(config.paths.creds, { recursive: true });
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
  }
  constructor(credentials) {
    this.credentials = credentials;
    this.drive = null;
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;
    
    const { google } = await import('googleapis');
    
    const auth = new google.auth.OAuth2(
      this.credentials.clientId,
      this.credentials.clientSecret,
      'urn:ietf:wg:oauth:2.0:oob'
    );
    
    if (this.credentials.accessToken) {
      auth.setCredentials({
        access_token: this.credentials.accessToken,
        refresh_token: this.credentials.refreshToken
      });
    } else {
      const tokenPath = path.join(config.paths.creds, 'token.json');
      try {
        const token = JSON.parse(await readFileAsync(tokenPath, 'utf8'));
        auth.setCredentials(token);
      } catch (err) {
        throw new Error('No authentication token found. Please authenticate first.');
      }
    }
    
    this.drive = google.drive({ version: 'v3', auth });
    this.initialized = true;
  }

  async getAuthUrl() {
    const { google } = await import('googleapis');
    
    const auth = new google.auth.OAuth2(
      this.credentials.clientId,
      this.credentials.clientSecret,
      'urn:ietf:wg:oauth:2.0:oob'
    );
    
    return auth.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/drive.file']
    });
  }

  async authenticate(code) {
    const { google } = await import('googleapis');
    
    const auth = new google.auth.OAuth2(
      this.credentials.clientId,
      this.credentials.clientSecret,
      'urn:ietf:wg:oauth:2.0:oob'
    );
    
    const { tokens } = await auth.getToken(code);
    
    await this.ensureCredsDir();
    const tokenPath = path.join(config.paths.creds, 'token.json');
    await writeFileAsync(tokenPath, JSON.stringify(tokens, null, 2));
    
    auth.setCredentials(tokens);
    
    this.drive = google.drive({ version: 'v3', auth });
    this.initialized = true;
    
    return tokens;
  }

  async upload(filePath, folderId, metadata = {}) {
    await this.initialize();
    
    const filename = path.basename(filePath);
    
    const requestBody = {
      name: filename,
      parents: folderId ? [folderId] : undefined,
      ...metadata
    };
    
    const media = {
      body: createReadStream(filePath)
    };
    
    try {
      const response = await this.drive.files.create({
        requestBody,
        media,
        fields: 'id, name, size, createdTime'
      });
      
      return {
        id: response.data.id,
        name: response.data.name,
        size: parseInt(response.data.size || 0),
        url: `https://drive.google.com/file/d/${response.data.id}/view`
      };
    } catch (error) {
      throw new Error(`Google Drive upload failed: ${error.message}`);
    }
  }

  async download(fileId, outputPath) {
    await this.initialize();
    
    try {
      const response = await this.drive.files.get(
        { fileId, alt: 'media' },
        { responseType: 'stream' }
      );
      
      return new Promise((resolve, reject) => {
        const writer = createWriteStream(outputPath);
        
        response.data
          .on('end', () => resolve({ path: outputPath }))
          .on('error', err => reject(err))
          .pipe(writer);
      });
    } catch (error) {
      throw new Error(`Google Drive download failed: ${error.message}`);
    }
  }

  async list(folderId, query = '') {
    await this.initialize();
    
    try {
      const params = {
        q: folderId ? `'${folderId}' in parents and trashed = false` : 'trashed = false',
        fields: 'files(id, name, size, mimeType, createdTime, modifiedTime)'
      };
      
      if (query) {
        params.q += ` and name contains '${query}'`;
      }
      
      const response = await this.drive.files.list(params);
      
      return response.data.files.map(file => ({
        id: file.id,
        name: file.name,
        size: parseInt(file.size || 0),
        mimeType: file.mimeType,
        createdTime: file.createdTime,
        modifiedTime: file.modifiedTime
      }));
    } catch (error) {
      throw new Error(`Google Drive list failed: ${error.message}`);
    }
  }

  async delete(fileId) {
    await this.initialize();
    
    try {
      await this.drive.files.delete({ fileId });
      return { success: true };
    } catch (error) {
      throw new Error(`Google Drive delete failed: ${error.message}`);
    }
  }

  async testConnection() {
    try {
      await this.initialize();
      await this.drive.files.list({ pageSize: 1 });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

export default GoogleDriveAdapter;
