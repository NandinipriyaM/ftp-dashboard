import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // The inlined server.js sets global.ftpConnected
  const isConnected = (global as any).ftpConnected === true;

  return res.status(200).json({
    status: 'ok',
    ftpConnection: isConnected ? 'connected' : 'disconnected',
  });
}