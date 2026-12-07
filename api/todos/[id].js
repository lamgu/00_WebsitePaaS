import { supabase, uploadToImgbb, fail, getId } from '../_lib.js';

export default async function handler(req, res) {
  const id = Number(getId(req));
  if (!Number.isInteger(id)) return fail(res, 400, 'ID tidak valid');

  try {
    if (req.method === 'PUT') {
      const b = req.body || {};
      const patch = {};
      if (b.title !== undefined) {
        const title = String(b.title).trim();
        if (!title) return fail(res, 400, 'Judul wajib diisi');
        patch.title = title;
      }
      if (b.done !== undefined) patch.done = !!b.done;
      if (b.image) patch.image = await uploadToImgbb(b.image);
      else if (b.removeImage) patch.image = null;

      if (!Object.keys(patch).length) return fail(res, 400, 'Tidak ada perubahan');
      const { data, error } = await supabase.from('todos').update(patch).eq('id', id).select().maybeSingle();
      if (error) throw error;
      if (!data) return fail(res, 404, 'Tidak ditemukan');
      return res.json(data);
    }

    if (req.method === 'DELETE') {
      const { error } = await supabase.from('todos').delete().eq('id', id);
      if (error) throw error;
      return res.json({ ok: true });
    }

    res.setHeader('Allow', 'PUT, DELETE');
    return fail(res, 405, 'Method tidak diizinkan');
  } catch (e) {
    return fail(res, 500, e.message || 'Terjadi kesalahan');
  }
}
