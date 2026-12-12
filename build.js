/* =========================================================
   ALPHA SHOP 266DEV build
   index.html + style.css + js/app.js  ->  docs/
   HTML/CSS минифицируются, JS обфусцируется.
   docs/ — готовая сборка для GitHub Pages.
   ========================================================= */

const path = require("path");
const fs = require("fs-extra");
const { minify } = require("html-minifier-terser");
const CleanCSS = require("clean-css");
const JavaScriptObfuscator = require("javascript-obfuscator");

const root = __dirname;
const outDir = path.join(root, "docs");

const OBFUSCATOR_OPTIONS = {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.5,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.15,
  debugProtection: false,
  disableConsoleOutput: true,
  identifierNamesGenerator: "hexadecimal",
  numbersToExpressions: true,
  renameGlobals: true,
  selfDefending: true,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 6,
  stringArray: true,
  stringArrayCallsTransform: true,
  stringArrayCallsTransformThreshold: 0.75,
  stringArrayEncoding: ["base64"],
  stringArrayIndexShift: true,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayWrappersCount: 2,
  stringArrayWrappersType: "variable",
  stringArrayThreshold: 1,
  transformObjectKeys: true,
  unicodeEscapeSequence: false,
};

async function build() {
  await fs.remove(outDir);
  await fs.ensureDir(outDir);

  const version = Date.now().toString(36);

  const html = (await fs.readFile(path.join(root, "index.html"), "utf8"))
    .replace('href="style.css"', `href="style.css?v=${version}"`)
    .replace('src="js/app.js"', `src="js/app.js?v=${version}"`);

  const htmlOut = await minify(html, {
    collapseWhitespace: true,
    conservativeCollapse: false,
    removeComments: true,
    useShortDoctype: true,
    removeRedundantAttributes: true,
    collapseBooleanAttributes: true,
    keepClosingSlash: true,
    minifyCSS: false,
    minifyJS: false,
  });

  await fs.writeFile(path.join(outDir, "index.html"), htmlOut);

  const css = await fs.readFile(path.join(root, "style.css"), "utf8");
  const cssResult = new CleanCSS({ level: 2 }).minify(css);
  if (cssResult.errors.length) {
    throw new Error(`CSS minify failed: ${cssResult.errors.join("; ")}`);
  }
  await fs.writeFile(path.join(outDir, "style.css"), cssResult.styles);

  const js = await fs.readFile(path.join(root, "js", "app.js"), "utf8");
  const jsOut = JavaScriptObfuscator.obfuscate(js, OBFUSCATOR_OPTIONS).getObfuscatedCode();
  await fs.ensureDir(path.join(outDir, "js"));
  await fs.writeFile(path.join(outDir, "js", "app.js"), jsOut);

  await fs.copy(path.join(root, "assets"), path.join(outDir, "assets"));

  const cname = path.join(root, "CNAME");
  if (await fs.pathExists(cname)) {
    await fs.copy(cname, path.join(outDir, "CNAME"));
  }

  const size = (p) => `${(fs.statSync(p).size / 1024).toFixed(1)} KB`;
  console.log("build complete");
  console.log(`  docs/index.html  ${size(path.join(outDir, "index.html"))}`);
  console.log(`  docs/style.css   ${size(path.join(outDir, "style.css"))}`);
  console.log(`  docs/js/app.js   ${size(path.join(outDir, "js", "app.js"))}`);
}

build().catch((error) => {
  console.error(error);
  process.exit(1);
});
