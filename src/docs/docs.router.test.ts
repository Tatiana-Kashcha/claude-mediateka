import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { sendFileOptions } from "./docs.router.ts";

describe("GET /docs", () => {
  it("serves the same Swagger UI page with and without the trailing slash", async () => {
    const withoutSlash = await request(app).get("/docs");
    const withSlash = await request(app).get("/docs/");

    expect(withoutSlash.status).toBe(200);
    expect(withoutSlash.type).toBe("text/html");
    expect(withoutSlash.text).toContain("SwaggerUIBundle");
    expect(withoutSlash.text).toContain('url: "/docs/openapi.yaml"');
    expect(withSlash.status).toBe(200);
    expect(withSlash.text).toBe(withoutSlash.text);
  });

  it("serves the files the page loads", async () => {
    const css = await request(app).get("/docs/swagger-ui.css");
    const js = await request(app).get("/docs/swagger-ui-bundle.js");

    expect(css.status).toBe(200);
    expect(css.type).toBe("text/css");
    expect(js.status).toBe(200);
    expect(js.type).toBe("text/javascript");
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("returns the OpenAPI description as YAML without a session", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.type).toBe("application/yaml");
    expect(res.text).toMatch(/^openapi: 3\.1/);
  });
});

describe("paths outside the docs", () => {
  it.each(["/", "/docs/unknown", "/docs/openapi.json", "/docs/index.html"])(
    "returns 404 for %s",
    async (path) => {
      const res = await request(app).get(path);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: "Route not found" });
    },
  );
});

describe("sendFileOptions", () => {
  it("lets sendFile serve a file from a folder whose name starts with a dot", async () => {
    const base = await mkdtemp(join(tmpdir(), "docs-"));
    const folder = join(base, ".hidden-folder");
    await mkdir(folder);
    const filePath = join(folder, "file.txt");
    await writeFile(filePath, "content");
    const fileApp = express();
    fileApp.get("/file", (_req, res) => {
      res.sendFile(filePath, sendFileOptions);
    });

    try {
      const res = await request(fileApp).get("/file");

      expect(res.status).toBe(200);
      expect(res.text).toBe("content");
    } finally {
      await rm(base, { recursive: true, force: true });
    }
  });
});
