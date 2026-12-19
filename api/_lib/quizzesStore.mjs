import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function extractQuizzesFromTs(raw) {
  const match = raw.match(/export\s+const\s+USER_CREATED_QUIZZES\s*(?::[^=]+)?=\s*(\[[\s\S]*\])\s*;?\s*$/);
  if (!match) return null;
  const parsed = JSON.parse(match[1]);
  return Array.isArray(parsed) ? parsed : null;
}

function loadInitialQuizzes() {
  const tsCandidates = [
    path.resolve(__dirname, '../../src/data/userCreatedQuizzes.ts'),
    path.resolve(process.cwd(), 'src/data/userCreatedQuizzes.ts'),
  ];

  for (const filePath of tsCandidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = extractQuizzesFromTs(raw);
        if (parsed) return parsed;
      }
    } catch (err) {
      console.warn('[API quizzesStore] Could not parse userCreatedQuizzes.ts:', err?.message || err);
    }
  }

  const jsonCandidates = [
    path.resolve(__dirname, '../../storage/custom_quizzes.json'),
    path.resolve(process.cwd(), 'storage/custom_quizzes.json'),
  ];

  for (const filePath of jsonCandidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw || '[]');
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.warn('[API quizzesStore] Could not parse custom_quizzes.json:', err?.message || err);
    }
  }

  return [];
}

let inMemoryQuizzes = loadInitialQuizzes();

function getQuizTimestamp(quiz) {
  const ts = quiz?.updatedAt ? Date.parse(quiz.updatedAt) : 0;
  return Number.isNaN(ts) ? 0 : ts;
}

function parseRequestBody(body) {
  if (typeof body === 'string') {
    const trimmed = body.trim();
    if (!trimmed) return null;
    return JSON.parse(trimmed);
  }
  return body;
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );
}

function getQuizIdFromRequest(req) {
  const queryId = req?.query?.id;
  if (typeof queryId === 'string' && queryId.trim()) return queryId.trim();
  if (Array.isArray(queryId) && typeof queryId[0] === 'string' && queryId[0].trim()) {
    return queryId[0].trim();
  }
  return null;
}

export function getInMemoryQuizzes() {
  return inMemoryQuizzes;
}

export function handleQuizzesRequest(req, res) {
  try {
    setCorsHeaders(res);

    if (req.method === 'OPTIONS') {
      res.status(200).end();
      return;
    }

    const id = getQuizIdFromRequest(req);

    if (req.method === 'GET') {
      if (id) {
        const found = inMemoryQuizzes.find((q) => q && q.id === id);
        if (!found) {
          return res.status(404).json({ error: 'Kuis tidak ditemukan' });
        }
        return res.status(200).json({ success: true, data: found });
      }
      return res.status(200).json({ success: true, data: inMemoryQuizzes });
    }

    if (req.method === 'POST') {
      const incoming = parseRequestBody(req.body);
      const payload = incoming && typeof incoming === 'object' && 'quizzes' in incoming
        ? incoming.quizzes
        : incoming;

      if (Array.isArray(payload)) {
        const mergedMap = new Map();
        for (const q of inMemoryQuizzes) {
          if (q && q.id) mergedMap.set(q.id, q);
        }
        for (const q of payload) {
          if (q && q.id) {
            const existing = mergedMap.get(q.id);
            if (!existing || getQuizTimestamp(q) >= getQuizTimestamp(existing)) {
              mergedMap.set(q.id, q);
            }
          }
        }
        inMemoryQuizzes = Array.from(mergedMap.values());
      } else if (incoming && typeof incoming === 'object' && incoming.id) {
        const existingIdx = inMemoryQuizzes.findIndex((q) => q && q.id === incoming.id);
        const withTs = { ...incoming, updatedAt: incoming.updatedAt || new Date().toISOString() };
        if (existingIdx !== -1) {
          inMemoryQuizzes[existingIdx] = { ...inMemoryQuizzes[existingIdx], ...withTs };
        } else {
          inMemoryQuizzes.unshift(withTs);
        }
      } else {
        return res.status(400).json({ error: 'Data kuis tidak valid' });
      }

      return res.status(200).json({
        success: true,
        data: inMemoryQuizzes,
        count: inMemoryQuizzes.length,
      });
    }

    if (req.method === 'DELETE') {
      if (!id) {
        return res.status(400).json({ error: 'ID kuis wajib disertakan' });
      }
      inMemoryQuizzes = inMemoryQuizzes.filter((q) => q && q.id !== id);
      return res.status(200).json({ success: true, message: 'Kuis berhasil dihapus', id });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Internal Server Error' });
  }
}
