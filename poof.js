export const config = {
  api: {
    bodyParser: {
      sizeLimit: '6mb',
    },
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { image_b64, mime = 'image/png', size = 'full', apiKey } = req.body || {};
    const finalKey = (apiKey || process.env.POOF_API_KEY || '').trim();

    if (!finalKey) {
      return res.status(400).json({ error: 'Missing Poof.bg API key.' });
    }
    if (!image_b64) {
      return res.status(400).json({ error: 'Missing image data.' });
    }

    const buffer = Buffer.from(image_b64, 'base64');
    const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : 'png';
    const blob = new Blob([buffer], { type: mime });

    const formData = new FormData();
    formData.append('file', blob, `artwork.${ext}`);
    formData.append('size', size);
    formData.append('format', 'png');

    const upstream = await fetch('https://api.poof.bg/v1/remove', {
      method: 'POST',
      headers: { 'x-api-key': finalKey },
      body: formData,
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      res.status(upstream.status);
      try {
        return res.json(JSON.parse(errText));
      } catch {
        return res.json({ error: errText || `Poof upstream HTTP ${upstream.status}` });
      }
    }

    const arrayBuffer = await upstream.arrayBuffer();
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(Buffer.from(arrayBuffer));
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Poof proxy error' });
  }
}
