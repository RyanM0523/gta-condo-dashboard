# GTA condo rental dashboard

A React site that compares nine GTA condo markets as rental investments: cash flow, cap rate, break-even points, an interactive map and a mortgage rate stress test.

## Run it

On a Mac, double-click `Start Website.command`. On Windows, double-click `Start Website.bat`. The first run downloads the packages it needs. Close the window to stop the site.

It needs [Node.js](https://nodejs.org) (the LTS version). Without it, the site opens from the ready-made copy in `dist` instead.

The map needs an internet connection. Everything else works offline.

## Run it from a terminal

```
npm install
npm run dev
```

`npm run build` updates the ready-made copy in `dist`.

## Where things are

- `src/data/areas.js`: prices, rents, fees, tax rates and default settings
- `src/data/outlines.js`: Toronto neighbourhood outlines for the map
- `src/lib/finance.js`: the mortgage, cap rate and break-even formulas
- `src/components/`: one file for each section of the page
- `src/components/Method.jsx`: the sources and limits. Update it when you change the data.
