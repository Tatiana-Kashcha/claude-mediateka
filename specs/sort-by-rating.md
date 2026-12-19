# Spec: Sort the media list by rating

Roadmap item: "Sort the media list by rating" in `ROADMAP.md`.

## Goal

A user can see their best-rated or worst-rated items first in `GET /media`. Clients that do not ask for a sort see the same order as before.

## Behaviour

Done when:

1. `GET /media` without a sort returns items newest first, the same order as today.
2. A client can ask `GET /media` for a rating sort in one of two directions: highest rating first, or lowest rating first.
3. In both directions, items without a rating come after all rated items. An item has no rating when its status is `planned` or `in_progress`, or when it is `completed` without a rating. These items stay in the list.
4. Items with the same rating are ordered newest first by creation date. The group without a rating is ordered the same way. This order is the same in both directions: lowest rating first does not reverse it.
5. The rating sort works together with the status filter. For example, a client can list only `completed` items, highest rating first.
6. The sort applies to the whole list before it is split into pages. Page 2 continues the order of page 1, and `totalItems` and `totalPages` are the same as without the sort.
7. Paging rules do not change (PRD rule 19): page size 1–100, default 20; a page past the end returns an empty list.
8. A sort value that the API does not support returns 400. The error names the sort parameter and lists the allowed values, like the existing errors for an invalid `status` or `page`.
9. PRD rule 18 describes the new order: newest first by default, with an optional rating sort in both directions, unrated items last, and newest first within the same rating.
10. `docs/openapi.yaml` describes the sort for `GET /media`: the allowed values, the default order, where unrated items go, the order within the same rating, and the 400 for an unsupported value.

## Edge cases

- A user with no rated items gets all items, newest first, with either direction.
- With the status filter `planned` or `in_progress`, no item has a rating, so either direction returns items newest first.
- With the status filter `completed`, completed items without a rating come after the rated ones.
- An item that leaves `completed` loses its rating (PRD rule 14) and moves to the group without a rating.
- Another user's items never appear in the list, with or without the sort (PRD rule 16).

## Out of scope

- Sorting by any other field: title, type, completion date, update date.
- Oldest first by creation date.
- A sort over several fields chosen by the client.
- The filter by type. It is a separate item in `ROADMAP.md`.
- Search.

## Decisions

- The sort query parameter is `sort`, with the values `rating_desc` (highest rating first) and `rating_asc` (lowest rating first).
- The default order (newest first) applies only when `sort` is absent. There is no explicit value for it.
- The list response format stays the same: it does not say which sort was applied.
