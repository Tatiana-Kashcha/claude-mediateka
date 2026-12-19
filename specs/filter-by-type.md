# Spec: Filter the media list by type

Roadmap item: "Filter the media list by type" in `ROADMAP.md`.

## Goal

A user can list only the items of one type in `GET /media`, for example only books. Clients that do not ask for a type see the same list as before.

## Behaviour

Done when:

1. `GET /media` accepts an optional query parameter `type` with exactly one value: `book`, `movie`, `series` or `game`.
2. With `type`, the list contains only the user's items of that type.
3. Without `type`, the list contains items of all types, the same as today.
4. `type` works together with the status filter and the rating sort, in any combination. For example, a client can list only `book` items with the status `completed`, highest rating first.
5. The filter applies to the whole list before it is split into pages. `totalItems` and `totalPages` count only the items of that type.
6. Paging rules do not change (PRD rule 19): page size 1–100, default 20; a page past the end returns an empty list.
7. `type` is case-sensitive, like `status` and `sort`. An unknown value (`podcast`), an empty value (`type=`) and a value in another case (`Book`) each return 400. The error names the `type` parameter and lists the allowed values, like the existing errors for an invalid `status` or `sort`.
8. The list response format stays the same: it does not say which filter was applied.
9. PRD rule 18 allows the filter by type. Today it says "no filter by type".
10. `docs/openapi.yaml` describes `type` for `GET /media`: the allowed values, that it is optional, that it combines with `status` and `sort`, and the 400 for an invalid value. The `GET /media` description no longer says "no filter by type".

## Edge cases

- A user with no items of the requested type gets an empty list with `totalItems` 0 and `totalPages` 0.
- An item whose type is changed appears under its new type only.
- Another user's items never appear in the list, with or without the filter (PRD rule 16).
- `type` sent more than once returns 400 on `type`, with different values (`type=book&type=game`) and with the same value (`type=book&type=book`).

## Out of scope

- Several types in one request.
- Case-insensitive values for `type`, `status` or `sort`.
- Search by title.
- Other filters, for example by rating or by completion date.
- New sort orders.

## Open questions

None.
