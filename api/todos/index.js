import { supabase, uploadToImgbb, fail } from '../_lib.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('todos').select('*').order('id', { ascending: false });
      if (error) throw error;
      return res.json(data);
    }

    if (req.method === 'POST') {
      const title = (req.body?.title || '').trim();
      if (!title) return fail(res, 400, 'Judul wajib diisi');
      const image = req.body.image ? await uploadToImgbb(req.body.image) : null;
      const { data, error } = await supabase.from('todos').insert({ title, image }).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    res.setHeader('Allow', 'GET, POST');
    return fail(res, 405, 'Method tidak diizinkan');
  } catch (e) {
    return fail(res, 500, e.message || 'Terjadi kesalahan');
  }
}
