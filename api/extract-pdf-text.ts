export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { base64Data } = req.body || {};
    if (!base64Data || typeof base64Data !== 'string') {
      return res.status(400).json({ error: 'Data PDF kosong atau tidak valid.' });
    }

    const buffer = Buffer.from(base64Data, 'base64');
    const { PDFParse } = await import('pdf-parse');
    const parser: any = new PDFParse({ data: buffer, verbosity: 0 });
    await parser.load();
    const result = await parser.getText();
    const text = typeof result === 'string' ? result : result?.text || '';

    return res.status(200).json({ success: true, text });
  } catch (err: any) {
    console.error('[Vercel Serverless] PDF extract error:', err);
    return res.status(500).json({ error: err?.message || 'Gagal mengekstrak teks PDF.' });
  }
}
