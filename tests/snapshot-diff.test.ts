import { diffSnapshots, FileSnapshot, SnapshotDiff } from '../src/lib/snapshot-diff';
import { FtpFile } from '../src/lib/ftp-client';

describe('Snapshot Diff Function', () => {
  const createFile = (path: string, size: number, modifiedAt: string): FtpFile => ({
    path,
    name: path.split('/').pop() || '',
    type: 'file',
    size,
    modifiedAt,
  });

  describe('Empty to populated snapshot', () => {
    test('should detect all files as added', () => {
      const previous: FileSnapshot = [];
      const current: FileSnapshot = [
        createFile('/test1.txt', 100, '2024-01-01T00:00:00Z'),
        createFile('/test2.txt', 200, '2024-01-01T00:00:00Z'),
      ];

      const diff = diffSnapshots(previous, current);

      expect(diff.added).toHaveLength(2);
      expect(diff.modified).toHaveLength(0);
      expect(diff.deleted).toHaveLength(0);
      expect(diff.added).toEqual(current);
    });
  });

  describe('Identical snapshots', () => {
    test('should detect no changes', () => {
      const snapshot: FileSnapshot = [
        createFile('/test1.txt', 100, '2024-01-01T00:00:00Z'),
        createFile('/test2.txt', 200, '2024-01-01T00:00:00Z'),
      ];

      const diff = diffSnapshots(snapshot, snapshot);

      expect(diff.added).toHaveLength(0);
      expect(diff.modified).toHaveLength(0);
      expect(diff.deleted).toHaveLength(0);
    });
  });

  describe('Only added files', () => {
    test('should detect new files', () => {
      const previous: FileSnapshot = [
        createFile('/test1.txt', 100, '2024-01-01T00:00:00Z'),
      ];
      const newFile = createFile('/test2.txt', 200, '2024-01-01T00:00:00Z');
      const current: FileSnapshot = [...previous, newFile];

      const diff = diffSnapshots(previous, current);

      expect(diff.added).toHaveLength(1);
      expect(diff.added[0]).toEqual(newFile);
      expect(diff.modified).toHaveLength(0);
      expect(diff.deleted).toHaveLength(0);
    });
  });

  describe('Only modified files', () => {
    test('should detect size changes', () => {
      const previous: FileSnapshot = [
        createFile('/test1.txt', 100, '2024-01-01T00:00:00Z'),
      ];
      const current: FileSnapshot = [
        createFile('/test1.txt', 150, '2024-01-01T00:00:00Z'),
      ];

      const diff = diffSnapshots(previous, current);

      expect(diff.added).toHaveLength(0);
      expect(diff.modified).toHaveLength(1);
      expect(diff.modified[0].size).toBe(150);
      expect(diff.deleted).toHaveLength(0);
    });

    test('should detect modification time changes', () => {
      const previous: FileSnapshot = [
        createFile('/test1.txt', 100, '2024-01-01T00:00:00Z'),
      ];
      const current: FileSnapshot = [
        createFile('/test1.txt', 100, '2024-01-02T00:00:00Z'),
      ];

      const diff = diffSnapshots(previous, current);

      expect(diff.added).toHaveLength(0);
      expect(diff.modified).toHaveLength(1);
      expect(diff.modified[0].modifiedAt).toBe('2024-01-02T00:00:00Z');
      expect(diff.deleted).toHaveLength(0);
    });
  });

  describe('Only deleted files', () => {
    test('should detect removed files', () => {
      const deletedFile = createFile('/test2.txt', 200, '2024-01-01T00:00:00Z');
      const previous: FileSnapshot = [
        createFile('/test1.txt', 100, '2024-01-01T00:00:00Z'),
        deletedFile,
      ];
      const current: FileSnapshot = [
        createFile('/test1.txt', 100, '2024-01-01T00:00:00Z'),
      ];

      const diff = diffSnapshots(previous, current);

      expect(diff.added).toHaveLength(0);
      expect(diff.modified).toHaveLength(0);
      expect(diff.deleted).toHaveLength(1);
      expect(diff.deleted[0]).toEqual(deletedFile);
    });
  });

  describe('Mixed scenario', () => {
    test('should detect all types of changes simultaneously', () => {
      const previous: FileSnapshot = [
        createFile('/keep.txt', 100, '2024-01-01T00:00:00Z'),
        createFile('/modify.txt', 200, '2024-01-01T00:00:00Z'),
        createFile('/delete.txt', 300, '2024-01-01T00:00:00Z'),
      ];
      
      const newFile = createFile('/add.txt', 400, '2024-01-01T00:00:00Z');
      const current: FileSnapshot = [
        createFile('/keep.txt', 100, '2024-01-01T00:00:00Z'),
        createFile('/modify.txt', 250, '2024-01-01T00:00:00Z'),
        newFile,
      ];

      const diff = diffSnapshots(previous, current);

      expect(diff.added).toHaveLength(1);
      expect(diff.added[0]).toEqual(newFile);
      
      expect(diff.modified).toHaveLength(1);
      expect(diff.modified[0].path).toBe('/modify.txt');
      expect(diff.modified[0].size).toBe(250);
      
      expect(diff.deleted).toHaveLength(1);
      expect(diff.deleted[0].path).toBe('/delete.txt');
    });
  });

  describe('Nested paths', () => {
    test('should handle nested directory structures', () => {
      const previous: FileSnapshot = [
        createFile('/dir/file1.txt', 100, '2024-01-01T00:00:00Z'),
        createFile('/dir/subdir/file2.txt', 200, '2024-01-01T00:00:00Z'),
      ];
      
      const current: FileSnapshot = [
        createFile('/dir/file1.txt', 100, '2024-01-01T00:00:00Z'),
        createFile('/dir/subdir/file2.txt', 250, '2024-01-01T00:00:00Z'),
        createFile('/dir/newfile.txt', 300, '2024-01-01T00:00:00Z'),
      ];

      const diff = diffSnapshots(previous, current);

      expect(diff.added).toHaveLength(1);
      expect(diff.added[0].path).toBe('/dir/newfile.txt');
      
      expect(diff.modified).toHaveLength(1);
      expect(diff.modified[0].path).toBe('/dir/subdir/file2.txt');
      
      expect(diff.deleted).toHaveLength(0);
    });
  });
});