# GTA condo rental dashboard

A React site that compares nine GTA condo markets as rental investments: cash flow, cap rate, break-even points, an interactive map and a mortgage rate stress test.

## Run it

On a Mac, double-click `Start Website.command`. On Windows, double-click `Start Website.bat`. The first run downloads the packages it needs. Close the window to stop the site.

It needs [Node.js](https://nodejs.org) (the LTS version). Without it, the site opens from the ready-made copy in `dist` instead.

The map and place search need an internet connection. Street search also needs Node.js, because the search service refuses pages opened straight from a file. Everything else works offline.

The Google 3D view is optional and needs your own Google Maps key, pasted into the site. The key is saved in your browser only. Do not put it in the code.

## Run it from a terminal

```
npm install
npm run dev
```

`npm run build` updates the ready-made copy in `dist`.

## Where things are

- `src/data/areas.js`: prices, rents, fees, tax rates and default settings
- `src/data/buildings.js`: averages and sources for 19 condo buildings
- `src/data/outlines.js`: Toronto neighbourhood outlines for the map
- `src/lib/finance.js`: the mortgage, cap rate and break-even formulas
- `src/lib/listing.js`: reads pasted listing text and saves listings in the browser. `npm test` checks it.
- `src/lib/places.js`: place search, closest priced area and outside links
- `src/components/Lesson.jsx` and `src/lib/condoScene.js`: the 3D lesson, built with Three.js
- `src/lib/motion.js` and `src/components/Motion.jsx`: smooth scrolling and animation, built with GSAP and Lenis. All of it switches off when a device asks for reduced motion.
- `src/components/`: one file for each section of the page
- `src/components/Method.jsx`: the sources and limits. Update it when you change the data.
