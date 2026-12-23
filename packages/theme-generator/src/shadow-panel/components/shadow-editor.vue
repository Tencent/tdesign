<template>
  <div class="shadow-layer__card">
    <div class="shadow-layer__title">
      <div class="shadow-layer__name">{{ name }}</div>
      <remove-icon class="shadow-layer__remove" @click="handleMove" />
    </div>
    <div class="shadow-layer__card--item">
      <t-input-number theme="normal" autoWidth v-model="shadow[0]" class="shadow-layer__card--x" placeholder="0px">
        <template #suffix><div class="shadow-layer__suffix">X</div></template>
      </t-input-number>
      <t-input-number theme="normal" autoWidth v-model="shadow[1]" class="shadow-layer__card--x" placeholder="0px">
        <template #suffix><div class="shadow-layer__suffix">Y</div></template>
      </t-input-number>
    </div>
    <t-input-number autoWidth theme="normal" v-model="shadow[2]" class="shadow-layer__card--item" placeholder="0px">
      <template #suffix><div class="shadow-layer__suffix">Blur</div></template>
    </t-input-number>
    <t-input-number autoWidth theme="normal" v-model="shadow[3]" class="shadow-layer__card--item" placeholder="0px">
      <template #suffix><span class="shadow-layer__suffix">Spread</span></template>
    </t-input-number>
    <t-popup class="placement top center" placement="left" showArrow destroyOnClose :attach="handleAttach">
      <t-input v-model="color">
        <template #prefix-icon>
          <div class="shadow-layer__card--sharp" :style="{ background: color }"></div>
        </template>
      </t-input>
      <template #content>
        <color-picker :value="color" enableAlpha format="RGBA" @change="changeColor" />
      </template>
    </t-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, nextTick } from 'vue';
import { RemoveIcon } from 'tdesign-icons-vue-next';
import { Input as TInput, InputNumber as TInputNumber, Popup as TPopup } from 'tdesign-vue-next/lib';

import { ColorPicker } from '@/common/components';
import { handleAttach } from '@/common/utils';

defineOptions({ name: 'ShadowEditor' });

const props = defineProps<{
  name?: string;
  value?: string;
}>();

const emit = defineEmits<{ change: [value: string]; move: [] }>();

const shadow = ref<number[]>([0, 0, 0, 0]);
const color = ref('');
const hasInit = ref(false);

onMounted(() => {
  nextTick(() => {
    hasInit.value = true;
  });
});

function splitShadowValue(value: string): number[] {
  const lengths: number[] = [];
  for (const part of value.trim().split(/\s+/)) {
    // Stop before the color so rgba channels cannot become missing blur/spread lengths.
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:px)?$/.test(part)) break;
    lengths.push(parseFloat(part));
    if (lengths.length === 4) break;
  }
  if (lengths.length < 2) return [0, 0, 0, 0];
  return Array.from({ length: 4 }, (_, index) => lengths[index] ?? 0);
}

function getShadowColor(value: string): string {
  const data = value.match(/rgb(a)?(.*)/g);
  if (!data || data.length < 1) {
    return 'rgba(0, 0, 0, 0)';
  }
  return data[0].trim();
}

function changeColor(hex: string) {
  color.value = hex;
}

function handleMove() {
  emit('move');
}

// created
shadow.value = splitShadowValue(props.value ?? '');
color.value = getShadowColor(props.value ?? '');

// deep: true —— shadow 是数组 ref，template 用 v-model="shadow[i]" 按索引 mutate，
// 不加 deep 则 watch 不触发（Vue 2 的 v-model 数组索引编译为 $set 会触发，Vue 3 需 deep）
watch(
  shadow,
  (nVal) => {
    // 初始化值 不触发 change事件
    if (!hasInit.value) {
      return;
    }
    const shadowStr = nVal.map((val) => `${val}px`).join(' ');
    emit('change', `${shadowStr} ${color.value}`);
  },
  { deep: true },
);

watch(color, (nVal) => {
  // 初始化值 不触发 change事件
  if (!hasInit.value) {
    return;
  }
  const shadowStr = shadow.value.map((val) => `${val}px`).join(' ');
  emit('change', `${shadowStr} ${nVal}`);
});
</script>

<style scoped lang="less">
.shadow-layer {
  display: flex;
  flex-direction: column;
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;
    &--name {
      font-size: 14px;
      color: var(--text-primary);
      font-family: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace;
    }
  }
  &__remove {
    color: var(--text-primary);
    cursor: pointer;
  }
  &__card {
    padding: 8px;
    width: 208px;
    background: var(--bg-color-code);
    border-radius: 6px;
    &--item {
      display: flex;
      margin-bottom: 8px;
      &:last-child {
        margin-bottom: 0;
      }
      :deep(.t-input--auto-width) {
        width: auto;
      }
    }
    &--x {
      width: 60px;
      margin-right: 8px;
      width: 50%;
      &:last-child {
        margin-right: 0;
      }
    }
    &--sharp {
      width: 24px;
      height: 24px;
      border: 1px solid var(--bg-color-demo-select);
      border-radius: 3px;
    }
    &--color {
      margin-left: 4px;
      font-size: 14px;
      line-height: 22px;
      color: var(--text-primary);
    }
  }
  &__title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;
  }
  &__name {
    font-family: 'SF Mono';
    font-size: 12px;
    color: var(--text-primary);
    font-family: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace;
  }
  &__suffix {
    font-size: 14px;
    color: var(--text-placeholder);
  }
}
</style>
