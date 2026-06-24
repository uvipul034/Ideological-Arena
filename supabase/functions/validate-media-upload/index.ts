import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Magic-byte signatures for allowed MIME types
const MAGIC: Array<{ mime: string; bytes: number[]; offset?: number }> = [
  // JPEG: FF D8 FF
  { mime: 'image/jpeg', bytes: [0xFF, 0xD8, 0xFF] },
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] },
  // WebP: RIFF....WEBP
  { mime: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46], offset: 0 },
  // MP4: ftyp at offset 4
  { mime: 'video/mp4', bytes: [0x66, 0x74, 0x79, 0x70], offset: 4 },
  // WebM: 1A 45 DF A3
  { mime: 'video/webm', bytes: [0x1A, 0x45, 0xDF, 0xA3] },
  // PDF: %PDF
  { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] },
  // DOCX (ZIP): PK
  { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', bytes: [0x50, 0x4B, 0x03, 0x04] },
  // TXT: allow any bytes — validated by declared type only (plain text has no magic)
  { mime: 'text/plain', bytes: [] },
];

const ALLOWED_MIMES = new Set(MAGIC.map(m => m.mime));

function detectMime(header: Uint8Array): string | null {
  for (const sig of MAGIC) {
    if (sig.bytes.length === 0) continue; // text/plain — no magic
    const offset = sig.offset ?? 0;
    const match = sig.bytes.every((b, i) => header[offset + i] === b);
    if (match) {
      // Extra WebP check: bytes 8-11 must be WEBP
      if (sig.mime === 'image/webp') {
        const webp = [0x57, 0x45, 0x42, 0x50];
        if (!webp.every((b, i) => header[8 + i] === b)) continue;
      }
      return sig.mime;
    }
  }
  return null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  try {
    const body = await req.json() as { header: number[]; declared_mime: string };
    const { header, declared_mime } = body;

    if (!header || !Array.isArray(header) || header.length < 4) {
      return new Response(JSON.stringify({ valid: false, error: 'Invalid header bytes' }), {
        status: 400,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    if (!ALLOWED_MIMES.has(declared_mime)) {
      return new Response(JSON.stringify({ valid: false, error: 'Disallowed file type' }), {
        status: 400,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    const headerBytes = new Uint8Array(header);

    // For text/plain: no magic bytes exist, trust declared type
    if (declared_mime === 'text/plain') {
      return new Response(JSON.stringify({ valid: true }), {
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    const detected = detectMime(headerBytes);

    if (!detected) {
      return new Response(JSON.stringify({ valid: false, error: 'Could not identify file type from header bytes' }), {
        status: 400,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    if (detected !== declared_mime) {
      return new Response(JSON.stringify({
        valid: false,
        error: `File type mismatch: declared ${declared_mime} but detected ${detected}`,
      }), {
        status: 400,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ valid: true }), {
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ valid: false, error: String(err) }), {
      status: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }
});
