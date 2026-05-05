import React, { useEffect, useState } from 'react';
import { FtpFile } from '@/lib/ftp-client';

interface FilePreviewProps {
  file: FtpFile | null;
}

export const FilePreview: React.FC<FilePreviewProps> = ({ file }) => {
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setContent('');
      setError(null);
      return;
    }

    const fetchContent = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const response = await fetch(`/api/ftp/preview?path=${encodeURIComponent(file.path)}`);
        
        if (!response.ok) {
          throw new Error('Failed to load file');
        }
        
        const contentType = response.headers.get('content-type');
        
        if (contentType?.startsWith('text/') || contentType === 'application/json') {
          const text = await response.text();
          setContent(text);
        } else if (contentType?.startsWith('image/')) {
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          setContent(`<img src="${url}" alt="${file.name}" class="max-w-full h-auto" />`);
        } else {
          setContent('Binary file - preview not available');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load file');
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, [file]);

  if (!file) {
    return (
      <div className="border rounded-lg p-4 bg-white">
        <h3 className="text-lg font-semibold mb-4">File Preview</h3>
        <p className="text-gray-500 text-center py-8">
          Select a file to preview its content
        </p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-4 bg-white">
      <h3 className="text-lg font-semibold mb-4">
        Preview: {file.name}
      </h3>
      <div 
        className="overflow-auto max-h-96"
        data-test-id="file-preview-panel"
      >
        {loading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        )}
        
        {error && (
          <div className="text-red-600 text-center py-8">
            Error: {error}
          </div>
        )}
        
        {!loading && !error && (
          content.startsWith('<img') ? (
            <div dangerouslySetInnerHTML={{ __html: content }} />
          ) : (
            <pre className="text-sm font-mono whitespace-pre-wrap">
              {content}
            </pre>
          )
        )}
      </div>
    </div>
  );
};