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
/** Lays out `items` in rows. Returns the rows, each a list of boxes in input order. */
export declare function justifiedRows(items: JustifiedInput[], options: JustifiedOptions): JustifiedBox[][];
