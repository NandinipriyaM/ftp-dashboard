import * as ftp from 'basic-ftp';
import { Writable } from 'stream';

export interface FtpFile {
  path: string;
  name: string;
  type: 'file' | 'directory';
  size: number;
  modifiedAt: string;
}

export class FtpClient {
  private client: ftp.Client;
  private connected: boolean = false;
  private config: {
    host: string;
    user: string;
    password: string;
    port: number;
    secure: boolean;
  };

  constructor() {
    this.client = new ftp.Client();
    this.client.ftp.verbose = process.env.NODE_ENV === 'development';
    
    this.config = {
      host: process.env.FTP_HOST || 'localhost',
      user: process.env.FTP_USER || 'testuser',
      password: process.env.FTP_PASS || 'testpass',
      port: parseInt(process.env.FTP_PORT || '21'),
      secure: process.env.FTP_SECURE === 'true',
    };
  }

  async connect(): Promise<void> {
    try {
      await this.client.access({
        host: this.config.host,
        user: this.config.user,
        password: this.config.password,
        port: this.config.port,
        secure: this.config.secure,
      });
      this.connected = true;
    } catch (error) {
      this.connected = false;
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    this.client.close();
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  async listDirectory(remotePath: string = '/'): Promise<FtpFile[]> {
    try {
      if (!this.connected) {
        await this.connect();
      }

      const files: FtpFile[] = [];
      await this.recursiveList(remotePath, files);
      return files;
    } catch (error) {
      this.connected = false;
      throw error;
    }
  }

  private async recursiveList(currentPath: string, accumulator: FtpFile[]): Promise<void> {
    const list = await this.client.list(currentPath);
    
    for (const item of list) {
      const fullPath = currentPath === '/' 
        ? `/${item.name}` 
        : `${currentPath}/${item.name}`;
      
      const fileInfo: FtpFile = {
        path: fullPath,
        name: item.name,
        type: item.type === 2 ? 'directory' : 'file',
        size: item.size || 0,
        modifiedAt: item.modifiedAt?.toISOString() || new Date().toISOString(),
      };

      accumulator.push(fileInfo);

      if (fileInfo.type === 'directory') {
        await this.recursiveList(fullPath, accumulator);
      }
    }
  }

  async getFileContent(remotePath: string): Promise<Buffer> {
    try {
      if (!this.connected) {
        await this.connect();
      }

      const chunks: Buffer[] = [];
      const writable = new Writable({
        write(chunk: Buffer, encoding: string, callback: () => void) {
          chunks.push(chunk);
          callback();
        },
      });

      await this.client.downloadTo(writable, remotePath);
      return Buffer.concat(chunks);
    } catch (error) {
      this.connected = false;
      throw error;
    }
  }

  async ensureConnected(): Promise<void> {
    if (!this.connected) {
      await this.connect();
    }
  }
}

export const ftpClient = new FtpClient();