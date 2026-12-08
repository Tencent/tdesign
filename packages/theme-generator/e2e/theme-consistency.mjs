import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import {
  createPage,
  tab,
  fontPanel,
  linePanel,
  choose,
  editInteger,
  enterNumber,
  snapshot,
  reload,
} from './helpers.mjs';

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
let passed = 0;

async function stable(page) {
  const before = await snapshot(page);
  for (let i = 0; i < 2; i++) {
    await reload(page);
    assert.deepEqual(await snapshot(page), before, `State changed after reload ${i + 1}`);
  }
  return before;
}

async function scenario(name, config, action) {
  if (process.env.BROWSER_CASE && !new RegExp(process.env.BROWSER_CASE).test(name)) return;
  const { page, context, errors } = await createPage(browser, config);
  try {
    await action(page);
    assert.deepEqual(errors, []);
    passed++;
  } catch (error) {
    error.message = `${name} (${config.device || 'web'}/${config.mode}): ${error.message}`;
    throw error;
  } finally {
    await context.close();
  }
}

const configurations = [];
for (let i = 1; i <= 5; i++) {
  configurations.push({ name: `preset-${i}`, options: { font: i, radius: i, shadow: i - 1 } });
}
for (const formula of [
  'plus_2',
  'plus_4',
  'plus_8',
  'plus_12',
  'plus_16',
  'time_1',
  'time_1.5',
  'time_2.5',
  'time_5',
]) {
  configurations.push({ name: formula, options: { font: 4, 'line-height': formula } });
}
configurations.push(
  {
    name: 'overrides',
    options: { font: 4, radius: 5, shadow: 4, 'line-height': 'time_1.5' },
    tokens: {
      '--td-font-size-body-large': '19px',
      '--td-radius-default': '9px',
      '--td-line-height-body-small': '37px',
      '--td-shadow-3': 'none',
      '--td-gray-color-4': '#aabbcc',
    },
  },
  { name: 'legacy-gray', options: { gray: 'aabbcc' } },
  { name: 'invalid-gray', options: { gray: '#zzzzzz' } },
  { name: 'default-linked', options: { neutral: 'true' }, tokens: { '--td-gray-color-4': '#aabbcc' } },
  { name: 'brand-unlinked', options: { color: '#F3B814' }, tokens: { '--td-gray-color-4': '#aabbcc' } },
  { name: 'brand-linked', options: { color: '#F3B814', neutral: 'true' }, tokens: { '--td-gray-color-4': '#aabbcc' } },
  { name: 'TCloud', options: { theme: 'TCloud', font: 3, radius: 3, shadow: 2, 'line-height': 'plus_8' } },
  { name: 'invalid-presets', options: { font: 99, radius: -1, shadow: 99, 'line-height': 'nope' } },
);

try {
  for (const mode of ['light', 'dark']) {
    for (const device of ['web', 'mobile', 'mini-program', 'uni-app']) {
      const previous = passed;
      for (const config of configurations) {
        await scenario(config.name, { ...config, mode, device }, async (page) => {
          const result = await stable(page);
          for (const [token, value] of Object.entries(config.tokens || {})) {
            if (result.tokens[token]) assert.equal(result.tokens[token], value);
          }
          if (device === 'web' && config.options['line-height']?.startsWith('time_')) {
            const size = parseFloat(result.tokens['--td-font-size-body-large']);
            const multiplier = Number(config.options['line-height'].split('_')[1]);
            assert.equal(result.tokens['--td-line-height-body-large'], `${size * multiplier}px`);
          }
        });
      }
      if (passed > previous) console.log(`${device}/${mode}: ${passed - previous} restoration scenarios passed`);
    }

    for (const [type, labels] of Object.entries({
      font: ['超小号', '小号', '默认', '大号', '特大号'],
      radius: ['全直角', '小圆角', '默认', '大圆角', '超大'],
      shadow: ['超轻', '轻', '默认', '深', '超深'],
    })) {
      for (const label of labels) {
        await scenario(`select preset ${type}/${label}`, { mode }, async (page) => {
          let scope;
          if (type === 'font') scope = await fontPanel(page);
          else {
            await tab(page, type === 'radius' ? '圆角' : '阴影');
            scope = page.locator(type === 'radius' ? '.radius-content__main' : '.shadow-content__content');
          }
          await choose(page, scope, label);
          const result = await stable(page);
          assert.equal(result.selects[{ font: 0, radius: 2, shadow: 3 }[type]], label);
        });
      }
    }

    await scenario(
      'reselect equal overrides',
      {
        mode,
        options: { font: 3, radius: 3 },
        tokens: {
          '--td-font-size-body-large': '16px',
          '--td-radius-default': '3px',
          '--td-gray-color-4': '#aabbcc',
        },
      },
      async (page) => {
        await choose(page, await fontPanel(page), '默认');
        await tab(page, '圆角');
        await choose(page, page.locator('.radius-content__main'), '默认');
        assert.deepEqual((await stable(page)).overrides, { '--td-gray-color-4': '#aabbcc' });
      },
    );

    await scenario('keyboard slider and opening selector', { mode }, async (page) => {
      const font = await fontPanel(page);
      const original = await snapshot(page);
      await font.locator('.segment-panel__select').click();
      await page.getByText('字体大小', { exact: true }).click();
      await page.locator('.t-select-option:visible').first().waitFor({ state: 'hidden' });
      assert.deepEqual((await snapshot(page)).options, original.options);
      const knob = font.locator('.t-slider__button-wrapper');
      await knob.focus();
      await knob.press('ArrowRight');
      const result = await stable(page);
      assert.equal(result.tokens['--td-font-size-body-large'], '17px');
      assert.equal(result.options.font, 4);
    });

    await scenario('neutral toggle', { mode }, async (page) => {
      await tab(page, '色彩');
      const original = await snapshot(page);
      const toggle = page
        .locator('.color-collapse')
        .filter({ has: page.getByText('中性色', { exact: true }) })
        .locator('.t-switch');
      await toggle.click();
      await snapshot(page);
      await toggle.click();
      const result = await stable(page);
      for (const name of Object.keys(original.tokens).filter((name) => /^--td-gray-color-\d+$/.test(name))) {
        assert.equal(result.tokens[name], original.tokens[name]);
      }
    });

    await scenario('manually matched presets', { mode }, async (page) => {
      const font = await fontPanel(page);
      const defaults = (await snapshot(page)).tokens;
      await choose(page, font, '大号');
      await page.getByText('token 模式', { exact: true }).click();
      for (const [token, value] of Object.entries(defaults).filter(([name]) => name.startsWith('--td-font-size-'))) {
        const row = font
          .locator('.t-list-item')
          .filter({ has: page.getByText(token.replace('--td-', ''), { exact: true }) });
        if (await row.count()) await editInteger(page, row, parseFloat(value));
      }
      await tab(page, '圆角');
      await choose(page, page.locator('.radius-content__main'), '超大');
      for (const [name, value] of Object.entries({ small: 2, default: 3, medium: 6, large: 9, extraLarge: 12 })) {
        await editInteger(page, page.locator('.t-list-item').filter({ hasText: `radius-${name}：` }), value);
      }
      const result = await stable(page);
      assert.deepEqual(result.selects, ['默认', '默认', '默认', '默认']);
      assert.deepEqual(result.sliders, ['50%', '50%', '50%', '50%']);
      assert.equal(result.options.font, 4);
      assert.equal(result.options.radius, 5);
    });

    await scenario('reselect default line height', { mode }, async (page) => {
      const font = await fontPanel(page);
      await choose(page, font, '大号');
      const line = await linePanel(page);
      await choose(page, line, '默认');
      const result = await stable(page);
      assert.equal(result.tokens['--td-line-height-body-small'], '21px');
      assert.deepEqual(result.linePreviews, ['21px']);
    });

    for (const multiplier of [1.5, 1.25]) {
      await scenario(`fractional line height ${multiplier}`, { mode }, async (page) => {
        const line = await linePanel(page);
        await page.getByText('递增模式', { exact: true }).click();
        await line.locator('.t-list-item').click();
        await enterNumber(page, page.locator('.panel__size-slider input:visible').last(), multiplier);
        const font = await fontPanel(page);
        await choose(page, font, '大号');
        await page.getByText('token 模式', { exact: true }).click();
        await editInteger(
          page,
          font.locator('.t-list-item').filter({ has: page.getByText('font-size-body-large', { exact: true }) }),
          19,
        );
        const result = await stable(page);
        assert.equal(result.tokens['--td-line-height-body-large'], `${19 * multiplier}px`);
        assert.equal(result.computed[1], `${19 * multiplier}px`);
      });
    }

    for (const palette of ['built-in', 'custom', 'linked']) {
      await scenario(
        `gray recovery ${palette}`,
        { mode, options: palette === 'custom' ? { gray: '#aabbcc' } : palette === 'linked' ? { neutral: 'true' } : {} },
        async (page) => {
          await tab(page, '色彩');
          await page.locator('.color-content__block').nth(2).click();
          const original = await snapshot(page);
          await page.getByText('中性色', { exact: true }).click();
          const gray = page.locator('.color-collapse').filter({ has: page.getByText('中性色', { exact: true }) });
          await gray.locator('.block[style*="--td-gray-color-"]').first().click();
          await enterNumber(
            page,
            page.locator('.t-color-picker__format input:not([readonly]):visible').last(),
            '#123456',
          );
          await page.getByText('主题色', { exact: true }).click();
          await gray.locator('.unlink').click();
          const result = await stable(page);
          for (const name of Object.keys(original.tokens).filter((name) => /^--td-gray-color-\d+$/.test(name))) {
            assert.equal(result.tokens[name], original.tokens[name]);
          }
          assert.deepEqual(result.options, original.options);
        },
      );
    }

    await scenario('shadow decimal edit and clear', { mode }, async (page) => {
      await tab(page, '阴影');
      const card = page.locator('.shadow-card').filter({ has: page.getByText('shadow-3:', { exact: true }) });
      await card.hover();
      await enterNumber(page, page.locator('.shadow-layer__card input:visible').first(), 0.5);
      const expected = await stable(page);
      assert.match(expected.tokens['--td-shadow-3'], /^0\.5px/);
      await tab(page, '阴影');
      await card.hover();
      assert.equal(await page.locator('.shadow-layer__card input:visible').first().inputValue(), '0.5');
      for (let i = 0; i < 3; i++) await page.locator('.shadow-layer__remove:visible').first().click();
      assert.equal((await stable(page)).tokens['--td-shadow-3'], 'none');
      await tab(page, '阴影');
      await card.hover();
      await page.locator('.shadow-layer__add:visible').click();
      assert.match((await stable(page)).tokens['--td-shadow-3'], /^0px 0px 0px 0px rgba/);
      await tab(page, '阴影');
      await choose(page, page.locator('.shadow-content__content'), '默认');
      assert.equal((await stable(page)).overrides['--td-shadow-3'], undefined);
    });
  }
  console.log(`${passed} browser consistency scenarios passed (two full reloads each).`);
} finally {
  await browser.close();
}
