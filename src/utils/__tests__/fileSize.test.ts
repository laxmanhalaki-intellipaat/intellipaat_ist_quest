import { formatFileSize } from '../fileSize';

describe('formatFileSize', () => {
  it.each([
    [512, '512 B'],
    [184_320, '180 KB'],
    [90_112, '88 KB'],
    [3_355_443, '3.2 MB'],
    [12 * 1024 * 1024, '12 MB'],
    [2 * 1024 * 1024, '2 MB'],
    [-1, ''],
  ])('%s → %s', (bytes, label) => {
    expect(formatFileSize(bytes)).toBe(label);
  });
});
