import { mount } from '@vue/test-utils';
import { Input as TInput, InputNumber as TInputNumber } from 'tdesign-vue-next/lib';
import { AddIcon, RemoveIcon } from 'tdesign-icons-vue-next';
import { describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import ShadowLayer from '../shadow-panel/components/shadow-layer.vue';

vi.mock('@/common/components', () => ({ ColorPicker: {} }));

describe('ShadowLayer', () => {
  it('edits the surviving shadow after removing the first layer', async () => {
    const first = '0 3px 14px 2px rgba(0, 0, 0, 0.05)';
    const second = '0 8px 10px 1px rgba(0, 0, 0, 0.06)';
    const third = '0 5px 5px -3px rgba(0, 0, 0, 0.1)';
    const wrapper = mount(ShadowLayer, {
      props: { shadow: [first, second, third] },
      global: {
        renderStubDefaultSlot: true,
        stubs: { AddIcon: true, RemoveIcon: true, TInput: true, TInputNumber: true, TPopup: true },
      },
    });
    await nextTick();

    wrapper.getComponent(RemoveIcon).vm.$emit('click');
    expect(wrapper.emitted('change')).toEqual([[[second, third]]]);
    await wrapper.setProps({ shadow: [second, third] });
    await nextTick();

    const inputs = wrapper.findAllComponents(TInputNumber);
    expect(inputs.map((input) => input.props('modelValue'))).toEqual([0, 8, 10, 1, 0, 5, 5, -3]);
    expect(wrapper.getComponent(TInput).props('modelValue')).toBe('rgba(0, 0, 0, 0.06)');
    expect(wrapper.emitted('change')).toHaveLength(1);

    inputs[0].vm.$emit('update:modelValue', 4);
    await nextTick();
    const edited = '4px 8px 10px 1px rgba(0, 0, 0, 0.06)';
    expect(wrapper.emitted('change')).toEqual([[[second, third]], [[edited, third]]]);

    await wrapper.setProps({ shadow: [edited, third] });
    expect(wrapper.getComponent(TInputNumber).element).toBe(inputs[0].element);
    wrapper.unmount();
  });

  it('keeps a fractional edit on the same layer when adding and removing other layers', async () => {
    const base = '0 8px 10px 1px rgba(0, 0, 0, 0.06)';
    const wrapper = mount(ShadowLayer, {
      props: { shadow: [base, base] },
      global: {
        renderStubDefaultSlot: true,
        stubs: { AddIcon: true, RemoveIcon: true, TInput: true, TInputNumber: true, TPopup: true },
      },
    });
    await nextTick();

    const input = wrapper.findAllComponents(TInputNumber)[4];
    input.vm.$emit('update:modelValue', 1.5);
    await nextTick();
    const edited = '1.5px 8px 10px 1px rgba(0, 0, 0, 0.06)';
    await wrapper.setProps({ shadow: [base, edited] });
    wrapper.getComponent(AddIcon).vm.$emit('click');
    const added = wrapper.emitted<[string[]]>('change')![1][0];
    expect(added.slice(0, 2)).toEqual([base, edited]);
    expect(added).toHaveLength(3);
    await wrapper.setProps({ shadow: added });
    expect(wrapper.findAllComponents(TInputNumber)[4].element).toBe(input.element);

    wrapper.getComponent(RemoveIcon).vm.$emit('click');
    await wrapper.setProps({ shadow: added.slice(1) });
    const inputs = wrapper.findAllComponents(TInputNumber);
    expect(inputs[0].element).toBe(input.element);
    expect(inputs.slice(0, 4).map((field) => field.props('modelValue'))).toEqual([1.5, 8, 10, 1]);
    inputs[1].vm.$emit('update:modelValue', 9);
    await nextTick();
    expect(wrapper.emitted('change')?.[3]).toEqual([['1.5px 9px 10px 1px rgba(0, 0, 0, 0.06)', added[2]]]);
    wrapper.unmount();
  });
});
