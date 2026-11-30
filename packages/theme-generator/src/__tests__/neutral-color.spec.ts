import { expect, it, vi } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { nextTick } from 'vue';

import ColorPanel from '../color-panel/index.vue';
import { CUSTOM_OPTIONS_ID, getOptionFromLocal, themeStore } from '../common/themes';

const { getColorGradations } = vi.hoisted(() => ({
  getColorGradations: vi.fn(({ colors: [hex], step }: { colors: string[]; step: number }) => {
    if (!hex) throw new Error('unexpected hex');
    return [{ colors: Array(step).fill(hex), primary: 6 }];
  }),
}));

vi.mock('tvision-color', () => ({
  Color: {
    colorTransform: () => [0, 0, 0],
    getColorGradations,
  },
}));

vi.mock('../common/utils/animation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../common/utils/animation')>()),
  colorAnimation: () => () => {},
}));

it.each([
  { scenario: 'initializes gray from theme CSS before the first brand color change', savedGray: '', expected: '#ddd' },
  { scenario: 'restores a saved gray HEX without a hash prefix', savedGray: 'aabbcc', expected: '#aabbcc' },
])('$scenario', async ({ savedGray, expected }) => {
  getColorGradations.mockClear();
  if (savedGray) localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ gray: savedGray }));

  const panel = shallowMount(ColorPanel);
  const { setupState: state } = panel.vm.$ as unknown as {
    setupState: {
      grayMainColor: string;
      changeBrandColor: (hex: string) => void;
    };
  };

  expect(state.grayMainColor).toBe(savedGray);
  themeStore.updateDevice('web');
  document.documentElement.style.setProperty('--td-gray-color-4', '#ddd');

  await nextTick();
  expect(state.grayMainColor).toBe(expected);
  getColorGradations.mockClear();

  expect(() => state.changeBrandColor('#f3b814')).not.toThrow();
  expect(getColorGradations).toHaveBeenCalledWith({ colors: [expected], step: 14 });
  await nextTick();
  expect(state.grayMainColor).toBe(expected);
  expect(getOptionFromLocal('gray')).toBe(savedGray || undefined);
  panel.unmount();
});

it('skips neutral color generation for an invalid saved HEX', async () => {
  localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ gray: '#zzzzzz' }));
  getColorGradations.mockClear();
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const panel = shallowMount(ColorPanel);
  themeStore.updateDevice('web');
  document.documentElement.style.setProperty('--td-gray-color-4', '#ddd');

  try {
    await nextTick();
    expect(getColorGradations.mock.calls.map(([options]) => options.step)).not.toContain(14);
    expect(warning).toHaveBeenCalledWith(
      'TDesign ThemeGenerator Warn: Cannot generate neutral colors: expected a valid HEX color.',
    );
    expect(getOptionFromLocal('gray')).toBe('#zzzzzz');
  } finally {
    panel.unmount();
    warning.mockRestore();
  }
});
