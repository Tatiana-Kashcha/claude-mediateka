# Mediateka API

REST API for a personal list of books, movies, series and games. Node 24+, Express 5, Prisma 7 on SQLite, Zod 4. No frontend.

## Docs

- `PRD.md`: product scope and business rules. Read it before you change media or auth behaviour, add an endpoint or field, or touch a validation rule.
- `ROADMAP.md`: planned tasks in priority order. Read it when you pick the next task or plan a change.
- `specs/`: one spec per feature. Read the feature's spec before you plan, implement or review it.
- `docs/openapi.yaml`: the OpenAPI description served at `/docs`. When you add, remove or change an endpoint (path, method, request, response or error), update it in the same change. `npm test` fails when its paths and methods differ from the routes.

## Reuse before you add

- Request validation: `validate({ body, query, params })` in `src/middleware/validate.ts`. The parsed body replaces `req.body`; parsed query and params go to `res.locals.query` and `res.locals.params`, not `req.query`/`req.params`.
- Current user: put `authenticate` on the router (`src/middleware/authenticate.ts`), then read the user with `getAuthUser(res)`.
- Session cookie: `setSessionCookie`, `clearSessionCookie`, `readSessionToken` in `src/middleware/authenticate.ts`. Token hashing: `hashToken` in `src/helpers/hash-token.ts`.
- Status, rating and `completedAt`: always go through `applyCompletionRule` in `src/media/completion-rule.ts`, for both create and update.
- Schemas: extend `src/media/media.schema.ts` and `src/auth/auth.schema.ts`. Reuse `mediaTypeSchema`, `mediaStatusSchema` (built from the Prisma enums), `ratingSchema`, `mediaIdParamsSchema`. Use `z.strictObject` for request bodies.
- Errors: throw `createError(status, message)` from `http-errors` or let a `ZodError` escape; `src/middleware/error-handler.ts` maps both. Messages are in English.
- Config: read env through `env` in `src/config/env.ts`; add new variables to its schema and to `.env.example`.
- Media queries: scope every query by `userId` (`where: { id, userId }`) and return fields through `mediaSelect` in `src/media/media.service.ts`.

## Checks

Run all three before you report a change as done:

- `npm run lint`
- `npm run typecheck`
- `npm run format:check`

## Gotchas

- Source runs as `.ts` through Node type stripping (`tsconfig.json`: `erasableSyntaxOnly`). Use only erasable syntax: no `enum`, `namespace` or parameter properties. Import local files with the `.ts` extension.
- The Prisma client is generated into `generated/prisma/` (gitignored). After you edit `prisma/schema.prisma`, run `npx prisma generate`, then create a migration.
- `npm test` deletes `test.db` and applies migrations before the run (`vitest.global-setup.ts`). Test files run one at a time against `test.db`.
- `npm run db:reset` wipes `dev.db` and reseeds it. The seed is not idempotent: run it only through `db:reset`.
- `npm run dev` needs a `.env` file (`--env-file`); `npm run setup` creates it from `.env.example`.
- A rating sent for a non-completed item is a 400 on `rating`, thrown as a `ZodError` from `applyCompletionRule`, not from the schema.
