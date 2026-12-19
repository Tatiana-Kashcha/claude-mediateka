import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media with a rating sort", () => {
  // Created oldest to newest.
  const items = [
    { title: "Rated 3 old", status: "completed", rating: 3 },
    { title: "Planned", status: "planned" },
    { title: "Rated 5", status: "completed", rating: 5 },
    { title: "Completed unrated", status: "completed" },
    { title: "Rated 1", status: "completed", rating: 1 },
    { title: "In progress", status: "in_progress" },
    { title: "Rated 3 new", status: "completed", rating: 3 },
  ];

  beforeEach(async () => {
    for (const item of items) {
      await agent.post("/media").send({ type: "book", ...item });
    }
  });

  function titles(res: { body: { items: { title: string }[] } }) {
    return res.body.items.map((item) => item.title);
  }

  const unratedNewestFirst = ["In progress", "Completed unrated", "Planned"];

  it("lists the highest rating first and unrated items last", async () => {
    const res = await agent.get("/media?sort=rating_desc");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual([
      "Rated 5",
      "Rated 3 new",
      "Rated 3 old",
      "Rated 1",
      ...unratedNewestFirst,
    ]);
  });

  it("lists the lowest rating first and unrated items last", async () => {
    const res = await agent.get("/media?sort=rating_asc");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual([
      "Rated 1",
      "Rated 3 new",
      "Rated 3 old",
      "Rated 5",
      ...unratedNewestFirst,
    ]);
  });

  it("sorts together with the status filter", async () => {
    const res = await agent.get("/media?status=completed&sort=rating_desc");

    expect(titles(res)).toEqual([
      "Rated 5",
      "Rated 3 new",
      "Rated 3 old",
      "Rated 1",
      "Completed unrated",
    ]);
    expect(res.body).toMatchObject({ totalItems: 5 });
  });

  it("sorts before splitting into pages", async () => {
    const res = await agent.get("/media?sort=rating_desc&page=2&perPage=3");

    expect(titles(res)).toEqual([
      "Rated 1",
      "In progress",
      "Completed unrated",
    ]);
    expect(res.body).toMatchObject({
      page: 2,
      perPage: 3,
      totalItems: 7,
      totalPages: 3,
    });
  });

  it("moves an item that leaves completed to the unrated group", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow({
      where: { title: "Rated 5" },
    });
    await agent.patch(`/media/${item.id}`).send({ status: "planned" });

    const res = await agent.get("/media?sort=rating_desc");

    expect(titles(res)).toEqual([
      "Rated 3 new",
      "Rated 3 old",
      "Rated 1",
      "In progress",
      "Completed unrated",
      "Rated 5",
      "Planned",
    ]);
  });

  it("rejects an unsupported sort value", async () => {
    const res = await agent.get("/media?sort=title");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
    const { message } = res.body as { message: string };
    expect(message).toMatch(/^sort: .*rating_desc.*rating_asc/);
  });
});

describe("GET /media with a type filter", () => {
  // Created oldest to newest.
  const items = [
    { title: "Dune", type: "book", status: "completed", rating: 4 },
    { title: "Hades", type: "game", status: "completed", rating: 5 },
    { title: "1984", type: "book", status: "planned" },
    { title: "Arrival", type: "movie", status: "completed", rating: 3 },
    { title: "Foundation", type: "book", status: "completed", rating: 5 },
    { title: "Neuromancer", type: "book", status: "completed", rating: 2 },
  ];

  beforeEach(async () => {
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  });

  function titles(res: { body: { items: { title: string }[] } }) {
    return res.body.items.map((item) => item.title);
  }

  it("lists only the items of the requested type", async () => {
    const res = await agent.get("/media?type=book");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Neuromancer", "Foundation", "1984", "Dune"]);
    // The response does not say which filter was applied.
    expect(Object.keys(res.body as object).sort()).toEqual([
      "items",
      "page",
      "perPage",
      "totalItems",
      "totalPages",
    ]);
    expect(res.body).toMatchObject({ totalItems: 4, totalPages: 1 });
  });

  it("lists items of all types without a type", async () => {
    const res = await agent.get("/media");

    expect(res.body).toMatchObject({ totalItems: 6 });
  });

  it("filters by type and status and sorts by rating together", async () => {
    const res = await agent.get(
      "/media?type=book&status=completed&sort=rating_desc",
    );

    expect(titles(res)).toEqual(["Foundation", "Dune", "Neuromancer"]);
    expect(res.body).toMatchObject({ totalItems: 3, totalPages: 1 });
  });

  it("filters before splitting into pages", async () => {
    const res = await agent.get("/media?type=book&page=2&perPage=3");

    expect(titles(res)).toEqual(["Dune"]);
    expect(res.body).toMatchObject({
      page: 2,
      perPage: 3,
      totalItems: 4,
      totalPages: 2,
    });
  });

  it("returns an empty list for a page past the end", async () => {
    const res = await agent.get("/media?type=book&page=3&perPage=3");

    expect(res.body).toMatchObject({ items: [], totalItems: 4 });
  });

  it("returns an empty list when there are no items of the type", async () => {
    const res = await agent.get("/media?type=series");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ items: [], totalItems: 0, totalPages: 0 });
  });

  it("lists an item under its new type after a type change", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow({
      where: { title: "Arrival" },
    });
    await agent.patch(`/media/${item.id}`).send({ type: "series" });

    const movies = await agent.get("/media?type=movie");
    const series = await agent.get("/media?type=series");

    expect(titles(movies)).toEqual([]);
    expect(titles(series)).toEqual(["Arrival"]);
  });

  it.each([
    "type=podcast",
    "type=",
    "type=Book",
    "type=book&type=game",
    "type=book&type=book",
  ])("rejects an invalid type: %s", async (query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
    const { message } = res.body as { message: string };
    expect(message).toMatch(/^type: .*book.*movie.*series.*game/);
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items with a type filter", async () => {
    await agent.post("/media").send({ title: "Celeste", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [{ title: "Celeste" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items with a rating sort", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media?sort=rating_desc");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
