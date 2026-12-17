import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import type { VueWrapper } from '@vue/test-utils';
import { nextTick } from 'vue';

vi.mock('tvision-color', () => ({
  Color: {
    colorTransform: () => [0, 0, 0],
    getColorGradations: ({ colors: [hex], step }: { colors: string[]; step: number }) => [
      { colors: Array(step).fill(hex), primary: 6 },
    ],
    getNeutralColor: () => Array(10).fill('#888888'),
  },
}));

vi.mock('../common/utils/animation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../common/utils/animation')>()),
  colorAnimation: () => () => {},
}));

import Generator from '../generator.vue';
import ColorPanel from '../color-panel/index.vue';
import FontSizeAdjust from '../font-panel/components/font-size-adjust.vue';
import LineHeightAdjust from '../font-panel/components/line-height-adjust.vue';
import RadiusPanel from '../radius-panel/index.vue';
import ShadowEditor from '../shadow-panel/components/shadow-editor.vue';
import { SegmentSelection } from '../common/components';
import { CUSTOM_OPTIONS_ID, CUSTOM_TOKEN_ID, getOptionFromLocal, modifyToken } from '../common/themes';
import { FONT_SIZE_STEPS, RADIUS_PRESETS } from '../common/themes/presets';
import { getTokenValue } from '../common/utils';

const mountOptions = { global: { config: { warnHandler: () => {} } } };
const settle = async () => {
  await nextTick();
  await nextTick();
};
function state<T>(wrapper: VueWrapper): T {
  return (wrapper.vm.$ as unknown as { setupState: T }).setupState;
}
function createGenerator(device = 'web') {
  const target = document.createElement('div');
  document.body.appendChild(target);
  return mount(Generator, { ...mountOptions, props: { device }, attachTo: target });
}
function selectPreset(panel: VueWrapper, value: number) {
  panel.findComponent(SegmentSelection).vm.$emit('update:modelValue', value);
}
function expectPreset(panel: VueWrapper, value: number, disabled = false) {
  expect(panel.findComponent(SegmentSelection).props('modelValue')).toBe(value);
  expect(panel.findComponent(SegmentSelection).props('disabled')).toBe(disabled);
}

describe('effective preset display', () => {
  for (const mode of ['light', 'dark']) {
    for (const device of ['web', 'mobile', 'mini-program', 'uni-app']) {
      it(`${device}/${mode}: recognizes manually matched presets without rewriting saved choices`, async () => {
        document.documentElement.setAttribute('theme-mode', mode);
        let generator = createGenerator(device);
        try {
          await settle();
          const font = generator.findComponent(FontSizeAdjust);
          const radius = generator.findComponent(RadiusPanel);
          selectPreset(font, 4);
          selectPreset(radius, 5);
          await settle();
          const savedOptions = localStorage.getItem(CUSTOM_OPTIONS_ID);
          const fontState = state<{
            tokenTypeList: { label: string }[];
            handleChangeFontSize: (value: number, type: string, token: string, index: number) => void;
          }>(font);
          for (const { name, value } of FONT_SIZE_STEPS[3]) {
            if (!getTokenValue(name)) continue;
            const index = fontState.tokenTypeList.findIndex(({ label }) => label === name);
            fontState.handleChangeFontSize(parseFloat(value), 'token', name, index);
          }
          const radiusState = state<{ handleChangeRadius: (value: number, token: string) => void }>(radius);
          for (const [token, value] of Object.entries(RADIUS_PRESETS[2])) {
            if (typeof value === 'number' && getTokenValue(token)) radiusState.handleChangeRadius(value, token);
          }
          await settle();
          expectPreset(font, 3);
          expectPreset(radius, 3);
          const savedTokens = localStorage.getItem(CUSTOM_TOKEN_ID);
          for (let reload = 0; reload < 2; reload++) {
            generator.unmount();
            document.querySelectorAll('style').forEach((style) => style.remove());
            generator = createGenerator(device);
            await settle();
            expectPreset(generator.findComponent(FontSizeAdjust), 3);
            expectPreset(generator.findComponent(RadiusPanel), 3);
            expect(getTokenValue('--td-font-size-body-large')).toBe('16px');
            expect(getTokenValue('--td-radius-default')).toBe('3px');
            expect(localStorage.getItem(CUSTOM_OPTIONS_ID)).toBe(savedOptions);
            expect(localStorage.getItem(CUSTOM_TOKEN_ID)).toBe(savedTokens);
          }
        } finally {
          generator.unmount();
        }
      });
    }
    it(`${mode}: keeps unmatched overrides custom before and after reload`, async () => {
      document.documentElement.setAttribute('theme-mode', mode);
      localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ font: 4, radius: 5 }));
      localStorage.setItem(
        CUSTOM_TOKEN_ID,
        JSON.stringify({ '--td-font-size-body-large': '19px', '--td-radius-default': '9px' }),
      );
      for (let reload = 0; reload < 2; reload++) {
        const generator = createGenerator();
        try {
          await settle();
          expectPreset(generator.findComponent(FontSizeAdjust), 6, true);
          expectPreset(generator.findComponent(RadiusPanel), 6, true);
          expect(getOptionFromLocal('font')).toBe(4);
          expect(getOptionFromLocal('radius')).toBe(5);
        } finally {
          generator.unmount();
        }
      }
    });
    it(`${mode}: reselecting the current default line height refreshes the actual preview`, async () => {
      document.documentElement.setAttribute('theme-mode', mode);
      const generator = createGenerator();
      try {
        await settle();
        selectPreset(generator.findComponent(FontSizeAdjust), 4);
        await settle();
        const line = generator.findComponent(LineHeightAdjust);
        selectPreset(line, 3);
        await settle();
        const preview = line.get('.code').element.nextElementSibling as HTMLElement;
        expect(getTokenValue('--td-line-height-body-small')).toBe('21px');
        expect(preview.style.lineHeight).toBe('21px');
      } finally {
        generator.unmount();
      }
    });
  }
});

describe('gray override recovery', () => {
  const grayTokens = Array.from({ length: 14 }, (_, index) => `--td-gray-color-${index + 1}`);
  for (const mode of ['light', 'dark']) {
    for (const palette of ['built-in', 'custom', 'linked']) {
      it(`${mode}/${palette}: undo preserves the original palette and other overrides through reload`, async () => {
        document.documentElement.setAttribute('theme-mode', mode);
        if (palette === 'custom') localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ gray: '#aabbcc' }));
        if (palette === 'linked') localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ neutral: 'true' }));
        let generator = createGenerator();
        try {
          await settle();
          const color = state<{
            changeBrandColor: (hex: string) => void;
            changeGradation: (hex: string, index: number, type: string) => void;
            recoverGradation: (type: string) => void;
          }>(generator.findComponent(ColorPanel));
          color.changeBrandColor('#f3b814');
          modifyToken('--td-font-size-body-large', '19px');
          await settle();
          const original = grayTokens.map(getTokenValue);
          const savedOptions = localStorage.getItem(CUSTOM_OPTIONS_ID);
          color.changeGradation('#123456', 4, 'gray');
          await settle();
          color.recoverGradation('gray');
          await settle();
          expect(grayTokens.map(getTokenValue)).toEqual(original);
          expect(localStorage.getItem(CUSTOM_OPTIONS_ID)).toBe(savedOptions);
          expect(JSON.parse(localStorage.getItem(CUSTOM_TOKEN_ID) ?? '{}')).toEqual({
            '--td-font-size-body-large': '19px',
          });
          for (let reload = 0; reload < 2; reload++) {
            generator.unmount();
            document.querySelectorAll('style').forEach((style) => style.remove());
            generator = createGenerator();
            await settle();
            expect(grayTokens.map(getTokenValue)).toEqual(original);
            expect(localStorage.getItem(CUSTOM_OPTIONS_ID)).toBe(savedOptions);
          }
        } finally {
          generator.unmount();
        }
      });
    }
  }
});

describe('shadow editor decimal lengths', () => {
  it.each([
    { value: '0.5px 6px 30px 5px rgba(0, 0, 0, 0.05)', lengths: [0.5, 6, 30, 5] },
    { value: '-.5px +6.25px 30.75px -5.125px rgba(0, 0, 0, .5)', lengths: [-0.5, 6.25, 30.75, -5.125] },
    { value: '0 6px rgba(1, 2, 3, .5)', lengths: [0, 6, 0, 0] },
    { value: '1.5px -2.25px 3px rgba(0, 0, 0, .5)', lengths: [1.5, -2.25, 3, 0] },
  ])('$value: preserves coordinates when editing and reopening', async ({ value, lengths }) => {
    let editor = mount(ShadowEditor, { ...mountOptions, props: { value } });
    try {
      await settle();
      const displayedLengths = () =>
        editor
          .findAll('input')
          .slice(0, 4)
          .map((input) => Number(input.element.value));
      expect(displayedLengths()).toEqual(lengths);
      state<{ shadow: number[] }>(editor).shadow[2] = 31.5;
      await settle();
      const updated = [...lengths];
      updated[2] = 31.5;
      const emitted = editor.emitted('change')?.at(-1)?.[0] as string;
      expect(emitted).toBe(`${updated.map((length) => `${length}px`).join(' ')} ${value.match(/rgba.*$/)?.[0]}`);
      editor.unmount();
      editor = mount(ShadowEditor, { ...mountOptions, props: { value: emitted } });
      await settle();
      expect(displayedLengths()).toEqual(updated);
    } finally {
      editor.unmount();
    }
  });
});
