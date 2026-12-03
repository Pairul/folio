import { createApp } from './app.js';
const { app, db } = createApp();
const server = app.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log(`Folio: http://localhost:${process.env.PORT || 3000}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => { db.close(); process.exit(0); }));
