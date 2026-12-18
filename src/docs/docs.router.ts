import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { Router } from "express";

const require = createRequire(import.meta.url);

const openApiPath = fileURLToPath(
  new URL("../../docs/openapi.yaml", import.meta.url),
);
const swaggerUiCssPath = require.resolve("swagger-ui-dist/swagger-ui.css");
const swaggerUiBundlePath =
  require.resolve("swagger-ui-dist/swagger-ui-bundle.js");

// Absolute paths: the page is served at both /docs and /docs/.
const page = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mediateka API</title>
    <link rel="stylesheet" href="/docs/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: "/docs/openapi.yaml",
        dom_id: "#swagger-ui",
      });
    </script>
  </body>
</html>
`;

// `send` rejects a path with any folder that starts with a dot, such as
// `.claude/worktrees` or `node_modules/.pnpm`. The paths here are fixed in
// code, not taken from the request, so allowing dotfiles is safe.
export const sendFileOptions = { dotfiles: "allow" } as const;

// Serves only the page, the description and the files the page loads.
// Any other path under /docs falls through to the 404 handler.
export const docsRouter = Router();

docsRouter.get("/", (_req, res) => {
  res.type("html").send(page);
});

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.type("application/yaml").sendFile(openApiPath, sendFileOptions);
});

docsRouter.get("/swagger-ui.css", (_req, res) => {
  res.sendFile(swaggerUiCssPath, sendFileOptions);
});

docsRouter.get("/swagger-ui-bundle.js", (_req, res) => {
  res.sendFile(swaggerUiBundlePath, sendFileOptions);
});
