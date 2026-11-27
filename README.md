# justified-rows

Rows of items that keep their own shape and fill the width, like Google Photos. Pure TypeScript, no dependencies. It only computes sizes, so any renderer can draw them: FlashList or FlatList in React Native, a CSS grid on the web.

## Install

As a git dependency, pinned to a tag:

```json
"dependencies": {
  "justified-rows": "github:elyess/justified-rows#v0.1.1"
}
```

The compiled JavaScript and the type definitions are in `dist/`, so no build step runs on install.

## Use

```ts
import { justifiedRows } from 'justified-rows';

const rows = justifiedRows(
  photos.map((p) => ({ aspectRatio: p.width / p.height })),
  { containerWidth: 400, spacing: 2, targetRowHeight: 200 },
);
// rows: [[{ index: 0, width: 150, height: 200 }, { index: 1, width: 248, height: 200 }], ...]
```

Each box has the item's `index` in the input, and a whole-number `width` and `height`. In a full row, the widths plus the spacing add up to `containerWidth` (rounded down when it is fractional), so no row shows a seam or runs past the edge.

## Options

| Option | Default | Meaning |
|---|---|---|
| `containerWidth` | required | The width the rows fill. |
| `spacing` | required | The gap between two items of one row. |
| `targetRowHeight` | required | The height rows aim for. |
| `maxPerRow` | 4 | At most this many items in one row. |
| `minAspect`, `maxAspect` | 0.5, 2.5 | Aspect ratios are clamped into this range, so a panorama or a very tall image cannot make a thin strip. |
| `keepLastRowHeight` | true | A short last row keeps the target height and does not stretch to the full width. |

An item with an aspect ratio that is not a positive finite number counts as a square.

## How it works

A dynamic program looks at every possible break and picks the rows whose heights stay closest to the target height over the whole list, not one row at a time. This is the "rows" layout of [react-photo-album](https://github.com/igordanchenko/react-photo-album). The per-row limit and the last-row rule follow [flickr/justified-layout](https://github.com/flickr/justified-layout). See NOTICE for their licenses.

The work grows with the number of items times `maxPerRow`: 1,000 items take about 2 ms on a laptop.

## Develop

```sh
npm install
npm run check   # builds dist/, runs the tests, fails if dist/ is out of date
```
