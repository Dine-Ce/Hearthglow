import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const dir = resolve("dist");
let html = await readFile(resolve(dir, "index.html"), "utf8");
for (const [tag, path] of [
  ...html.matchAll(
    /(<script\b[^>]*src="([^"]+)"[^>]*><\/script>|<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>)/g,
  ),
].map((m) => [m[0], m[2] || m[3]])) {
  const src = await readFile(resolve(dir, path), "utf8");
  html = html.replace(tag, () =>
    path.endsWith(".js")
      ? `<script type="module">${src.replace(/<\/script/gi, "<\\/script")}</script>`
      : `<style>${src}</style>`,
  );
}
await writeFile(resolve(dir, "Hearthglow.html"), html);
