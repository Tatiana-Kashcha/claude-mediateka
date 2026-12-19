# Mediateka: Product Requirements

## Product

Mediateka is a REST API where a person keeps a private list of books, movies, series and games they plan to consume, are consuming, or have finished. It serves one user per account; each user sees only their own items. There is no frontend. It is a learning project with fictional data.

## Features

- Accounts: register, log in, log out, get the current user.
- Media items: create, read, update and delete your own items.
- List: your items, newest first or sorted by rating, paginated, with optional filters by status and by type.

## Business rules

### Accounts and sessions

1. Email is unique and stored in lower case.
2. Password has at least 8 characters at registration.
3. A wrong email and a wrong password give the same error: "Invalid email or password".
4. A session lasts 7 days from login or registration. It is not extended by activity.
5. Every media endpoint requires a logged-in user.

### Media items

6. An item has a title, a type, a status, an optional rating and a completion date.
7. Title: 1–100 characters after trimming spaces.
8. Type is one of: book, movie, series, game. This set is final.
9. Status is one of: planned, in_progress, completed. This set is final. New items default to planned.
10. Rating is an integer from 1 to 5, allowed only when the status is completed. Sending a rating for any other status is an error.
11. Rating is optional for a completed item. It can be changed but not cleared.
12. The server sets the completion date when an item becomes completed. Clients cannot set or edit it.
13. An item that stays completed keeps its completion date and its rating unless a new rating is sent.
14. Moving an item from completed back to planned or in_progress erases its rating and completion date.
15. Duplicates are allowed: one user can have several items with the same title and type.
16. A user can see, change and delete only their own items. Someone else's item is reported as not found.
17. Deleting a user deletes their sessions and items.

### List

18. By default, sorted by creation date, newest first. A client can ask for a rating sort instead: highest rating first (`sort=rating_desc`) or lowest rating first (`sort=rating_asc`). In both directions, items without a rating come last, and items with the same rating (or without one) are newest first. Any other `sort` value is an error. A client can list only one type of item (`type=book`, `movie`, `series` or `game`); the type filter combines with the status filter and the rating sort, and any other `type` value is an error. No other sort, no other filter, no search.
19. Page size is 1–100, default 20. A page past the end returns an empty list.

### API

20. All API messages are in English.
21. The API description is available without login at `/docs` (Swagger UI) and `/docs/openapi.yaml` (OpenAPI YAML).

## Open questions

- Should sessions be extended by activity, and should expired sessions be cleaned up in the background?
- Should login be rate-limited?
- Should users be able to change their password or delete their account?
- Should the password have a maximum length? (bcrypt uses only the first 72 bytes.)
- Is a frontend planned, and in which language?
