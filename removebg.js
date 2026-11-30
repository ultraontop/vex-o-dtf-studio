export const config = {
  api: {
    bodyParser: {
      sizeLimit: '8mb',
    },
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { image_file_b64, size = 'preview', apiKey } = req.body || {};
    const finalKey = (apiKey || process.env.REMOVE_BG_API_KEY || '').trim();

    if (!finalKey) {
      return res.status(400).json({ error: 'Missing remove.bg API key.' });
    }
    if (!image_file_b64) {
      return res.status(400).json({ error: 'Missing image data.' });
    }

    const formData = new FormData();
    formData.append('image_file_b64', image_file_b64);
    formData.append('size', size);
    formData.append('format', 'png');

    const upstream = await fetch('https://api.remove.bg/v1.0/removebg', {
      method: 'POST',
      headers: { 'X-Api-Key': finalKey },
      body: formData,
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      res.status(upstream.status);
      try {
        return res.json(JSON.parse(errText));
      } catch {
        return res.json({ error: errText || `Upstream HTTP ${upstream.status}` });
      }
    }

    const arrayBuffer = await upstream.arrayBuffer();
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(Buffer.from(arrayBuffer));
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Proxy error' });
  }
}
