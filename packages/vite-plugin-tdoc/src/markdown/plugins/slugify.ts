// string.js 的 slugify 会丢弃非 ASCII 字符，因此这里自定义实现
import { remove as removeDiacritics } from 'diacritics';

// eslint-disable-next-line no-control-regex
const rControl = /[\u0000-\u001f]/g;
const rSpecial = /[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'<>,.?/]+/g;

export const slugify = (str: string): string =>
  removeDiacritics(str)
    // 移除控制字符
    .replace(rControl, '')
    // 替换特殊字符
    .replace(rSpecial, '-')
    // 合并连续分隔符
    .replace(/\-{2,}/g, '-')
    // 移除首尾分隔符
    .replace(/^\-+|\-+$/g, '')
    // 保证不以数字开头（#121）
    .replace(/^(\d)/, '_$1')
    // 转为小写
    .toLowerCase();
