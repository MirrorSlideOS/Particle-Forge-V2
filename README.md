# QPOP.EXE — Particle Forge V2

**Chromatic Matter Engine · Powered by ShockOS**

A complete offline browser experience built with HTML, CSS and JavaScript. No installation, account, external library or internet connection is required.

## Start on Windows

Double-click `Launch_Particle_Forge.bat`.

You may also open `dist/index.html` directly in Chrome, Edge or Firefox.

## Formations

- Cube
- Pyramid
- OK Hand
- Heart
- Portal Ring
- Star

## Controls

- Click a formation card or press `1`–`6` to change shapes.
- Drag over the main forge to rotate the formation in 3D.
- Use the mouse wheel to zoom.
- Press `Space` or select **Burst + Reform** for the full transformation sequence.
- Use **Disperse** and **Reform** for manual control.
- Press `A` to toggle automatic rotation.
- Select **Accelerate** or press `E` to run at 3.5× the animation speed slider. Select again to return to normal.
- Adjust dispersion, animation speed and particle size with the sliders.
- Toggle Light Trails for an extended glowing particle path.

## Particle balance

- 1,200 particles total
- 120 purple particles (10%)
- 1,080 rainbow particles (90%)

## Files

- `dist/index.html` — interface structure
- `dist/styles.css` — QPOP.EXE / ShockOS visual system
- `dist/app.js` — particle engine, shape generators and controls
- `Launch_Particle_Forge.bat` — Windows launcher

## Test

If Node.js is installed, run:

```bat
node tests\validate.mjs
```

The validator checks the JavaScript syntax, required controls, all six shape generators, offline asset paths, particle count and the QPOP.EXE / ShockOS branding.
