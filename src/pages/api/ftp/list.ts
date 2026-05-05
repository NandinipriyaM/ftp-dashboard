import { NextApiRequest, NextApiResponse } from 'next';
import { ftpClient } from '@/lib/ftp-client';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { path = '/' } = req.query;

  try {
    await ftpClient.ensureConnected();
    const files = await ftpClient.listDirectory(path as string);
    res.status(200).json({ files });
  } catch (error) {
    console.error('Error listing directory:', error);
    res.status(500).json({ 
      error: 'Failed to list directory',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}