# Spec: API documentation

Roadmap item: "API documentation" in `ROADMAP.md`.

## Goal

A person who opens the API in a browser can read what every endpoint accepts and returns, and can send real requests from the same page. The description stays in step with the code.

## Behaviour

Done when:

1. `GET /docs` and `GET /docs/` show the same Swagger UI page that renders the API description.
2. `GET /docs/openapi.yaml` returns the API description as an OpenAPI YAML document.
3. Both addresses work without a session, in every environment (`development`, `test`, `production`).
4. `GET /` and any other path under `/docs/` (for example `/docs/unknown`, `/docs/openapi.json`) return 404 `"Route not found"`. The only exception is the files the Swagger UI page needs to load.
5. The description lists every endpoint of the server: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /media`, `POST /media`, `GET /media/{id}`, `PATCH /media/{id}`, `DELETE /media/{id}`.
6. For every endpoint the description gives:
   - the request schema: body, query and path parameters, with their limits (title 1–100 characters after trimming, rating an integer 1–5, `perPage` 1–100 with default 20, `page` from 1, status default `planned`, the fixed sets of types and statuses);
   - the success response and its schema;
   - every error status the endpoint can return, with the error body schema: `{ message, errors }` for a 400 validation error, `{ message }` for any other error;
   - a 500 `"Internal server error"` response with the `{ message }` schema, explained as an unexpected server error after which a retry may help.
7. The descriptions of `POST /media` and `PATCH /media/{id}` state the completion rules from `PRD.md` (rules 10–14): rating only for `completed`, the server sets `completedAt`, leaving `completed` erases rating and `completedAt`.
8. The description states that every `/media` endpoint needs the `session` cookie, and that another user's item is reported as 404.
9. "Try it out" sends real requests for every endpoint to the server that served the page.
10. A person can log in with `POST /auth/login` on the page and then call `/media` endpoints on the same page with that session. No separate "Authorize" step is needed.
11. Request examples use the demo user (`demo@example.com` / `password123`), so "Try it out" works on a seeded database without edits. The login example says that the demo user exists after `npm run db:reset`, and that without the seed you first call `POST /auth/register` with your own email and password, then `POST /auth/login`.
12. All text in the description is in English: titles, explanations, rules and examples.
13. `npm test` fails when the set of paths and methods in `docs/openapi.yaml` differs from the routes of the server, in either direction.
14. `README.md` tells the reader that the documentation is at `http://localhost:3000/docs`.
15. `PRD.md` has a rule: the API description is available without login at `/docs` and `/docs/openapi.yaml`.
16. The "Docs" section of `CLAUDE.md` says to update `docs/openapi.yaml` when an endpoint changes.

## Edge cases

- `/media` calls from the page without a login return 401 `"Unauthorized"`, the same as from any other client.
- `POST /auth/logout` from the page ends the session; later `/media` calls return 401.
- A session started on the page is the browser's session: it lasts 7 days from login (PRD rule 4) and is shared with other tabs on the same server.
- In `production` the session cookie stays `Secure`, so "Try it out" for `/media` works there only over HTTPS. Over plain HTTP the login succeeds, but later `/media` calls return 401. In `development` and `test` it works over `http://localhost`.
- A rating sent with a non-completed status returns 400 on `rating`; the description shows this case.
- The path test compares paths and methods only. A field or response that differs between the code and the description does not fail it.
- A mismatch between the code and `PRD.md` found while writing the description is reported, not fixed, in this task.

## Out of scope

- New endpoints, and changes to how existing endpoints behave.
- Changes to error messages or response formats.
- API versioning (`/v1`) and several versions of the description.
- Server addresses for other environments, HTTPS.
- Generating clients or types from the description.
- Tests that compare real responses with the schemas in the description.

## Open questions

None.
