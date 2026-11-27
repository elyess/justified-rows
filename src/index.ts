/**
 * justified-rows: rows of items that keep their own shape and fill the width, like Google Photos.
 *
 * Row breaking is a port of the "rows" layout of react-photo-album (MIT, Igor Danchenko): a dynamic program picks the
 * breaks over the whole list so that row heights stay close to the target height. The limits on items per row and the
 * handling of the last row follow flickr/justified-layout (ISC). See NOTICE.
 *
 * Pure TypeScript, no dependencies: it only computes sizes, so any renderer (FlashList, a web grid) can draw them.
 */

export type JustifiedInput = {
    /** width / height of the item as displayed. Not finite or not positive: treated as 1 (a square). */
    aspectRatio: number;
};

export type JustifiedOptions = {
    /** The width the rows must fill, in points or pixels. */
    containerWidth: number;
    /** The gap between two items of one row. */
    spacing: number;
    /** The height the rows aim for. */
    targetRowHeight: number;
    /** At most this many items in one row. Default: 4. */
    maxPerRow?: number;
    /** Aspect ratios are clamped into [minAspect, maxAspect], so a panorama or a very tall image cannot make a strip. Defaults: 0.5 and 2.5. */
    minAspect?: number;
    maxAspect?: number;
    /** The last row keeps the target height and does not fill the width, unless it would be taller than the target. Default: true. */
    keepLastRowHeight?: boolean;
};

export type JustifiedBox = {
    /** The index of the item in the input. */
    index: number;
    /** Whole numbers. In a full row, the widths plus the spacing add up to containerWidth, rounded down to a whole number. */
    width: number;
    height: number;
};

/** Tiny tolerance so equal-cost solutions keep the first (fewer, earlier breaks) and the result does not flip. */
const TIEBREAKER = 1.005;

const clampRatio = (ratio: number, min: number, max: number): number =>
    Number.isFinite(ratio) && ratio > 0 ? Math.min(Math.max(ratio, min), max) : 1;

/**
 * Splits `widths` (fractional) into whole numbers that add up to `total`, giving the remainder to the items with the
 * largest fractional part, so no row shows a 1-pixel seam and no item jumps by more than 1.
 */
const roundToTotal = (widths: number[], total: number): number[] => {
    const floors = widths.map(Math.floor);
    let rest = total - floors.reduce((a, b) => a + b, 0);
    const order = widths.map((w, i) => ({ i, frac: w - Math.floor(w) })).sort((a, b) => b.frac - a.frac || a.i - b.i);
    for (let k = 0; rest > 0 && k < order.length; k += 1, rest -= 1) floors[order[k].i] += 1;
    return floors;
};

/** Lays out `items` in rows. Returns the rows, each a list of boxes in input order. */
export function justifiedRows(items: JustifiedInput[], options: JustifiedOptions): JustifiedBox[][] {
    const {
        containerWidth,
        spacing,
        targetRowHeight,
        maxPerRow = 4,
        minAspect = 0.5,
        maxAspect = 2.5,
        keepLastRowHeight = true,
    } = options;
    const n = items.length;
    if (n === 0 || containerWidth <= 0 || targetRowHeight <= 0) return [];

    const ratios = items.map((item) => clampRatio(item.aspectRatio, minAspect, maxAspect));
    const sums = new Array<number>(n + 1);
    sums[0] = 0;
    for (let i = 0; i < n; i += 1) sums[i + 1] = sums[i] + ratios[i];

    // The height a row of items i..j-1 gets when it fills the width.
    const fillHeight = (i: number, j: number) => (containerWidth - (j - i - 1) * spacing) / (sums[j] - sums[i]);
    const limit = Math.max(1, Math.floor(maxPerRow));

    const best = new Array<number>(n + 1).fill(Infinity);
    const prev = new Array<number>(n + 1).fill(-1);
    best[0] = 0;
    for (let j = 1; j <= n; j += 1) {
        for (let i = j - 1; i >= Math.max(0, j - limit); i -= 1) {
            if (best[i] === Infinity) continue;
            const height = fillHeight(i, j);
            if (height <= 0) break; // more items only make it narrower: the spacing alone overflows
            // The last row may stay at the target height instead of filling the width, so a short last row costs nothing.
            const lastRowRelaxed = keepLastRowHeight && j === n && height > targetRowHeight;
            const cost = lastRowRelaxed ? 0 : (height - targetRowHeight) ** 2 * (j - i);
            const total = best[i] + cost;
            if (best[j] === Infinity || (best[j] > total && best[j] / Math.max(total, Number.EPSILON) > TIEBREAKER)) {
                best[j] = total;
                prev[j] = i;
            }
        }
    }

    const breaks: number[] = [];
    for (let node = n; node > 0; node = prev[node]) breaks.push(node);
    breaks.push(0);
    breaks.reverse();

    const rows: JustifiedBox[][] = [];
    for (let r = 1; r < breaks.length; r += 1) {
        const i = breaks[r - 1];
        const j = breaks[r];
        const fill = fillHeight(i, j);
        const isLast = j === n;
        const keep = keepLastRowHeight && isLast && fill > targetRowHeight;
        const height = keep ? targetRowHeight : fill;
        const exact = ratios.slice(i, j).map((ratio) => ratio * height);
        const widths = keep
            ? exact.map(Math.round)
            // Floor: on a fractional width (many Android screens) the row must not run past its edge.
            : roundToTotal(exact, Math.floor(containerWidth - (j - i - 1) * spacing));
        const rowHeight = Math.round(height);
        rows.push(widths.map((width, k) => ({ index: i + k, width, height: rowHeight })));
    }
    return rows;
}
