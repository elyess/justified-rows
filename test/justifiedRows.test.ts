import { test } from 'node:test';
import assert from 'node:assert/strict';
// @ts-ignore TS5097: node runs this file directly and needs the .ts extension.
import { justifiedRows, type JustifiedBox } from '../src/index.ts';

const W = 400;
const GAP = 2;
const base = { containerWidth: W, spacing: GAP, targetRowHeight: 200 };
const rowWidth = (row: JustifiedBox[]) => row.reduce((sum, box) => sum + box.width, 0) + (row.length - 1) * GAP;
const indexes = (rows: JustifiedBox[][]) => rows.flat().map((box) => box.index);
const items = (...ratios: number[]) => ratios.map((aspectRatio) => ({ aspectRatio }));

test('empty input and bad sizes give no rows', () => {
    assert.deepEqual(justifiedRows([], base), []);
    assert.deepEqual(justifiedRows(items(1), { ...base, containerWidth: 0 }), []);
    assert.deepEqual(justifiedRows(items(1), { ...base, targetRowHeight: 0 }), []);
});

test('every item appears once, in order', () => {
    const rows = justifiedRows(items(0.75, 1.33, 1, 1.78, 0.56, 3.75, 1.33, 0.75), base);
    assert.deepEqual(indexes(rows), [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('full rows fill the width exactly; all boxes in a row share one height', () => {
    const rows = justifiedRows(items(0.75, 1.33, 1, 1.78, 0.56, 1.33, 0.75, 1.5, 1, 0.8), { ...base, keepLastRowHeight: false });
    for (const row of rows) {
        assert.equal(rowWidth(row), W);
        assert.equal(new Set(row.map((box) => box.height)).size, 1);
        for (const box of row) assert.ok(Number.isInteger(box.width) && Number.isInteger(box.height));
    }
});

test('the shape of each item is kept within one pixel of rounding', () => {
    const ratios = [0.75, 1.33, 1, 1.78];
    const rows = justifiedRows(items(...ratios), { ...base, keepLastRowHeight: false });
    for (const box of rows.flat()) {
        assert.ok(Math.abs(box.width - ratios[box.index] * box.height) <= 1.5, `item ${box.index}`);
    }
});

test('landscape items share rows, portrait items too; rows stay near the target height', () => {
    for (const ratio of [1.33, 0.75]) {
        const rows = justifiedRows(items(...Array(12).fill(ratio)), { ...base, keepLastRowHeight: false });
        for (const row of rows) assert.ok(row[0].height > 120 && row[0].height < 300, `ratio ${ratio}: ${row[0].height}`);
    }
});

test('a panorama is clamped to maxAspect and cannot make a thin strip', () => {
    const rows = justifiedRows(items(10), { ...base, keepLastRowHeight: false });
    assert.equal(rows.length, 1);
    assert.equal(rows[0][0].width, W);
    assert.equal(rows[0][0].height, Math.round(W / 2.5));
});

test('unknown or invalid ratios count as squares', () => {
    const rows = justifiedRows(items(Number.NaN, 0, -2, Infinity), { ...base, keepLastRowHeight: false });
    for (const box of rows.flat()) assert.ok(Math.abs(box.width - box.height) <= 1);
});

test('maxPerRow is respected', () => {
    const rows = justifiedRows(items(...Array(20).fill(0.5)), { ...base, maxPerRow: 3 });
    for (const row of rows) assert.ok(row.length <= 3);
});

test('a short last row keeps the target height and does not fill the width', () => {
    // 5 portraits: a full row of 3, then 2 that stay at the target height (not stretched to 199 x 265).
    const rows = justifiedRows(items(0.75, 0.75, 0.75, 0.75, 0.75), base);
    assert.equal(rows.length, 2);
    assert.equal(rowWidth(rows[0]), W);
    assert.deepEqual(rows[1], [{ index: 3, width: 150, height: 200 }, { index: 4, width: 150, height: 200 }]);
    // a single portrait item alone: 150 x 200, not stretched to 400 wide
    assert.deepEqual(justifiedRows(items(0.75), base), [[{ index: 0, width: 150, height: 200 }]]);
});

test('on a fractional width, full rows fill the whole points and never run past the edge', () => {
    const width = 388.73; // a 392.73 dp Android screen minus the grid padding
    const rows = justifiedRows(items(1.33, 0.75, 1, 1.78, 0.56, 1.5), { containerWidth: width, spacing: GAP, targetRowHeight: 194, keepLastRowHeight: false });
    assert.ok(rows.length > 1);
    for (const row of rows) assert.equal(rowWidth(row), Math.floor(width));
});

test('the same input gives the same output', () => {
    const input = items(0.75, 1.33, 1, 1.78, 0.56, 2.5, 1.33, 0.75);
    assert.deepEqual(justifiedRows(input, base), justifiedRows(input, base));
});

test('a thousand items lay out quickly', () => {
    const input = Array.from({ length: 1000 }, (_, i) => ({ aspectRatio: [0.75, 1.33, 1, 1.78, 0.56][i % 5] }));
    const start = performance.now();
    const rows = justifiedRows(input, base);
    assert.equal(rows.flat().length, 1000);
    assert.ok(performance.now() - start < 50, `${performance.now() - start} ms`);
});
