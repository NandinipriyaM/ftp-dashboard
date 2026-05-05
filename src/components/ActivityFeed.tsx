import React from 'react';
import { SnapshotDiff } from '@/lib/snapshot-diff';

interface ActivityFeedProps {
  diffs: SnapshotDiff[];
}

interface ActivityItem {
  id: string;
  type: 'added' | 'modified' | 'deleted';
  path: string;
  timestamp: Date;
  size?: number;
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({ diffs }) => {
  const activities: ActivityItem[] = [];

  diffs.forEach((diff, index) => {
    const timestamp = new Date();
    
    diff.added.forEach(file => {
      activities.push({
        id: `added-${file.path}-${index}`,
        type: 'added',
        path: file.path,
        timestamp,
        size: file.size,
      });
    });
    
    diff.modified.forEach(file => {
      activities.push({
        id: `modified-${file.path}-${index}`,
        type: 'modified',
        path: file.path,
        timestamp,
        size: file.size,
      });
    });
    
    diff.deleted.forEach(file => {
      activities.push({
        id: `deleted-${file.path}-${index}`,
        type: 'deleted',
        path: file.path,
        timestamp,
        size: file.size,
      });
    });
  });

  // Sort by timestamp descending
  activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  const getActivityIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'added': return '➕';
      case 'modified': return '✏️';
      case 'deleted': return '❌';
    }
  };

  const getActivityColor = (type: ActivityItem['type']) => {
    switch (type) {
      case 'added': return 'text-green-600';
      case 'modified': return 'text-blue-600';
      case 'deleted': return 'text-red-600';
    }
  };

  const formatTimestamp = (date: Date): string => {
    return date.toLocaleTimeString();
  };

  return (
    <div className="border rounded-lg p-4 bg-white">
      <h3 className="text-lg font-semibold mb-4">Activity Feed</h3>
      <div 
        className="overflow-auto max-h-96 space-y-2"
        data-test-id="activity-feed"
      >
        {activities.length === 0 ? (
          <p className="text-gray-500 text-center py-4">
            No activities yet
          </p>
        ) : (
          activities.map(activity => {
            const encodedPath = Buffer.from(activity.path).toString('base64');
            const testId = `activity-item-${activity.type}-${encodedPath}`;
            
            return (
              <div
                key={activity.id}
                className="border-l-4 border-gray-200 pl-3 py-2 hover:bg-gray-50"
                data-test-id={testId}
              >
                <div className="flex items-center space-x-2">
                  <span className="text-xl">{getActivityIcon(activity.type)}</span>
                  <div className="flex-1">
                    <div className={`font-medium ${getActivityColor(activity.type)}`}>
                      {activity.type.charAt(0).toUpperCase() + activity.type.slice(1)}
                    </div>
                    <div className="text-sm text-gray-600 truncate">
                      {activity.path}
                    </div>
                    {activity.size !== undefined && (
                      <div className="text-xs text-gray-500">
                        Size: {activity.size} bytes
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-gray-400">
                    {formatTimestamp(activity.timestamp)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};