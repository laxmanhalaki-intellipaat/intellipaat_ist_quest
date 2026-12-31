import { fitInside, stepZoom, zoomOffset } from '../zoom';

describe('zoom rules', () => {
  it('steps from any zoom, including one left by a pinch', () => {
    expect(stepZoom(1, 1)).toBe(1.5);
    expect(stepZoom(2.3, 1)).toBe(3);
    expect(stepZoom(2.3, -1)).toBe(2);
    expect(stepZoom(1.501, 1)).toBe(2);
    expect(stepZoom(5, 1)).toBe(5);
    expect(stepZoom(1, -1)).toBe(1);
  });

  it('fits wide and tall images whole', () => {
    const box = { width: 400, height: 800 };
    expect(fitInside(4, box)).toEqual({ width: 400, height: 100 });
    expect(fitInside(0.25, box)).toEqual({ width: 200, height: 800 });
  });

  const base = { from: 1, offset: 0, content: 400, box: 400 };

  it('keeps the point under the fingers in place', () => {
    // 50 right of the centre: at 2x it would sit at 100, so move 50 left
    expect(zoomOffset({ ...base, to: 2, startFocal: 50, focal: 50 })).toBe(-50);
  });

  it('never leaves a gap at the edges', () => {
    expect(zoomOffset({ ...base, to: 2, startFocal: 0, focal: 900 })).toBe(200);
    // smaller than the box on this axis: stays centred
    expect(
      zoomOffset({ ...base, content: 100, to: 2, startFocal: 40, focal: 40 }),
    ).toBeCloseTo(0);
  });
});
