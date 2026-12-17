import { readFile } from 'node:fs/promises';

const bundle = await readFile(new URL('../dist/td-theme-generator.js', import.meta.url));
const origin = 'http://theme-generator.test';

export async function settle(page) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

export async function createPage(browser, { device = 'web', mode = 'light', options, tokens } = {}) {
  const context = await browser.newContext({ viewport: { width: 1500, height: 1100 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.setDefaultTimeout(10000);
  await page.route(`${origin}/**`, async (route) => {
    if (new URL(route.request().url()).pathname === '/theme-generator.js') {
      await route.fulfill({ body: bundle, contentType: 'text/javascript' });
      return;
    }
    await route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html theme-mode="${mode}"><head><meta charset="utf-8"></head><body>
        <button id="sample" style="font-size:var(--td-font-size-body-large);line-height:var(--td-line-height-body-large);
          border-radius:var(--td-radius-default);box-shadow:var(--td-shadow-3);background:var(--td-brand-color)">Preview</button>
        <td-theme-generator device="${device}"></td-theme-generator>
        <script>window.process = { env: { NODE_ENV: 'production' } };</script>
        <script type="module" src="/theme-generator.js"></script></body></html>`,
    });
  });
  await page.goto(origin);
  if (options || tokens) {
    await page.evaluate(
      ({ options, tokens }) => {
        if (options) localStorage.setItem('custom-theme-options', JSON.stringify(options));
        if (tokens) localStorage.setItem('custom-theme-tokens', JSON.stringify(tokens));
      },
      { options, tokens },
    );
    await page.reload();
  }
  await openPanel(page);
  return { context, page, errors };
}

export async function openPanel(page) {
  if (!(await page.getByText('主参数调节', { exact: true }).isVisible())) {
    await page.locator('td-theme-generator button').last().click();
  }
  await page.locator('.segment-panel__select').first().waitFor({ state: 'attached' });
  await settle(page);
}

export async function tab(page, name) {
  await page.getByText(name, { exact: true }).first().click();
  await settle(page);
}

export async function fontPanel(page) {
  await tab(page, '字体');
  return page.locator('.font-content__main').filter({ has: page.getByText('字体大小', { exact: true }) });
}

export async function linePanel(page) {
  await tab(page, '字体');
  const section = page.locator('.common-collapse').filter({ has: page.getByText('字体行高', { exact: true }) });
  if (!(await section.locator('.font-panel__token-list').isVisible())) {
    await page.getByText('字体行高', { exact: true }).click();
  }
  return section;
}

export async function choose(page, scope, name) {
  await scope.locator('.segment-panel__select').click();
  const option = page.locator('.t-select-option:visible').filter({ hasText: new RegExp(`^${name}$`) });
  await option.click();
  await option.waitFor({ state: 'hidden' });
  await settle(page);
}

export async function editInteger(page, row, value) {
  await row.click();
  const input = page.locator('.panel__size-slider input:visible').last();
  await input.waitFor();
  await settle(page);
  // The popup and its numeric control finish their own mount/change cycle before accepting input.
  await page.waitForTimeout(80);
  const delta = value - parseFloat(await input.inputValue());
  for (let i = 0; i < Math.abs(delta); i++) {
    await input.press(delta > 0 ? 'ArrowUp' : 'ArrowDown');
    await settle(page);
  }
  if (parseFloat(await input.inputValue()) !== value) throw new Error(`Numeric control did not accept ${value}`);
  await row.click();
  await settle(page);
}

export async function enterNumber(page, input, value) {
  await input.waitFor();
  await input.press('ControlOrMeta+A');
  await page.keyboard.insertText(String(value));
  await input.press('Enter');
  await input.press('Tab');
  await settle(page);
}

export async function snapshot(page) {
  await settle(page);
  return page.evaluate(() => {
    const root = document.querySelector('td-theme-generator').shadowRoot;
    const style = getComputedStyle(document.documentElement);
    const names = new Set();
    for (const sheet of document.querySelectorAll('style')) {
      for (const match of sheet.textContent.matchAll(/(--td-[\w-]+)\s*:/g)) names.add(match[1]);
    }
    const sample = getComputedStyle(document.querySelector('#sample'));
    return {
      tokens: Object.fromEntries(
        [...names].sort().map((name) => {
          const value = style.getPropertyValue(name).trim();
          // Shadow arrays may serialize with optional whitespace after commas.
          return [name, name.startsWith('--td-shadow-') ? value.replace(/,\s*/g, ',') : value];
        }),
      ),
      computed: ['fontSize', 'lineHeight', 'borderRadius', 'boxShadow', 'backgroundColor'].map((key) => sample[key]),
      options: JSON.parse(localStorage.getItem('custom-theme-options') || '{}'),
      overrides: JSON.parse(localStorage.getItem('custom-theme-tokens') || '{}'),
      selects: [...root.querySelectorAll('.segment-panel__select input')].map((input) => input.value),
      // TSlider's aria-valuetext is only initialized once; inspect the actual thumb position instead.
      sliders: [...root.querySelectorAll('.segment-panel__round-slider .t-slider__button-wrapper')].map(
        (thumb) => thumb.style.left,
      ),
      linePreviews: [...root.querySelectorAll('.code')].map((code) => code.nextElementSibling?.style.lineHeight),
    };
  });
}

export async function reload(page) {
  await page.reload();
  await openPanel(page);
}
