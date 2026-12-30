// Copia para dist/ somente os arquivos listados em public-files.json.
// O build falha se uma página do sitemap ou um arquivo usado pelo site ficar de fora;
// na Netlify, um build que falha mantém no ar a última versão publicada.
import { cpSync, existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const origin = "https://fiscalcomply.com.br";
const allowlist = JSON.parse(readFileSync(join(root, "scripts/public-files.json"), "utf8"));
const errors = [];

rmSync(dist, { recursive: true, force: true });
for (const item of allowlist) {
  if (existsSync(join(root, item))) cpSync(join(root, item), join(dist, item), { recursive: true });
  else errors.push(`Item da allowlist não existe: ${item}`);
}

// Páginas na raiz do repositório que não foram incluídas na allowlist.
for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (entry.isDirectory() && entry.name !== "dist" && existsSync(join(root, entry.name, "index.html"))
    && !allowlist.includes(entry.name)) errors.push(`Página fora da allowlist: ${entry.name}`);
}

function check(url, base, source) {
  const target = new URL(url.replaceAll("&amp;", "&"), `${origin}/${base}`);
  if (target.origin !== origin) return;
  let path = decodeURIComponent(target.pathname);
  if (path.endsWith("/")) path += "index.html";
  if (!existsSync(join(dist, path))) errors.push(`${source}: arquivo não publicado: ${path}`);
}

const files = existsSync(dist)
  ? readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    .map((f) => relative(dist, join(f.parentPath ?? f.path, f.name)).replaceAll("\\", "/"))
  : [];

for (const file of files) {
  if (file.endsWith(".md")) errors.push(`Documento interno na publicação: ${file}`);
  if (!/\.(html|css|xml|webmanifest)$/.test(file)) continue;
  const text = readFileSync(join(dist, file), "utf8");
  const patterns = file.endsWith(".html") ? [/(?:href|src)=["']([^"'#][^"']*)["']/g, /content="(https:\/\/fiscalcomply\.com\.br\/[^"]*)"/g]
    : file.endsWith(".css") ? [/url\(["']?(?!data:)([^"')]+)["']?\)/g]
    : file.endsWith(".xml") ? [/<loc>([^<]+)<\/loc>/g]
    : [/"src":\s*"([^"]+)"/g];
  for (const pattern of patterns) for (const match of text.matchAll(pattern)) check(match[1], file, file);
}

if (errors.length) {
  console.error([...new Set(errors)].join("\n"));
  process.exit(1);
}
console.log(`Publicação pronta em dist/: ${files.length} arquivos.`);
