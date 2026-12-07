import '@phosphor-icons/web/bold';
import './style.css';

const $ = (id) => document.getElementById(id);
const list = $('list');
const empty = $('empty');
const errorEl = $('error');
const addForm = $('add-form');
const summary = $('summary');
const bar = $('bar');
const lightbox = $('lightbox');

let todos = [];
let editingId = null;
let filter = 'all';

async function api(url, options) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan');
  return data;
}

const run = async (fn) => {
  errorEl.textContent = '';
  try {
    await fn();
  } catch (e) {
    errorEl.textContent = e.message;
  }
};

async function load() {
  todos = await api('/api/todos');
  render();
}

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
const icon = (name) => el('i', { className: `ph-bold ph-${name}` });
const withIcon = (name, text) => [icon(name), el('span', { textContent: text })];

function formatDate(s) {
  const d = new Date(s.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function render() {
  const doneCount = todos.filter((t) => t.done).length;
  summary.textContent = todos.length
    ? `${doneCount} dari ${todos.length} tugas selesai`
    : 'Catat apa yang perlu dikerjakan.';

  bar.style.transform = `scaleX(${todos.length ? doneCount / todos.length : 0})`;

  const shown = todos.filter((t) => filter === 'all' || (filter === 'done' ? t.done : !t.done));
  list.replaceChildren(...shown.map((t, i) => {
    const row = t.id === editingId ? editRow(t) : viewRow(t);
    row.style.setProperty('--i', Math.min(i, 8));
    return row;
  }));
  empty.hidden = shown.length > 0;
  empty.querySelector('p').textContent = todos.length ? 'Tidak ada tugas di tab ini.' : 'Belum ada tugas.';
}

function openLightbox(src, alt) {
  const img = lightbox.querySelector('img');
  img.src = src;
  img.alt = alt;
  lightbox.hidden = false;
}
const closeLightbox = () => (lightbox.hidden = true);
$('lightbox-close').onclick = closeLightbox;
lightbox.onclick = (e) => { if (e.target === lightbox) closeLightbox(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

function viewRow(t) {
  const li = el('li', { className: t.done ? 'done' : '' });

  const check = el('button', { className: 'check', title: t.done ? 'Tandai belum selesai' : 'Tandai selesai' }, icon('check'));
  check.onclick = () => run(async () => {
    const fd = new FormData();
    fd.append('done', t.done ? '0' : '1');
    await api(`/api/todos/${t.id}`, { method: 'PUT', body: fd });
    await load();
  });
  li.append(check);

  if (t.image) {
    const thumb = el('button', { className: 'thumb', title: 'Lihat gambar' }, el('img', { src: `/uploads/${t.image}`, alt: t.title }));
    thumb.onclick = () => openLightbox(`/uploads/${t.image}`, t.title);
    li.append(thumb);
  }

  li.append(el('div', { className: 'body' },
    el('span', { className: 'title', textContent: t.title }),
    el('span', { className: 'date' }, icon('calendar-blank'), formatDate(t.created_at))));

  li.append(el('span', { className: t.done ? 'badge green' : 'badge yellow', textContent: t.done ? 'Selesai' : 'Aktif' }));

  const edit = el('button', { className: 'icon-btn', title: 'Edit' }, icon('pencil-simple'));
  edit.onclick = () => { editingId = t.id; render(); };
  const del = el('button', { className: 'icon-btn danger', title: 'Hapus' }, icon('trash'));
  del.onclick = () => run(async () => {
    if (!confirm('Hapus tugas ini?')) return;
    await api(`/api/todos/${t.id}`, { method: 'DELETE' });
    await load();
  });
  li.append(el('div', { className: 'actions' }, edit, del));
  return li;
}

function editRow(t) {
  const form = el('form', { className: 'edit-form' });
  const title = el('input', { type: 'text', value: t.title, required: true });
  const fileId = `edit-file-${t.id}`;
  const file = el('input', { type: 'file', accept: 'image/*', id: fileId, hidden: true });
  const fileLabel = el('label', { className: 'btn ghost', htmlFor: fileId }, ...withIcon('image', t.image ? 'Ganti gambar' : 'Tambah gambar'));
  file.onchange = () => {
    fileLabel.querySelector('span').textContent = file.files[0] ? file.files[0].name.slice(0, 24) : 'Ganti gambar';
  };

  const opts = el('div', { className: 'opts' }, fileLabel, file);
  let remove;
  if (t.image) {
    remove = el('input', { type: 'checkbox' });
    opts.append(el('label', { className: 'remove' }, remove, 'Hapus gambar'));
  }

  const save = el('button', { type: 'submit', className: 'btn primary' }, ...withIcon('check', 'Simpan'));
  const cancel = el('button', { type: 'button', className: 'btn' }, ...withIcon('x', 'Batal'));
  cancel.onclick = () => { editingId = null; render(); };
  opts.append(el('div', { className: 'btns' }, cancel, save));

  form.append(title, opts);
  form.onsubmit = (e) => {
    e.preventDefault();
    run(async () => {
      const fd = new FormData();
      fd.append('title', title.value);
      if (file.files[0]) fd.append('image', file.files[0]);
      if (remove && remove.checked) fd.append('removeImage', '1');
      await api(`/api/todos/${t.id}`, { method: 'PUT', body: fd });
      editingId = null;
      await load();
    });
  };
  return el('li', {}, form);
}

// Form tambah + preview gambar
const addFile = $('add-image');
const addPreview = $('add-preview');
function updateAddPreview() {
  const f = addFile.files[0];
  addPreview.hidden = !f;
  if (f) addPreview.querySelector('img').src = URL.createObjectURL(f);
}
addFile.onchange = updateAddPreview;
$('add-clear').onclick = () => { addFile.value = ''; updateAddPreview(); };

addForm.onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    await api('/api/todos', { method: 'POST', body: new FormData(addForm) });
    addForm.reset();
    updateAddPreview();
    await load();
  });
};

// Tab filter
$('tabs').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  filter = b.dataset.filter;
  document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('active', x === b));
  render();
};

run(load);

