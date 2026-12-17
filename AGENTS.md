# AGENTS.md

- Verify changes with `npm run build`. It type-checks and statically exports to `out/`.
- Node.js is installed at `C:\Program Files\nodejs`. If a shell can't find `node`, reload PATH from the registry first.
- Course content lives in `content/` (see README). Phase definitions are in `content/course.json`.
- All user state goes through `src/lib/progress.ts` (localStorage). Don't add a backend.
