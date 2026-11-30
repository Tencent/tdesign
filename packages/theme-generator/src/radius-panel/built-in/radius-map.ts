import { RADIUS_TOKEN } from '@/common/themes/presets';

import type { RadiusToken } from '@/common/themes/presets';

export { RADIUS_PRESETS } from '@/common/themes/presets';

export interface RadiusTokenItem {
  token: RadiusToken;
  enDesc: string;
  desc: string;
  value?: string | number;
}

export const RADIUS_TOKEN_LIST: RadiusTokenItem[] = [
  {
    token: RADIUS_TOKEN.small,
    enDesc: 'internal scenes of basic components.',
    desc: '适用于基础组件内部场景',
  },
  {
    token: RADIUS_TOKEN.default,
    enDesc: 'basic components',
    desc: '适用于所有基础组件',
  },
  {
    token: RADIUS_TOKEN.medium,
    enDesc: 'popup and card-type components',
    desc: '适用于弹出类型和卡片类型组件',
  },
  {
    token: RADIUS_TOKEN.large,
    enDesc: 'dialog-type components',
    desc: '适用于对话框类型组件',
  },
  {
    token: RADIUS_TOKEN.extraLarge,
    enDesc: 'extra-large display-type components',
    desc: '适用于超大型展示型组件',
  },
  {
    token: RADIUS_TOKEN.circle,
    enDesc: 'circular components',
    desc: '适用于圆形组件',
  },
];

export interface RadiusOption {
  label: string;
  enLabel: string;
  value: number;
  disabled?: boolean;
}

export const RADIUS_OPTIONS: RadiusOption[] = [
  { label: '全直角', enLabel: 'mini', value: 1 },
  { label: '小圆角', enLabel: 'small', value: 2 },
  { label: '默认', enLabel: 'default', value: 3 },
  { label: '大圆角', enLabel: 'large', value: 4 },
  { label: '超大', enLabel: 'max', value: 5 },
  { label: '自定义', enLabel: 'customized', value: 6, disabled: true },
];

export const RADIUS_LABELS: Record<number, string> = Object.fromEntries(
  RADIUS_OPTIONS.map((item, index) => [index + 1, item.label]),
);
