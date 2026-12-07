import express from 'express';
import multer from 'multer';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const UPLOAD_DIR = path.resolve('uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new DatabaseSync('todos.db');
db.exec(`CREATE TABLE IF NOT EXISTS todos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  image TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
)`);

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) =>
      cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /\.(jpe?g|png|gif|webp|avif)$/i.test(file.originalname) && file.mimetype.startsWith('image/')),
});

const removeFile = (name) => {
  if (name) fs.rm(path.join(UPLOAD_DIR, path.basename(name)), { force: true }, () => {});
};

const app = express();
app.use(express.json());
app.use('/uploads', express.static(UPLOAD_DIR));

// READ
app.get('/api/todos', (_req, res) => {
  res.json(db.prepare('SELECT * FROM todos ORDER BY id DESC').all());
});

// CREATE
app.post('/api/todos', upload.single('image'), (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) {
    if (req.file) removeFile(req.file.filename);
    return res.status(400).json({ error: 'Judul wajib diisi' });
  }
  const r = db
    .prepare('INSERT INTO todos (title, image) VALUES (?, ?)')
    .run(title, req.file ? req.file.filename : null);
  res.status(201).json(db.prepare('SELECT * FROM todos WHERE id = ?').get(r.lastInsertRowid));
});

// UPDATE (judul, status, ganti/hapus gambar)
app.put('/api/todos/:id', upload.single('image'), (req, res) => {
  const old = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
  if (!old) {
    if (req.file) removeFile(req.file.filename);
    return res.status(404).json({ error: 'Tidak ditemukan' });
  }
  const title = req.body.title !== undefined ? req.body.title.trim() : old.title;
  if (!title) {
    if (req.file) removeFile(req.file.filename);
    return res.status(400).json({ error: 'Judul wajib diisi' });
  }
  const done = req.body.done !== undefined ? (req.body.done === '1' || req.body.done === 'true' ? 1 : 0) : old.done;
  let image = old.image;
  if (req.file) {
    image = req.file.filename;
    removeFile(old.image);
  } else if (req.body.removeImage === '1') {
    image = null;
    removeFile(old.image);
  }
  db.prepare('UPDATE todos SET title = ?, done = ?, image = ? WHERE id = ?').run(title, done, image, old.id);
  res.json(db.prepare('SELECT * FROM todos WHERE id = ?').get(old.id));
});

// DELETE
app.delete('/api/todos/:id', (req, res) => {
  const old = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
  if (!old) return res.status(404).json({ error: 'Tidak ditemukan' });
  db.prepare('DELETE FROM todos WHERE id = ?').run(old.id);
  removeFile(old.image);
  res.json({ ok: true });
});

app.use((err, _req, res, _next) => res.status(400).json({ error: err.message }));

// Produksi: sajikan hasil build Vite
if (fs.existsSync('dist')) {
  app.use(express.static('dist'));
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server di http://localhost:${PORT}`));;

