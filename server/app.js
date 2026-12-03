import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export function createApp(databasePath = process.env.DATABASE_PATH || 'data/notes.sqlite') {
  if (databasePath !== ':memory:') mkdirSync(dirname(resolve(databasePath)), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec(`PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`);
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/api/notes', (_req, res) => res.json(db.prepare('SELECT * FROM notes ORDER BY updated_at DESC, id DESC').all()));
  app.param('id', (req, res, next, id) => {
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return res.status(400).json({ error: 'Invalid note ID.' });
    req.note = db.prepare('SELECT * FROM notes WHERE id = ?').get(Number(id));
    if (!req.note) return res.status(404).json({ error: 'Note not found.' });
    next();
  });
  app.get('/api/notes/:id', (req, res) => res.json(req.note));
  function validate(req, res, next) {
    const { title, content } = req.body || {};
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 120 || typeof content !== 'string' || !content.trim() || content.length > 20000) return res.status(400).json({ error: 'Use a title of 1–120 characters and content of 1–20,000 characters.' });
    req.fields = { title: title.trim(), content };
    next();
  }
  app.post('/api/notes', validate, (req, res) => {
    const now = new Date().toISOString();
    const result = db.prepare('INSERT INTO notes (title,content,created_at,updated_at) VALUES (?,?,?,?)').run(req.fields.title, req.fields.content, now, now);
    const note = db.prepare('SELECT * FROM notes WHERE id=?').get(result.lastInsertRowid);
    res.status(201).location(`/api/notes/${note.id}`).json(note);
  });
  app.put('/api/notes/:id', validate, (req, res) => {
    db.prepare('UPDATE notes SET title=?,content=?,updated_at=? WHERE id=?').run(req.fields.title, req.fields.content, new Date().toISOString(), req.note.id);
    res.json(db.prepare('SELECT * FROM notes WHERE id=?').get(req.note.id));
  });
  app.delete('/api/notes/:id', (req, res) => { db.prepare('DELETE FROM notes WHERE id=?').run(req.note.id); res.status(204).end(); });
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
  app.use(express.static(resolve('dist')));
  app.use((err, _req, res, _next) => {
    if (err.status === 400) return res.status(400).json({ error: 'Invalid JSON body.' });
    if (err.status === 413) return res.status(413).json({ error: 'Request is too large.' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return { app, db };
}
