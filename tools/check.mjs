// Checks the built site: every link and file it names is there, every picture has words, and nothing private is in it.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const DIST = join(ROOT, "dist");
const HOSTS = new Set(["github.com", "ydulaj.com", "bdx.ydulaj.com"]);  // where the pages may lead
const LIMIT_MB = 60;  // all of it, films included
const PRIVATE = [
  ["an email address", /\b[\w.+-]+@(?!example\.)[\w-]+\.(?:com|net|org|io|dev|lk)\b/i],
  ["a path with an account's name", /[A-Z]:\\{1,2}Users\\{1,2}(?!runner|name|you|<)\w+/i],
  ["a key", /\b(?:gh[pousr]_\w{20,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16})/],
];
const wrong = [];

function files(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(folder, e.name)) : [join(folder, e.name)]));
}

function there(path) {
  try {
    return statSync(path).isDirectory() ? there(join(path, "index.html")) : path;
  } catch {
    return "";
  }
}

const all = files(DIST);
const pages = all.filter((f) => extname(f) === ".html");
const ids = new Map(pages.map((p) => [p, new Set([...readFileSync(p, "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const made = readFileSync(join(ROOT, "src/docs/anchors.json"), "utf8");  // the parts of the documentation its script makes
JSON.parse(made).forEach((id) => ids.get(join(DIST, "documentation", "index.html"))?.add(id));

for (const page of pages) {
  const html = readFileSync(page, "utf8");
  const name = relative(DIST, page);
  for (const [, link] of html.matchAll(/(?:href|src|poster)="([^"]+)"/g)) {
    if (/^(?:data|mailto|tel):/.test(link)) continue;
    if (/^https?:/.test(link)) {
      if (!HOSTS.has(new URL(link).hostname)) wrong.push(`${name}: leads to ${link}`);
      continue;
    }
    const [path, hash] = link.split("#");
    const target = path ? there(resolve(dirname(page), path.split("?")[0])) : page;
    if (!target) wrong.push(`${name}: ${link} is not there`);
    else if (hash && extname(target) === ".html" && !ids.get(target).has(hash)) wrong.push(`${name}: ${link} names a part that is not there`);
  }
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(tag)) wrong.push(`${name}: a picture without words: ${tag.slice(0, 80)}`);
  if (!/<html[^>]*\slang="/.test(html)) wrong.push(`${name}: no language`);
  if (!/<meta name="description" content="[^"]{50,}/.test(html)) wrong.push(`${name}: no description`);
}
for (const file of all.filter((f) => /\.(?:html|js|css|json|txt|svg)$/.test(f))) {
  const text = readFileSync(file, "utf8");
  for (const [what, pattern] of PRIVATE) if (pattern.test(text)) wrong.push(`${relative(DIST, file)}: holds ${what}: ${pattern.exec(text)[0].slice(0, 60)}`);
}
const size = all.reduce((sum, f) => sum + statSync(f).size, 0) / 1e6;
if (size > LIMIT_MB) wrong.push(`the site is ${size.toFixed(1)} MB, more than ${LIMIT_MB}`);

console.log(wrong.length ? wrong.join("\n") : `Everything is as it should be: ${pages.length} pages, ${all.length} files, ${size.toFixed(1)} MB.`);
process.exit(wrong.length ? 1 : 0);
