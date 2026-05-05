import React, { useState } from 'react';
import { FtpFile } from '@/lib/ftp-client';

interface FileTreeProps {
  files: FtpFile[];
  onFileSelect: (file: FtpFile) => void;
}

interface TreeNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children: TreeNode[];
  file?: FtpFile;
}

export const FileTree: React.FC<FileTreeProps> = ({ files, onFileSelect }) => {
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set(['/']));

  const buildTree = (): TreeNode[] => {
    const root: TreeNode = {
      name: '/',
      path: '/',
      type: 'directory',
      children: [],
    };

    const pathMap = new Map<string, TreeNode>();
    pathMap.set('/', root);

    files.forEach(file => {
      const parts = file.path.split('/').filter(p => p);
      let currentPath = '';
      
      parts.forEach((part, index) => {
        const parentPath = currentPath || '/';
        currentPath = currentPath ? `${currentPath}/${part}` : `/${part}`;
        
        if (!pathMap.has(currentPath)) {
          const isLast = index === parts.length - 1;
          const node: TreeNode = {
            name: part,
            path: currentPath,
            type: isLast ? file.type : 'directory',
            children: [],
            file: isLast ? file : undefined,
          };
          
          pathMap.set(currentPath, node);
          
          const parent = pathMap.get(parentPath);
          if (parent) {
            parent.children.push(node);
          }
        }
      });
    });

    return [root];
  };

  const toggleDirectory = (path: string) => {
    setExpandedDirs(prev => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const renderNode = (node: TreeNode, level: number = 0): React.ReactNode => {
    const isExpanded = expandedDirs.has(node.path);
    const encodedPath = Buffer.from(node.path).toString('base64');
    const testId = `file-tree-item-${encodedPath}`;

    return (
      <div key={node.path}>
        <div
          className={`flex items-center py-1 px-2 hover:bg-gray-100 cursor-pointer ${
            level > 0 ? 'ml-' + (level * 4) : ''
          }`}
          style={{ paddingLeft: `${level * 20 + 8}px` }}
          onClick={() => {
            if (node.type === 'directory') {
              toggleDirectory(node.path);
            } else if (node.file) {
              onFileSelect(node.file);
            }
          }}
          data-test-id={testId}
        >
          <span className="mr-2">
            {node.type === 'directory' ? (
              isExpanded ? '📂' : '📁'
            ) : (
              '📄'
            )}
          </span>
          <span className="flex-1">{node.name}</span>
          {node.file && (
            <span className="text-xs text-gray-500">
              {formatFileSize(node.file.size)}
            </span>
          )}
        </div>
        {node.type === 'directory' && isExpanded && (
          <div>
            {node.children
              .sort((a, b) => {
                if (a.type !== b.type) {
                  return a.type === 'directory' ? -1 : 1;
                }
                return a.name.localeCompare(b.name);
              })
              .map(child => renderNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const tree = buildTree();
  
  return (
    <div className="border rounded-lg p-4 bg-white">
      <h3 className="text-lg font-semibold mb-4">File Tree</h3>
      <div className="overflow-auto max-h-96">
        {tree.map(node => renderNode(node))}
      </div>
    </div>
  );
};