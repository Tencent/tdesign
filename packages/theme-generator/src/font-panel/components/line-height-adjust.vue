<template>
  <div>
    <!-- 顶部调整 -->
    <SegmentSelection
      v-if="tokenType === 'plus'"
      :modelValue="step"
      @update:modelValue="handleStepChange"
      :style="{ margin: '8px 0' }"
      :selectOptions="lineHeightOptions"
      :suspendedLabels="lineHeightLabels"
      :disabled="segmentSelectionDisabled"
    >
      <template v-slot:left>
        <div class="font-panel__round-tag-left"><p>Aa</p></div>
      </template>
      <template v-slot:right>
        <div class="font-panel__round-tag-right"><p>Aa</p></div>
      </template>
    </SegmentSelection>
    <!-- Token List -->
    <div class="font-panel__token-list">
      <t-radio-group variant="default-filled" v-model="tokenType">
        <t-radio-button value="plus">{{ lang.font.lineHeightFixedMode }}</t-radio-button>
        <t-radio-button value="time">{{ lang.font.lineHeightSteppedMode }}</t-radio-button>
      </t-radio-group>
      <t-list v-if="tokenType === 'plus'">
        <t-popup
          placement="left"
          showArrow
          trigger="click"
          :destroyOnClose="true"
          :attach="handleAttach"
          :overlayStyle="{ borderRadius: '9px' }"
          @visible-change="handleVisibleChange"
        >
          <t-list-item
            :style="{
              transition: 'border-color .2s',
              border: isHover ? '1px solid var(--brand-main-hover)' : '1px solid transparent',
            }"
            ><div class="code">line-height = font size + {{ lineHeightValue }}</div>
            <div :style="{ lineHeight: previewLineHeight }">
              {{ lang.font.lineHeightFixedDesc }}
            </div></t-list-item
          >
          <template #content
            ><size-slider
              title="line-height"
              :min="1"
              :max="99"
              :step="1"
              :sizeValue="lineHeightValue"
              @changeSize="handleChangeFontSize"
          /></template>
        </t-popup>
      </t-list>
      <t-list v-else>
        <t-popup
          placement="left"
          showArrow
          trigger="click"
          :destroyOnClose="true"
          :attach="handleAttach"
          :overlayStyle="{ borderRadius: '9px' }"
          @visible-change="handleVisibleChange"
        >
          <t-list-item
            :style="{
              border: isHover ? '1px solid var(--brand-main-hover)' : '1px solid transparent',
            }"
            ><div class="code">line-height = font size * {{ lineHeightValue }}</div>
            <div :style="{ lineHeight: previewLineHeight }">
              {{ lang.font.lineHeightSteppedDesc }}
            </div></t-list-item
          >
          <template #content
            ><size-slider
              title="line-height"
              :sizeValue="lineHeightValue"
              :min="1"
              :max="5"
              :step="0.5"
              :needInteger="false"
              @changeSize="handleChangeFontSize"
          /></template>
        </t-popup>
      </t-list>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import {
  List as TList,
  ListItem as TListItem,
  Popup as TPopup,
  RadioButton as TRadioButton,
  RadioGroup as TRadioGroup,
} from 'tdesign-vue-next/lib';

import { SegmentSelection, SizeSlider } from '@/common/components';
import { useLang } from '@/common/i18n';
import { getOptionFromLocal, updateLineHeightTokens, updateLocalOption } from '@/common/themes';
import { parseLineHeightOption } from '@/common/themes/line-height';
import { getTokenValue, handleAttach } from '@/common/utils';

import { LINE_HEIGHT_OPTIONS, LINE_HEIGHT_STEPS } from '../built-in/line-height-map';

defineOptions({ name: 'LineHeightAdjust' });

const props = defineProps<{ fontSizeRefreshId?: number }>();

const previewLineHeight = ref(getTokenValue('--td-line-height-body-small'));
function refreshPreviewLineHeight() {
  previewLineHeight.value = getTokenValue('--td-line-height-body-small');
}
watch(() => props.fontSizeRefreshId, refreshPreviewLineHeight);

const { lang } = useLang();

const isHover = ref<boolean | null>(null);
/* 存入 local 的 line-height 结构为 ${tokenType}_${lineHeightValue}
   例如：plus_8 和 time_1.5  */
const savedLineHeight = parseLineHeightOption(getOptionFromLocal('line-height'));
const tokenType = ref<'plus' | 'time'>(savedLineHeight?.type ?? 'plus'); // 固定（plus） or 递增（time）
const savedStep = findLineHeightStep(savedLineHeight?.value);
const step = ref(savedStep ?? (savedLineHeight?.type === 'plus' ? 6 : 3));
const lineHeightValue = ref<string | number>(savedLineHeight?.value ?? LINE_HEIGHT_STEPS[3]);
const lineHeightOptions = LINE_HEIGHT_OPTIONS;
const lineHeightLabels: Record<number, string> = Object.fromEntries(
  LINE_HEIGHT_OPTIONS.map((item, index) => [index + 1, item.label]),
);
const segmentSelectionDisabled = ref(savedLineHeight?.type === 'plus' && savedStep === undefined);

function findLineHeightStep(value: number | undefined): number | undefined {
  return Object.keys(LINE_HEIGHT_STEPS)
    .map(Number)
    .find((step) => LINE_HEIGHT_STEPS[step] === value);
}

function handleStepChange(v: string | number | undefined) {
  if (v === undefined || !LINE_HEIGHT_STEPS[Number(v)]) return;
  step.value = Number(v);
  segmentSelectionDisabled.value = false;
  lineHeightValue.value = LINE_HEIGHT_STEPS[Number(v)];

  updateLocalOption('line-height', `plus_${lineHeightValue.value}`);
  updateLineHeightTokens(lineHeightValue.value, tokenType.value);
  refreshPreviewLineHeight();
}

watch(tokenType, (type) => {
  // Switching calculation mode starts from its default and saves the active formula.
  lineHeightValue.value = type === 'time' ? 1.5 : LINE_HEIGHT_STEPS[3];
  step.value = 3;
  segmentSelectionDisabled.value = false;
  updateLocalOption('line-height', `${type}_${lineHeightValue.value}`);
  updateLineHeightTokens(lineHeightValue.value, type);
  refreshPreviewLineHeight();
});

function handleVisibleChange(v: boolean) {
  isHover.value = v;
}

function handleChangeFontSize(v: string | number) {
  lineHeightValue.value = v;

  const isTimeCalc = tokenType.value === 'time';

  updateLineHeightTokens(v, tokenType.value);
  updateLocalOption('line-height', `${isTimeCalc ? 'time' : 'plus'}_${v}`);
  refreshPreviewLineHeight();

  if (!isTimeCalc) {
    const presetStep = findLineHeightStep(Number(v));
    step.value = presetStep ?? 6;
    segmentSelectionDisabled.value = presetStep === undefined;
  }
}
</script>

<style lang="less" scoped>
.font-panel {
  &__round-tag-left {
    font-size: 14px;
    line-height: 32px;
    font-weight: 600;
    font-family: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace;
    margin: 0;

    &::before,
    &::after {
      content: '';
      height: 3px;
      width: 100%;
      background-color: rgba(227, 77, 89, 0.2);
      position: absolute;
      z-index: 0;
      left: 0;
    }
    &::before {
      top: 8px;
    }
    &::after {
      top: 21px;
    }
  }

  &__round-tag-right {
    font-size: 14px;
    line-height: 32px;
    font-weight: 600;
    font-family: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace;
    margin: 0;

    &::before,
    &::after {
      content: '';
      height: 5px;
      width: 100%;
      background-color: rgba(227, 77, 89, 0.2);
      position: absolute;
      z-index: 0;
      left: 0;
    }
    &::before {
      top: 6px;
    }
    &::after {
      top: 21px;
    }
  }
  &__token-list {
    margin-top: 8px;
    padding: 4px;
    border-radius: 9px;
    background-color: var(--bg-color-theme-secondary);
    .code {
      font-family: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace;
      margin-bottom: 8px;
    }
    :deep(.t-radio-group) {
      width: 100%;
      text-align: center;
      border-radius: 6px;
      margin-bottom: 4px;
      background-color: var(--bg-color-theme-radio);
    }
    :deep(.t-radio-button) {
      width: 50%;
      padding: 0;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    :deep(.t-list-item) {
      margin-bottom: 4px;
      border-radius: 6px;
      padding: 4px 8px;
      cursor: pointer;
      background: var(--bg-color-theme-surface);
    }
    :deep(.t-list-item__content) {
      width: 100%;
    }
  }
}
</style>
