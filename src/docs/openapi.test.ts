import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { app } from "../app.ts";

const HTTP_METHODS = new Set([
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
]);

// Not part of the API description.
const IGNORED_MOUNTS = new Set(["/docs"]);

type Layer = {
  rawPath?: unknown;
  route?: { path: unknown; methods: Record<string, boolean> };
  handle?: { stack?: unknown };
};

function isLayerStack(value: unknown): value is Layer[] {
  return Array.isArray(value);
}

// Turns an Express path such as "/media" + "/:id" into "/media/{id}".
function toOpenApiPath(prefix: string, path: string): string {
  const joined = `${prefix}${path}`.replace(/:(\w+)/g, "{$1}");
  return joined.length > 1 ? joined.replace(/\/$/, "") : joined;
}

// Walks the router stack. Uses `rawPath`, an internal field of `router` 2.x.
function collectRoutes(stack: Layer[], prefix: string): string[] {
  return stack.flatMap((layer) => {
    if (layer.route !== undefined && typeof layer.route.path === "string") {
      const path = toOpenApiPath(prefix, layer.route.path);
      return Object.keys(layer.route.methods)
        .filter((method) => HTTP_METHODS.has(method))
        .map((method) => `${method.toUpperCase()} ${path}`);
    }
    const nested = layer.handle?.stack;
    if (isLayerStack(nested) && typeof layer.rawPath === "string") {
      if (IGNORED_MOUNTS.has(layer.rawPath)) {
        return [];
      }
      return collectRoutes(nested, `${prefix}${layer.rawPath}`);
    }
    return [];
  });
}

function serverRoutes(): string[] {
  const stack: unknown = (app as unknown as { router: { stack: unknown } })
    .router.stack;
  if (!isLayerStack(stack)) {
    throw new Error("Cannot read the Express router stack");
  }
  return collectRoutes(stack, "").sort();
}

async function describedRoutes(): Promise<string[]> {
  const text = await readFile(
    new URL("../../docs/openapi.yaml", import.meta.url),
    "utf8",
  );
  const document = parse(text) as {
    paths: Record<string, Record<string, unknown>>;
  };
  return Object.entries(document.paths)
    .flatMap(([path, item]) =>
      Object.keys(item)
        .filter((key) => HTTP_METHODS.has(key))
        .map((method) => `${method.toUpperCase()} ${path}`),
    )
    .sort();
}

describe("docs/openapi.yaml", () => {
  it("describes exactly the routes of the server", async () => {
    const routes = serverRoutes();

    // Guards against a change in the router internals that hides all routes.
    expect(routes.length).toBeGreaterThan(0);
    expect(await describedRoutes()).toEqual(routes);
  });
});
