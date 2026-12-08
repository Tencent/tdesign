import { getTokenValue } from '../utils';
import { modifyToken } from './core';

export const LINE_HEIGHT_STEPS: Record<number, number> = {
  1: 2,
  2: 4,
  3: 8,
  4: 12,
  5: 16,
};

const LINE_HEIGHT_TOKENS = [
  'link-small',
  'link-medium',
  'link-large',
  'mark-small',
  'mark-medium',
  'body-small',
  'body-medium',
  'body-large',
  'title-small',
  'title-medium',
  'title-large',
  'headline-small',
  'headline-medium',
  'headline-large',
  'display-medium',
  'display-large',
];

export function updateLineHeightTokens(commonVal: string | number, type: 'plus' | 'time' = 'plus'): void {
  LINE_HEIGHT_TOKENS.forEach((size) => {
    const fontSizeToken = `--td-font-size-${size}`;
    const lineHeightToken = `--td-line-height-${size}`;
    const fontSize = getTokenValue(fontSizeToken);
    const fontSizeNum = parseFloat(fontSize);
    const commonValNum = parseFloat(String(commonVal));

    if (!fontSize || isNaN(commonValNum)) return;

    let result = fontSizeNum;
    if (type === 'plus') {
      result = fontSizeNum + commonValNum;
    } else if (type === 'time') {
      result = fontSizeNum * commonValNum;
    }

    modifyToken(lineHeightToken, result + 'px', false);
  });
}
