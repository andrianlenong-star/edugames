import { USER_CREATED_QUIZZES } from '../src/data/userCreatedQuizzes.js';

// In-memory fallback storage for Vercel serverless environment
let inMemoryQuizzes: any[] = [...USER_CREATED_QUIZZES];

export default function handler(req: any, res: any) {
  // Set CORS headers so any client or gawai can access
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method === 'GET') {
    return res.status(200).json({ success: true, data: inMemoryQuizzes });
  }

  if (req.method === 'POST') {
    try {
      const incoming = req.body;
      const payload = incoming?.quizzes || incoming;
      const getTs = (q: any) => {
        const t = q?.updatedAt ? Date.parse(q.updatedAt) : 0;
        return Number.isNaN(t) ? 0 : t;
      };

      if (Array.isArray(payload)) {
        const mergedMap = new Map<string, any>();
        for (const q of inMemoryQuizzes) {
          if (q && q.id) mergedMap.set(q.id, q);
        }
        for (const q of payload) {
          if (q && q.id) {
            const existing = mergedMap.get(q.id);
            if (!existing || getTs(q) >= getTs(existing)) {
              mergedMap.set(q.id, q);
            }
          }
        }
        inMemoryQuizzes = Array.from(mergedMap.values());
      } else if (incoming && typeof incoming === 'object' && incoming.id) {
        const existingIdx = inMemoryQuizzes.findIndex((q: any) => q.id === incoming.id);
        const withTs = { ...incoming, updatedAt: incoming.updatedAt || new Date().toISOString() };
        if (existingIdx !== -1) {
          inMemoryQuizzes[existingIdx] = withTs;
        } else {
          inMemoryQuizzes.unshift(withTs);
        }
      }
      return res.status(200).json({ success: true, data: inMemoryQuizzes, count: inMemoryQuizzes.length });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
