import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

// Upload gambar (base64 tanpa prefix data:) ke ImgBB, kembalikan URL.
export async function uploadToImgbb(base64) {
  const body = new URLSearchParams({ image: base64 });
  const res = await fetch(`https://api.imgbb.com/1/upload?key=${process.env.IMGBB_API_KEY}`, {
    method: 'POST',
    body,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || 'Upload gambar gagal');
  }
  return json.data.url;
}

export const fail = (res, status, message) => res.status(status).json({ error: message });

export const getId = (req) => req.query?.id ?? req.params?.id;
