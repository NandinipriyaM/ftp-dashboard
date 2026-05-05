import { useEffect, useState, useCallback } from 'react';
import io, { Socket } from 'socket.io-client';
import { FtpFile } from '@/lib/ftp-client';
import { SnapshotDiff } from '@/lib/snapshot-diff';

interface UseWebSocketReturn {
  socket: Socket | null;
  isConnected: boolean;
  snapshot: FtpFile[];
  lastDiff: SnapshotDiff | null;
}

export function useWebSocket(): UseWebSocketReturn {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [snapshot, setSnapshot] = useState<FtpFile[]>([]);
  const [lastDiff, setLastDiff] = useState<SnapshotDiff | null>(null);

  useEffect(() => {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3000';
    const newSocket = io(wsUrl, {
      path: '/api/socket',
    });

    newSocket.on('connect', () => {
      console.log('WebSocket connected');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    });

    newSocket.on('fs:snapshot', (data: { snapshot: FtpFile[] }) => {
      console.log('Received snapshot:', data.snapshot.length, 'files');
      setSnapshot(data.snapshot);
    });

    newSocket.on('fs:diff', (diff: SnapshotDiff) => {
      console.log('Received diff:', diff);
      setLastDiff(diff);
      
      // Update snapshot with diff
      setSnapshot(prevSnapshot => {
        const newSnapshot = [...prevSnapshot];
        
        // Remove deleted files
        diff.deleted.forEach(deletedFile => {
          const index = newSnapshot.findIndex(f => f.path === deletedFile.path);
          if (index !== -1) {
            newSnapshot.splice(index, 1);
          }
        });
        
        // Update modified files
        diff.modified.forEach(modifiedFile => {
          const index = newSnapshot.findIndex(f => f.path === modifiedFile.path);
          if (index !== -1) {
            newSnapshot[index] = modifiedFile;
          }
        });
        
        // Add new files
        newSnapshot.push(...diff.added);
        
        return newSnapshot;
      });
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  return { socket, isConnected, snapshot, lastDiff };
}