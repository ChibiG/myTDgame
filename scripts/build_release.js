// Packs the whole game into one file that starts with a double-click: dist/Deadhold.html
// Usage: node scripts/build_release.js [version]
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const version = process.argv[2] || "Testversion";
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

/** Replaces every quoted image path by the image itself. A missing image stops the build. */
function inlineImages(text) {
  return text.replace(/(["'])(assets\/[^"']+\.webp)\1/g, (all, quote, rel) =>
    quote + "data:image/webp;base64," + fs.readFileSync(path.join(root, rel)).toString("base64") + quote);
}

const scripts = [];
let html = read("index.html")
  .replace(/[ \t]*<script defer src="([^"]+)"><\/script>\r?\n/g, (all, rel) => {
    scripts.push(inlineImages(read(rel)));
    return "";
  })
  .replace('<link rel="stylesheet" href="styles.css" />', () => "<style>\n" + inlineImages(read("styles.css")) + "</style>")
  .replace(/<title>[^<]*/, (title) => title + " (" + version + ")");

if (scripts.some((code) => /<\/script/i.test(code))) throw new Error("Ein Skript enthält </script und lässt sich nicht einbetten.");

// Inline scripts ignore "defer", so they go to the end of the page
const end = html.lastIndexOf("</body>");
const page = inlineImages(html.slice(0, end));
html = page + scripts.map((code) => "<script>\n" + code + "\n</script>\n").join("") + html.slice(end);

// Nothing may point to a file that the player does not have
const leftover = page.match(/\b(?:src|href)="(?!data:|#)[^"]*"/) || html.match(/["'(]assets\/[^"')\s]+/);
if (leftover) throw new Error("Nicht eingebettete Datei: " + leftover[0]);

fs.mkdirSync(path.join(root, "dist"), { recursive: true });
const out = path.join(root, "dist", "Deadhold.html");
fs.writeFileSync(out, html);
console.log(out + " (" + version + ", " + (html.length / 1e6).toFixed(1) + " MB)");
