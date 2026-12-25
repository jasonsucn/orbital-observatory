// ORBITAL · 星穹观测台 — single-file builder
// Inlines the four OFL Latin fonts (base64 woff2), CSS and JS into one offline HTML.
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");

const fonts = [
  ["Bodoni Moda", "normal", "400 900", "assets/fonts/bodoni.woff2"],
  ["Bodoni Moda", "italic", "400 900", "assets/fonts/bodoni-italic.woff2"],
  ["Instrument Sans", "normal", "100 900", "assets/fonts/instrument-sans.woff2"],
  ["IBM Plex Mono", "normal", "400", "assets/fonts/plex-mono.woff2"],
];

let fontsCss = "/* Embedded OFL fonts: Bodoni Moda / Instrument Sans / IBM Plex Mono */\n";
for (const [family, style, weight, rel] of fonts) {
  const abs = join(root, rel);
  if (!existsSync(abs)) throw new Error("missing font: " + rel);
  const b64 = readFileSync(abs).toString("base64");
  fontsCss += `@font-face{font-family:"${family}";font-style:${style};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b64}) format("woff2");}\n`;
}

let template = read("src/template.html");
const style = read("src/style.css");
let script = read("src/app.js");
script = script.replace(/<\/script/gi, "<\\/script");
new vm.Script(script, { filename: "app.js" });

template = template.replace("/*__FONTS__*/", () => fontsCss);
template = template.replace("/*__STYLE__*/", () => style);
template = template.replace("/*__SCRIPT__*/", () => script);
if (/__FONTS__|__STYLE__|__SCRIPT__/.test(template)) throw new Error("unreplaced placeholder");

const out = join(root, "index.html");
writeFileSync(out, template, "utf8");
writeFileSync(join(root, "ORBITAL.html"), template, "utf8");
const kb = (statSync(out).size / 1024).toFixed(1);
console.log(`[orbital] built index.html + ORBITAL.html (${kb} KB)`);
console.log(`[orbital] inline JS syntax OK · fonts: ${fonts.length} · css: ${style.length} chars · js: ${script.length} chars`);
