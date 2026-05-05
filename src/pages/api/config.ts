import { NextApiRequest, NextApiResponse } from 'next';
import { getPollingInterval, setPollingInterval } from '@/lib/websocket-server';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === 'GET') {
    const interval = getPollingInterval();
    return res.status(200).json({ pollingIntervalMs: interval });
  }

  if (req.method === 'POST') {
    const { pollingIntervalMs } = req.body;
    
    if (typeof pollingIntervalMs !== 'number' || pollingIntervalMs < 1000) {
      return res.status(400).json({ 
        error: 'Invalid polling interval. Must be a number >= 1000' 
      });
    }

    setPollingInterval(pollingIntervalMs);
    return res.status(200).json({ pollingIntervalMs });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}