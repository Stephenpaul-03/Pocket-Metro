const test = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../scripts/test-support/load-ts.cjs');
test('native tablet classification survives rotation, keyboard changes, and narrow split windows', () => {
  let window = { width: 720, height: 1152 };
  const useTablet = loader({ 'react-native': { Platform: { OS: 'android' }, Dimensions: { get: () => ({ width: 720, height: 1152 }) }, useWindowDimensions: () => window } })('hooks/use-tablet-layout.ts').useTabletLayout;
  assert.equal(useTablet(), true);
  window = { width: 1152, height: 720 }; assert.equal(useTablet(), true);
  window = { width: 400, height: 320 }; assert.equal(useTablet(), true);
});
test('a native phone stays compact when its window metrics change', () => {
  const useTablet = loader({ 'react-native': { Platform: { OS: 'android' }, Dimensions: { get: () => ({ width: 390, height: 844 }) }, useWindowDimensions: () => ({ width: 844, height: 390 }) } })('hooks/use-tablet-layout.ts').useTabletLayout;
  assert.equal(useTablet(), false);
});
