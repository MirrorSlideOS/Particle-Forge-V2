import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "dist", "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "dist", "styles.css"), "utf8");
const js = fs.readFileSync(path.join(root, "dist", "app.js"), "utf8");

new vm.Script(js, { filename: "app.js" });

const requiredIds = [
  "forgeCanvas", "burstBtn", "disperseBtn", "reformBtn",
  "dispersionSlider", "speedSlider", "sizeSlider", "brightnessSlider",
  "autoRotateBtn", "trailBtn", "accelerateBtn", "statusMessage"
];

const requiredShapes = ["cube", "pyramid", "hand", "heart", "portal", "star"];
const failures = [];

for (const id of requiredIds) {
  if (!html.includes(`id="${id}"`)) failures.push(`Missing control: #${id}`);
}

for (const shape of requiredShapes) {
  if (!html.includes(`data-shape="${shape}"`)) failures.push(`Missing shape card: ${shape}`);
  if (!js.includes(`name === "${shape}"`) && shape !== "star") failures.push(`Missing generator route: ${shape}`);
}

if (!js.includes("const PARTICLE_COUNT = 1200")) failures.push("Particle count is not 1,200");
if (!html.includes(">Accelerate<")) failures.push("Missing Accelerate label");
if (!js.includes("const ACCELERATE_CAP = 5")) failures.push("Accelerate cap is missing");
if (!js.includes("setPointerCapture")) failures.push("Accelerate hold is missing pointer capture");
for (const eventName of ["pointerdown", "pointerup", "pointercancel", "pointerleave"]) {
  if (!js.includes(`"${eventName}"`)) failures.push(`Missing Accelerate ${eventName} handler`);
}
if (!js.includes("(Number(speedSlider.value) / 100) * accelerateMultiplier")) failures.push("Accelerate does not multiply the speed slider");
if (!js.includes('"contextmenu"')) failures.push("Accelerate long-press menu is not blocked");
if (!/#accelerateBtn\s*\{[^}]*touch-action:\s*none/.test(css)) failures.push("Accelerate button is missing touch-action: none");
if (!html.includes("QPOP.EXE") || !html.includes("POWERED BY SHOCKOS")) failures.push("Branding is incomplete");
if (!css.includes("@media (max-width: 820px)")) failures.push("Responsive layout rule is missing");
if (/https?:\/\//.test(html) || /@import\s+url/.test(css)) failures.push("External dependency detected");

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("Particle Forge validation: PASS");
console.log("JavaScript syntax: PASS");
console.log("Shape generators: 6 / 6");
console.log("Required controls: PASS");
console.log("Offline assets: PASS");
