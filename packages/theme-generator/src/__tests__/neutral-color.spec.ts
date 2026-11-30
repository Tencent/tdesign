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
  { scenario: 'falls back to the gray CSS token when the initial value is empty', savedGray: '', expected: '#ddd' },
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

  expect(() => state.changeBrandColor('#f3b814')).not.toThrow();
  expect(getColorGradations).toHaveBeenCalledWith({ colors: [expected], step: 14 });
  await nextTick();
  expect(state.grayMainColor).toBe(expected);
  expect(getOptionFromLocal('gray')).toBe(savedGray || undefined);
  panel.unmount();
});
