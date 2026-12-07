import { describe, expect, it, vi } from 'vitest';
import { mount, shallowMount } from '@vue/test-utils';
import type { VueWrapper } from '@vue/test-utils';
import { nextTick } from 'vue';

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
    getNeutralColor: () => Array(10).fill('#888888'),
  },
}));
vi.mock('../common/utils/animation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../common/utils/animation')>()),
  colorAnimation: () => () => {},
}));

import { SegmentSelection } from '../common/components';

import Generator from '../generator.vue';
import ColorPanel from '../color-panel/index.vue';
import FontSizeAdjust from '../font-panel/components/font-size-adjust.vue';
import LineHeightAdjust from '../font-panel/components/line-height-adjust.vue';
import RadiusPanel from '../radius-panel/index.vue';
import ShadowPanel from '../shadow-panel/index.vue';
import { ShadowSelect, ShadowSelectDetail, ShadowSelectType } from '../shadow-panel/built-in/shadow-map';
import {
  applyTokenToStyle,
  CUSTOM_OPTIONS_ID,
  CUSTOM_TOKEN_ID,
  getOptionFromLocal,
  modifyToken,
  restoreThemeOptions,
  themeStore,
  updateLocalOption,
} from '../common/themes';
import { getTokenValue } from '../common/utils';

interface ColorState {
  grayMainColor: string;
  changeBrandColor: (hex: string) => void;
  handleNeutralChange: (value: boolean) => void;
}

interface PresetState {
  step: number;
}
interface LineHeightState {
  tokenType: 'plus' | 'time';
  lineHeightValue: number;
  handleChangeFontSize: (value: string | number) => void;
}
function state<T>(wrapper: VueWrapper): T {
  return (wrapper.vm.$ as unknown as { setupState: T }).setupState;
}
function selectPreset(panel: VueWrapper, value: number): void {
  panel.findComponent(SegmentSelection).vm.$emit('update:modelValue', value);
}
const mountOptions = { global: { config: { warnHandler: () => {} } } };
const settle = async () => {
  await nextTick();
  await nextTick();
};
const snapshot = (names: string[]) => names.map((name) => getTokenValue(name).replace(/\s/g, ''));

function createGenerator(device = 'web') {
  const target = document.createElement('div');
  document.body.appendChild(target);
  return mount(Generator, { ...mountOptions, props: { device }, attachTo: target });
}

describe('theme restoration', () => {
  for (const mode of ['light', 'dark']) {
    for (const device of ['web', 'mobile']) {
      it(`${device}/${mode}: restores presets before panels read CSS`, async () => {
        document.documentElement.setAttribute('theme-mode', mode);
        const first = createGenerator(device);
        await settle();
        selectPreset(first.findComponent(FontSizeAdjust), 4);
        selectPreset(first.findComponent(RadiusPanel), 5);
        selectPreset(first.findComponent(ShadowPanel), 4);
        await settle();
        if (device === 'web') state<LineHeightState>(first.findComponent(LineHeightAdjust)).handleChangeFontSize(14);
        await settle();
        expect(getTokenValue('--td-font-size-body-large')).toBe('17px');
        expect(getTokenValue('--td-radius-default')).toBe('6px');
        if (device === 'web') expect(getTokenValue('--td-line-height-body-large')).toBe('31px');
        expect(
          snapshot([
            '--td-radius-small',
            '--td-radius-medium',
            '--td-radius-large',
            '--td-radius-extraLarge',
            '--td-radius-circle',
          ]),
        ).toEqual(['4px', device === 'web' ? '12px' : '', '18px', '24px', '50%']);
        const names = [
          '--td-font-size-body-large',
          '--td-radius-small',
          '--td-radius-default',
          '--td-radius-medium',
          '--td-radius-large',
          '--td-radius-extraLarge',
          '--td-radius-circle',
          '--td-shadow-1',
          '--td-shadow-2',
          '--td-shadow-3',
          '--td-line-height-body-large',
        ];
        const expected = snapshot(names);
        const saved = localStorage.getItem(CUSTOM_OPTIONS_ID);
        first.unmount();
        document.querySelectorAll('style').forEach((style) => style.remove());
        const second = createGenerator(device);
        await settle();
        expect(snapshot(names)).toEqual(expected);
        expect(localStorage.getItem(CUSTOM_OPTIONS_ID)).toBe(saved);
        expect(state<PresetState>(second.findComponent(FontSizeAdjust)).step).toBe(4);
        expect(state<PresetState>(second.findComponent(RadiusPanel)).step).toBe(5);
        expect(state<PresetState>(second.findComponent(ShadowPanel)).step).toBe(4);
        if (device === 'web')
          expect(state<LineHeightState>(second.findComponent(LineHeightAdjust)).lineHeightValue).toBe(14);
        second.unmount();
      });
      it(`${device}/${mode}: individual overrides win and determine derived line height`, async () => {
        document.documentElement.setAttribute('theme-mode', mode);
        localStorage.setItem(
          CUSTOM_OPTIONS_ID,
          JSON.stringify({ font: 4, radius: 5, shadow: 4, 'line-height': 'time_1.5' }),
        );
        const overrides = {
          '--td-font-size-body-large': '19px',
          '--td-radius-default': '9px',
          '--td-line-height-body-small': '37px',
        };
        localStorage.setItem(CUSTOM_TOKEN_ID, JSON.stringify(overrides));
        const savedOptions = localStorage.getItem(CUSTOM_OPTIONS_ID);
        const savedTokens = localStorage.getItem(CUSTOM_TOKEN_ID);
        const generator = createGenerator(device);
        await settle();
        expect(getTokenValue('--td-font-size-body-large')).toBe('19px');
        if (device === 'web') {
          expect(getTokenValue('--td-line-height-body-large')).toBe('28.5px');
          expect(getTokenValue('--td-line-height-body-small')).toBe('37px');
        }
        expect(getTokenValue('--td-radius-default')).toBe('9px');
        expect(localStorage.getItem(CUSTOM_OPTIONS_ID)).toBe(savedOptions);
        expect(localStorage.getItem(CUSTOM_TOKEN_ID)).toBe(savedTokens);
        generator.unmount();
      });
    }
    it(`${mode}: active line height follows later font preset and individual edits`, async () => {
      document.documentElement.setAttribute('theme-mode', mode);
      localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ 'line-height': 'time_1.5' }));
      const generator = createGenerator();
      await settle();
      const fontPanel = generator.findComponent(FontSizeAdjust);
      selectPreset(fontPanel, 2);
      await settle();
      expect(getTokenValue('--td-line-height-body-large')).toBe('22.5px');
      const editable = state<{
        handleChangeFontSize: (value: number, type: string, token: string, index: number) => void;
      }>(fontPanel);
      editable.handleChangeFontSize(19, 'token', '--td-font-size-body-large', 7);
      await settle();
      expect(getTokenValue('--td-line-height-body-large')).toBe('28.5px');
      expect(getOptionFromLocal('line-height')).toBe('time_1.5');
      generator.unmount();
    });
    it(`${mode}: changing line height mode after a custom value survives reload`, async () => {
      document.documentElement.setAttribute('theme-mode', mode);
      const first = createGenerator();
      await settle();
      const lineHeight = state<LineHeightState>(first.findComponent(LineHeightAdjust));
      lineHeight.handleChangeFontSize(14);
      await settle();
      lineHeight.tokenType = 'time';
      await settle();
      expect(getOptionFromLocal('line-height')).toBe('time_1.5');
      expect(getTokenValue('--td-line-height-body-large')).toBe('24px');
      first.unmount();
      const second = createGenerator();
      await settle();
      const restored = state<LineHeightState>(second.findComponent(LineHeightAdjust));
      expect(restored.tokenType).toBe('time');
      expect(restored.lineHeightValue).toBe(1.5);
      expect(getTokenValue('--td-line-height-body-large')).toBe('24px');
      restored.tokenType = 'plus';
      await settle();
      expect(getOptionFromLocal('line-height')).toBe('plus_8');
      expect(state<PresetState>(second.findComponent(LineHeightAdjust)).step).toBe(3);
      second.unmount();
    });
    it(`${mode}: reselecting the base preset clears individual overrides`, async () => {
      document.documentElement.setAttribute('theme-mode', mode);
      localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ font: 4, radius: 5 }));
      localStorage.setItem(
        CUSTOM_TOKEN_ID,
        JSON.stringify({ '--td-font-size-body-large': '19px', '--td-radius-default': '9px' }),
      );
      const generator = createGenerator();
      await settle();
      const radiusPanel = generator.findComponent(RadiusPanel);
      state<{ handleChangeRadius: (value: number, token: string) => void }>(radiusPanel).handleChangeRadius(
        11,
        '--td-radius-medium',
      );
      await settle();
      expect(getTokenValue('--td-radius-medium')).toBe('11px');
      expect(getTokenValue('--td-radius-default')).toBe('9px');
      selectPreset(generator.findComponent(FontSizeAdjust), 4);
      selectPreset(radiusPanel, 5);
      await settle();
      expect(getTokenValue('--td-font-size-body-large')).toBe('17px');
      expect(getTokenValue('--td-radius-default')).toBe('6px');
      expect(getTokenValue('--td-radius-medium')).toBe('12px');
      expect(localStorage.getItem(CUSTOM_TOKEN_ID)).toBeNull();
      generator.unmount();
    });
    it(`${mode}: individual shadow edits keep the underlying preset on reload`, async () => {
      document.documentElement.setAttribute('theme-mode', mode);
      const first = createGenerator();
      await settle();
      const shadows = first.findComponent(ShadowPanel);
      selectPreset(shadows, 4);
      await settle();
      const presetFirstShadow = getTokenValue('--td-shadow-1').replace(/\s/g, '');
      const shadowCard = shadows
        .findAllComponents({ name: 'ShadowCard' })
        .find((card) => card.props('detail').label === 'shadow-3');
      expect(shadowCard).toBeDefined();
      shadowCard?.vm.$emit('change', ['0 0 2px rgba(0, 0, 0, 0.5)']);
      await settle();
      expect(getOptionFromLocal('shadow')).toBe(4);
      first.unmount();
      const second = createGenerator();
      await settle();
      expect(getTokenValue('--td-shadow-1').replace(/\s/g, '')).toBe(presetFirstShadow);
      expect(getTokenValue('--td-shadow-3')).toBe('0 0 2px rgba(0, 0, 0, 0.5)');
      selectPreset(second.findComponent(ShadowPanel), 4);
      await settle();
      expect(getTokenValue('--td-shadow-3')).not.toBe('0 0 2px rgba(0, 0, 0, 0.5)');
      second.unmount();
    });
    it(`${mode}: saves and restores the zero-valued ultralight shadow preset`, async () => {
      document.documentElement.setAttribute('theme-mode', mode);
      const first = createGenerator();
      await settle();
      selectPreset(first.findComponent(ShadowPanel), 0);
      await settle();
      expect(getOptionFromLocal('shadow')).toBe(0);
      const expected = snapshot(['--td-shadow-3']);
      first.unmount();
      const second = createGenerator();
      await settle();
      expect(state<PresetState>(second.findComponent(ShadowPanel)).step).toBe(0);
      expect(snapshot(['--td-shadow-3'])).toEqual(expected);
      second.unmount();
    });
  }
  it.each(['light', 'dark'])(
    '%s: preserves an explicitly empty shadow and restores its preset on selection',
    async (mode) => {
      document.documentElement.setAttribute('theme-mode', mode);
      const first = createGenerator();
      await settle();
      const panel = first.findComponent(ShadowPanel);
      selectPreset(panel, 4);
      await settle();
      const otherShadows = snapshot(['--td-shadow-1', '--td-shadow-2']);
      const card = panel
        .findAllComponents({ name: 'ShadowCard' })
        .find((card) => card.props('detail').label === 'shadow-3');
      card?.vm.$emit('change', []);
      await settle();
      expect(getTokenValue('--td-shadow-3')).toBe('none');
      expect(JSON.parse(localStorage.getItem(CUSTOM_TOKEN_ID) ?? '{}')['--td-shadow-3']).toBe('none');
      first.unmount();

      const second = createGenerator();
      try {
        await settle();
        const restored = second.findComponent(ShadowPanel);
        const emptyCard = restored
          .findAllComponents({ name: 'ShadowCard' })
          .find((card) => card.props('detail').label === 'shadow-3');
        expect(emptyCard?.props('shadow')).toEqual([]);
        expect(getTokenValue('--td-shadow-3')).toBe('none');
        expect(snapshot(['--td-shadow-1', '--td-shadow-2'])).toEqual(otherShadows);
        selectPreset(restored, 4);
        await settle();
        expect(getTokenValue('--td-shadow-3')).not.toBe('none');
        expect(JSON.parse(localStorage.getItem(CUSTOM_TOKEN_ID) ?? '{}')['--td-shadow-3']).toBeUndefined();
      } finally {
        second.unmount();
      }
    },
  );

  it.each(['plus_8', 'time_1.5'])(
    '%s: refreshes the line-height preview after a font preset change',
    async (formula) => {
      localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ 'line-height': formula }));
      const generator = createGenerator();
      try {
        await settle();
        const preview = () =>
          generator.findComponent(LineHeightAdjust).get('.code').element.nextElementSibling as HTMLElement;
        expect(preview().style.lineHeight).toBe(getTokenValue('--td-line-height-body-small'));
        selectPreset(generator.findComponent(FontSizeAdjust), 4);
        await settle();
        expect(getTokenValue('--td-line-height-body-small')).toBe(formula === 'plus_8' ? '21px' : '19.5px');
        expect(preview().style.lineHeight).toBe(getTokenValue('--td-line-height-body-small'));
      } finally {
        generator.unmount();
      }
    },
  );

  it('restores explicitly selected default presets on TCloud', async () => {
    localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ theme: 'TCloud', font: 4, radius: 5, shadow: 4 }));
    const first = createGenerator();
    await settle();
    selectPreset(first.findComponent(FontSizeAdjust), 3);
    selectPreset(first.findComponent(RadiusPanel), 3);
    selectPreset(first.findComponent(ShadowPanel), ShadowSelectType.Default);
    await settle();
    const names = ['--td-font-size-body-large', '--td-radius-default', '--td-shadow-3'];
    const values = snapshot(names);
    expect(values.slice(0, 2)).toEqual(['16px', '3px']);
    expect(getOptionFromLocal('shadow')).toBe(ShadowSelectType.Default);
    first.unmount();

    const second = createGenerator();
    await settle();
    expect(snapshot(names)).toEqual(values);
    second.unmount();
  });
  it('restores the default line height formula applied to a larger font preset', async () => {
    localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ font: 4, 'line-height': 'plus_12' }));
    const first = createGenerator();
    await settle();
    selectPreset(first.findComponent(LineHeightAdjust), 3);
    await settle();
    expect(getTokenValue('--td-line-height-body-large')).toBe('25px');
    first.unmount();

    const second = createGenerator();
    await settle();
    expect(getTokenValue('--td-line-height-body-large')).toBe('25px');
    second.unmount();
  });
  it('switches the fixed line-height selector back to a preset after a manual edit', async () => {
    localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ 'line-height': 'plus_14' }));
    const generator = createGenerator();
    try {
      await settle();
      const panel = generator.findComponent(LineHeightAdjust);
      const selector = panel.findComponent(SegmentSelection);
      expect(selector.props('disabled')).toBe(true);

      state<LineHeightState>(panel).handleChangeFontSize('12');
      await settle();
      expect(selector.props('modelValue')).toBe(4);
      expect(selector.props('disabled')).toBe(false);
      expect(getOptionFromLocal('line-height')).toBe('plus_12');
      expect(getTokenValue('--td-line-height-body-large')).toBe('28px');
    } finally {
      generator.unmount();
    }
  });

  it('clears equal font and radius overrides when selecting those presets', async () => {
    localStorage.setItem(
      CUSTOM_TOKEN_ID,
      JSON.stringify({
        '--td-font-size-body-large': '17px',
        '--td-radius-default': '6px',
        '--td-gray-color-4': '#aabbcc',
      }),
    );
    const generator = createGenerator();
    try {
      await settle();
      selectPreset(generator.findComponent(FontSizeAdjust), 4);
      selectPreset(generator.findComponent(RadiusPanel), 5);
      await settle();
      expect(getTokenValue('--td-font-size-body-large')).toBe('17px');
      expect(getTokenValue('--td-radius-default')).toBe('6px');
      expect(getTokenValue('--td-gray-color-4')).toBe('#aabbcc');
      expect(JSON.parse(localStorage.getItem(CUSTOM_TOKEN_ID) ?? '{}')).toEqual({ '--td-gray-color-4': '#aabbcc' });
    } finally {
      generator.unmount();
    }
  });

  it('clears equal overrides by clicking the currently selected font and radius options', async () => {
    localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ font: 4, radius: 5 }));
    localStorage.setItem(
      CUSTOM_TOKEN_ID,
      JSON.stringify({ '--td-font-size-body-large': '17px', '--td-radius-default': '6px' }),
    );
    const generator = createGenerator();
    try {
      await settle();
      for (const [component, label] of [
        [FontSizeAdjust, '大号'],
        [RadiusPanel, '超大'],
      ] as const) {
        const selector = generator.findComponent(component).findComponent(SegmentSelection);
        await selector.get('.t-input').trigger('click');
        await settle();
        const option = await vi.waitFor(() => {
          const element = Array.from(document.querySelectorAll('.t-select-option')).find(
            (element) => element.textContent?.trim() === label,
          );
          expect(element).toBeDefined();
          return element;
        });
        option?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await settle();
        expect(selector.emitted('update:modelValue')).toHaveLength(1);
      }
      expect(JSON.parse(localStorage.getItem(CUSTOM_TOKEN_ID) ?? '{}')).toEqual({});
      expect(getTokenValue('--td-font-size-body-large')).toBe('17px');
      expect(getTokenValue('--td-radius-default')).toBe('6px');
    } finally {
      generator.unmount();
    }
  });

  it('clears a saved shadow override equal to the reselected preset', async () => {
    const preset = ShadowSelectType.Super_Deep;
    localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ shadow: preset }));
    localStorage.setItem(
      CUSTOM_TOKEN_ID,
      JSON.stringify({ '--td-shadow-3': ShadowSelectDetail[preset]?.['--td-shadow-3'] }),
    );
    const first = createGenerator();
    await settle();
    const shadows = first.findComponent(ShadowPanel);
    expect(shadows.findComponent(SegmentSelection).props('disabled')).toBe(true);
    selectPreset(shadows, preset);
    await settle();
    expect(shadows.findComponent(SegmentSelection).props('disabled')).toBe(false);
    first.unmount();

    const second = createGenerator();
    await settle();
    const selector = second.findComponent(ShadowPanel).findComponent(SegmentSelection);
    expect(selector.props('disabled')).toBe(false);
    expect(localStorage.getItem(CUSTOM_TOKEN_ID)).toBeNull();
    second.unmount();
  });
  it('does not commit a model change echoed by the controlled slider', async () => {
    const selector = mount(SegmentSelection, {
      ...mountOptions,
      props: { selectOptions: ShadowSelect, modelValue: 2 },
    });

    await selector.setProps({ modelValue: 3 });
    expect(selector.emitted('update:modelValue')).toBeUndefined();

    await selector.get('.t-slider__button-wrapper').trigger('keydown', { code: 'ArrowRight' });
    expect(selector.emitted('update:modelValue')).toEqual([[4]]);
    selector.unmount();
  });
  it('shows custom selection on mount without replacing the saved base preset', () => {
    const selector = shallowMount(SegmentSelection, {
      ...mountOptions,
      props: { selectOptions: ShadowSelect, modelValue: 4, disabled: true },
    });
    expect(state<PresetState>(selector).step).toBe(ShadowSelectType.Self_Defined);
    expect(selector.emitted('update:modelValue')).toBeUndefined();
    selector.unmount();
  });
  it('writing CSS during restoration preserves individual token storage', () => {
    themeStore.updateDevice('web');
    modifyToken('--td-radius-default', '9px');
    const saved = localStorage.getItem(CUSTOM_TOKEN_ID);
    applyTokenToStyle('--td-radius-default', '6px');
    expect(localStorage.getItem(CUSTOM_TOKEN_ID)).toBe(saved);
    restoreThemeOptions();
    expect(getTokenValue('--td-radius-default')).toBe('9px');
  });
  it('ignores invalid saved presets without changing localStorage', () => {
    const options = JSON.stringify({ font: 99, radius: -1, shadow: 'bad', 'line-height': 'time_NaN' });
    localStorage.setItem(CUSTOM_OPTIONS_ID, options);
    themeStore.updateDevice('web');
    const before = snapshot([
      '--td-font-size-body-large',
      '--td-radius-default',
      '--td-shadow-3',
      '--td-line-height-body-large',
    ]);
    restoreThemeOptions();
    expect(
      snapshot(['--td-font-size-body-large', '--td-radius-default', '--td-shadow-3', '--td-line-height-body-large']),
    ).toEqual(before);
    expect(localStorage.getItem(CUSTOM_OPTIONS_ID)).toBe(options);
  });
  it('zero remains a valid option while null removes the option', () => {
    updateLocalOption('shadow', 0);
    expect(getOptionFromLocal('shadow')).toBe(0);
    updateLocalOption('shadow', null);
    expect(getOptionFromLocal('shadow')).toBeUndefined();
  });
});

describe('neutral color initialization', () => {
  const grayTokens = Array.from({ length: 14 }, (_, index) => `--td-gray-color-${index + 1}`);

  it.each([
    { device: 'web', mode: 'light' },
    { device: 'mini-program', mode: 'light' },
    { device: 'mini-program', mode: 'dark' },
  ])('$device/$mode: reads the default gray before the first brand color change', async ({ device, mode }) => {
    document.documentElement.setAttribute('theme-mode', mode);
    const generator = createGenerator(device);
    try {
      const color = state<ColorState>(generator.findComponent(ColorPanel));
      const expectedGray = getTokenValue('--td-gray-color-4');
      expect(expectedGray).toMatch(/^#[0-9a-f]+$/i);
      expect(color.grayMainColor).toBe(expectedGray);
      await settle();
      getColorGradations.mockClear();
      color.changeBrandColor('#f3b814');
      expect(getColorGradations.mock.calls.some(([options]) => options.step === 14)).toBe(false);
      expect(getTokenValue('--td-gray-color-4')).toBe(expectedGray);
      expect(getTokenValue('--td-brand-color')).toBe('#f3b814');
    } finally {
      generator.unmount();
    }
  });

  it.each([
    { device: 'web', mode: 'light' },
    { device: 'web', mode: 'dark' },
    { device: 'mini-program', mode: 'light' },
    { device: 'mini-program', mode: 'dark' },
  ])('$device/$mode: keeps the unlinked built-in palette after reload', async ({ device, mode }) => {
    document.documentElement.setAttribute('theme-mode', mode);
    const first = createGenerator(device);
    await settle();
    const builtInPalette = snapshot(grayTokens);
    const color = state<ColorState>(first.findComponent(ColorPanel));
    color.handleNeutralChange(true);
    await settle();
    color.handleNeutralChange(false);
    await settle();
    expect(snapshot(grayTokens)).toEqual(builtInPalette);
    expect(getOptionFromLocal('gray')).toBeUndefined();
    first.unmount();

    const second = createGenerator(device);
    try {
      await settle();
      expect(snapshot(grayTokens)).toEqual(builtInPalette);
      expect(getOptionFromLocal('neutral')).toBeUndefined();
    } finally {
      second.unmount();
    }
  });

  it.each(['web', 'mobile', 'mini-program'])(
    '%s: restores a single gray override without tinting the palette',
    async (device) => {
      const first = createGenerator(device);
      await settle();
      state<ColorState>(first.findComponent(ColorPanel)).changeBrandColor('#f3b814');
      await settle();
      modifyToken('--td-gray-color-4', '#aabbcc');
      const palette = snapshot(grayTokens);
      expect(palette[3]).toBe('#aabbcc');
      expect(getOptionFromLocal('gray')).toBeUndefined();
      expect(getOptionFromLocal('neutral')).toBeUndefined();
      first.unmount();

      const second = createGenerator(device);
      try {
        await settle();
        expect(snapshot(grayTokens)).toEqual(palette);
        expect(JSON.parse(localStorage.getItem(CUSTOM_TOKEN_ID) ?? '{}')).toEqual({ '--td-gray-color-4': '#aabbcc' });
      } finally {
        second.unmount();
      }
    },
  );

  it.each(['web', 'mini-program'])(
    '%s: restores gray following the default brand and preserves a single override',
    async (device) => {
      const first = createGenerator(device);
      await settle();
      const defaultPalette = snapshot(grayTokens);
      state<ColorState>(first.findComponent(ColorPanel)).handleNeutralChange(true);
      await settle();
      const linkedPalette = snapshot(grayTokens);
      expect(linkedPalette).not.toEqual(defaultPalette);
      expect(getOptionFromLocal('color')).toBeUndefined();
      expect(getOptionFromLocal('neutral')).toBe('true');
      first.unmount();

      const second = createGenerator(device);
      await settle();
      expect(snapshot(grayTokens)).toEqual(linkedPalette);
      modifyToken('--td-gray-color-4', '#aabbcc');
      const paletteWithOverride = snapshot(grayTokens);
      expect(paletteWithOverride[3]).toBe('#aabbcc');
      second.unmount();

      const third = createGenerator(device);
      try {
        await settle();
        expect(snapshot(grayTokens)).toEqual(paletteWithOverride);
        expect(getOptionFromLocal('color')).toBeUndefined();
        expect(getOptionFromLocal('neutral')).toBe('true');
        expect(getOptionFromLocal('gray')).toBeUndefined();
        expect(JSON.parse(localStorage.getItem(CUSTOM_TOKEN_ID) ?? '{}')).toEqual({ '--td-gray-color-4': '#aabbcc' });
      } finally {
        third.unmount();
      }
    },
  );

  it.each(['web', 'mini-program'])('%s: keeps an unlinked gray override when changing the brand', async (device) => {
    const first = createGenerator(device);
    try {
      await settle();
      const color = state<ColorState>(first.findComponent(ColorPanel));
      color.changeBrandColor('#f3b814');
      modifyToken('--td-gray-color-4', '#aabbcc');

      color.changeBrandColor('#2ba471');
      await settle();
      expect(getTokenValue('--td-brand-color')).toBe('#2ba471');
      expect(getTokenValue('--td-gray-color-4')).toBe('#aabbcc');
      expect(getOptionFromLocal('neutral')).toBeUndefined();
    } finally {
      first.unmount();
    }

    const second = createGenerator(device);
    try {
      await settle();
      expect(getTokenValue('--td-brand-color')).toBe('#2ba471');
      expect(getTokenValue('--td-gray-color-4')).toBe('#aabbcc');
      expect(JSON.parse(localStorage.getItem(CUSTOM_TOKEN_ID) ?? '{}')).toEqual({ '--td-gray-color-4': '#aabbcc' });
    } finally {
      second.unmount();
    }
  });

  it('normalizes a saved gray HEX without rewriting it', async () => {
    localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ gray: 'aabbcc' }));
    const generator = createGenerator('mini-program');
    try {
      getColorGradations.mockClear();
      await settle();
      expect(getColorGradations).toHaveBeenCalledWith({ colors: ['#aabbcc'], step: 14 });
      expect(state<ColorState>(generator.findComponent(ColorPanel)).grayMainColor).toBe('#aabbcc');
      expect(getOptionFromLocal('gray')).toBe('aabbcc');
    } finally {
      generator.unmount();
    }
  });

  it('skips generation for an invalid saved gray HEX', async () => {
    localStorage.setItem(CUSTOM_OPTIONS_ID, JSON.stringify({ gray: '#zzzzzz' }));
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const generator = createGenerator('mini-program');
    const builtInGray = getTokenValue('--td-gray-color-4');
    try {
      getColorGradations.mockClear();
      await settle();
      expect(getColorGradations.mock.calls.map(([options]) => options.step)).not.toContain(14);
      expect(warning).toHaveBeenCalledWith(
        'TDesign ThemeGenerator Warn: Cannot generate neutral colors: expected a valid HEX color.',
      );
      expect(getTokenValue('--td-gray-color-4')).toBe(builtInGray);
    } finally {
      warning.mockRestore();
      generator.unmount();
    }
  });
});
