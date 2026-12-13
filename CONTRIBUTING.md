# Contributing

This project has a frontend and a backend — make sure you test both sides.
No external database is needed: SQLite runs through Node's built-in module.

```bash
npm ci
npm run dev          # API on :3001 + Vite on http://localhost:5173
npm test             # API integration tests
npm run typecheck
npm run build
```

Requires Node.js >= 22.13. Open an issue before working on anything
significant. PRs for bug fixes can come directly.
