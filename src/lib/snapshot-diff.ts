import { FtpFile } from './ftp-client';

export type FileSnapshot = FtpFile[];

export interface SnapshotDiff {
  added: FtpFile[];
  modified: FtpFile[];
  deleted: FtpFile[];
}

export function diffSnapshots(previous: FileSnapshot, current: FileSnapshot): SnapshotDiff {
  const previousMap = new Map<string, FtpFile>();
  const currentMap = new Map<string, FtpFile>();
  
  previous.forEach(file => previousMap.set(file.path, file));
  current.forEach(file => currentMap.set(file.path, file));

  const added: FtpFile[] = [];
  const modified: FtpFile[] = [];
  const deleted: FtpFile[] = [];

  // Find added and modified files
  current.forEach(file => {
    const previousFile = previousMap.get(file.path);
    if (!previousFile) {
      added.push(file);
    } else if (
      previousFile.size !== file.size || 
      previousFile.modifiedAt !== file.modifiedAt
    ) {
      modified.push(file);
    }
  });

  // Find deleted files
  previous.forEach(file => {
    if (!currentMap.has(file.path)) {
      deleted.push(file);
    }
  });

  return { added, modified, deleted };
}