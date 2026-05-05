import React, { useState } from 'react';
import { useWebSocket } from '@/hooks/useWebSocket';
import { FileTree } from '@/components/FileTree';
import { ActivityFeed } from '@/components/ActivityFeed';
import { FilePreview } from '@/components/FilePreview';
import { FtpFile } from '@/lib/ftp-client';
import { SnapshotDiff } from '@/lib/snapshot-diff';

export default function Home() {
  const { isConnected, snapshot, lastDiff } = useWebSocket();
  const [selectedFile, setSelectedFile] = useState<FtpFile | null>(null);
  const [diffs, setDiffs] = useState<SnapshotDiff[]>([]);
  const [pollingInterval, setPollingInterval] = useState<number>(5000);
  const [newInterval, setNewInterval] = useState<string>('5000');

  React.useEffect(() => {
    if (lastDiff) {
      setDiffs(prev => [lastDiff, ...prev].slice(0, 50)); // Keep last 50 diffs
    }
  }, [lastDiff]);

  React.useEffect(() => {
    // Fetch initial config
    fetch('/api/config')
      .then(res => res.json())
      .then(data => setPollingInterval(data.pollingIntervalMs))
      .catch(console.error);
  }, []);

  const handleUpdateInterval = async () => {
    const interval = parseInt(newInterval);
    if (interval >= 1000) {
      const response = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pollingIntervalMs: interval }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setPollingInterval(data.pollingIntervalMs);
        setNewInterval(data.pollingIntervalMs.toString());
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">
              FTP File System Monitor
            </h1>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className={`h-3 w-3 rounded-full ${
                  isConnected ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                <span className="text-sm text-gray-600">
                  {isConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  value={newInterval}
                  onChange={(e) => setNewInterval(e.target.value)}
                  className="w-24 px-2 py-1 border rounded text-sm"
                  min="1000"
                  step="1000"
                />
                <span className="text-sm text-gray-600">ms</span>
                <button
                  onClick={handleUpdateInterval}
                  className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            <FileTree 
              files={snapshot} 
              onFileSelect={setSelectedFile}
            />
            <FilePreview file={selectedFile} />
          </div>
          <div>
            <ActivityFeed diffs={diffs} />
          </div>
        </div>
      </main>
    </div>
  );
}