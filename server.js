// Server lokal untuk development: memakai handler yang sama dengan Vercel (folder api/).
// Jalankan lewat `npm run dev` (membaca .env).
import express from 'express';
import list from './api/todos/index.js';
import item from './api/todos/[id].js';

const app = express();
app.use(express.json({ limit: '10mb' }));
app.all('/api/todos', list);
app.all('/api/todos/:id', item);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API lokal di http://localhost:${PORT}`));
