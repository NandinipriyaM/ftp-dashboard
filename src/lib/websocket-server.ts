import { Server, Socket } from 'socket.io';
import { ftpClient, FtpFile } from './ftp-client';
import { diffSnapshots, FileSnapshot } from './snapshot-diff';

let currentSnapshot: FileSnapshot = [];
let pollingInterval: NodeJS.Timeout | null = null;
let pollingIntervalMs = parseInt(process.env.POLLING_INTERVAL_MS || '5000');
let io: Server | null = null;

export function initializeWebSocketServer(server: Server) {
  io = server;

  io.on('connection', async (socket: Socket) => {
    console.log('Client connected:', socket.id);

    // Send initial snapshot
    try {
      if (currentSnapshot.length === 0) {
        await updateSnapshot();
      }
      socket.emit('fs:snapshot', { snapshot: currentSnapshot });
    } catch (error) {
      console.error('Error sending initial snapshot:', error);
    }

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  // Start polling
  startPolling();
}

async function updateSnapshot(): Promise<void> {
  try {
    await ftpClient.ensureConnected();
    const newSnapshot = await ftpClient.listDirectory('/');
    
    if (currentSnapshot.length > 0) {
      const diff = diffSnapshots(currentSnapshot, newSnapshot);
      
      if (diff.added.length > 0 || diff.modified.length > 0 || diff.deleted.length > 0) {
        io?.emit('fs:diff', diff);
      }
    }
    
    currentSnapshot = newSnapshot;
  } catch (error) {
    console.error('Error updating snapshot:', error);
  }
}

function startPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
  }
  
  pollingInterval = setInterval(updateSnapshot, pollingIntervalMs);
}

export function getCurrentSnapshot(): FileSnapshot {
  return currentSnapshot;
}

export function setPollingInterval(intervalMs: number) {
  pollingIntervalMs = intervalMs;
  startPolling();
}

export function getPollingInterval(): number {
  return pollingIntervalMs;
}