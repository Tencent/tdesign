export const submodules = {
  'tdesign-vue': {
    title: '## Vue2 for Web 发布',
    changelogUrl: 'https://raw.githubusercontent.com/Tencent/tdesign-vue/refs/heads/main/CHANGELOG.md',
    tagPrefix: '',
    repo: 'Tencent/tdesign-vue',
  },
  'tdesign-vue-next': {
    title: '## Vue3 for Web 发布',
    changelogUrl:
      'https://raw.githubusercontent.com/Tencent/tdesign-vue-next/refs/heads/main/packages/tdesign-vue-next/CHANGELOG.md',
    tagPrefix: 'tdesign-vue-next@',
    repo: 'Tencent/tdesign-vue-next',
  },
  'tdesign-react': {
    title: '## React for Web 发布 ',
    changelogUrl:
      'https://raw.githubusercontent.com/Tencent/tdesign-react/refs/heads/main/packages/tdesign-react/CHANGELOG.md',
    tagPrefix: 'tdesign-react@',
    repo: 'Tencent/tdesign-react',
  },
  'tdesign-miniprogram': {
    title: '## Miniprogram for WeChat 发布',
    changelogUrl:
      'https://raw.githubusercontent.com/Tencent/tdesign-miniprogram/refs/heads/main/packages/tdesign-miniprogram/CHANGELOG.md',
    tagPrefix: 'tdesign-miniprogram@',
    repo: 'Tencent/tdesign-miniprogram',
  },
  'tdesign-mobile-vue': {
    title: '## Vue3 for Mobile 发布',
    changelogUrl:
      'https://raw.githubusercontent.com/Tencent/tdesign-vue-next/refs/heads/main/packages/tdesign-mobile-vue/CHANGELOG.md',
    tagPrefix: 'tdesign-mobile-vue@',
    repo: 'Tencent/tdesign-vue-next',
  },
  'tdesign-flutter': {
    title: '## Flutter for Mobile 发布',
    changelogUrl:
      'https://raw.githubusercontent.com/Tencent/tdesign-flutter/refs/heads/main/tdesign-component/CHANGELOG.md',
    tagPrefix: '',
    repo: 'Tencent/tdesign-flutter',
  },
  '@tdesign/uniapp': {
    title: '## Uniapp for Mobile 发布',
    changelogUrl:
      'https://raw.githubusercontent.com/Tencent/tdesign-miniprogram/refs/heads/main/packages/tdesign-uniapp/CHANGELOG.md',
    tagPrefix: '@tdesign/uniapp@',
    repo: 'Tencent/tdesign-miniprogram',
  },
  'tdesign-mobile-react': {
    title: '## React for Mobile 发布',
    changelogUrl:
      'https://raw.githubusercontent.com/Tencent/tdesign-react/refs/heads/main/packages/tdesign-mobile-react/CHANGELOG.md',
    tagPrefix: 'tdesign-mobile-react@',
    repo: 'Tencent/tdesign-react',
  },
  'tdesign-vue-starter': {
    title: '## Vue for Starter 发布 ',
    changelogUrl: 'https://raw.githubusercontent.com/Tencent/tdesign-vue-starter/refs/heads/main/CHANGELOG.md',
    tagPrefix: '',
    repo: 'Tencent/tdesign-vue-starter',
  },
  'tdesign-vue-next-starter': {
    title: '## Vue3 for Starter 发布 ',
    changelogUrl: 'https://raw.githubusercontent.com/Tencent/tdesign-vue-next-starter/refs/heads/main/CHANGELOG.md',
    tagPrefix: '',
    repo: 'Tencent/tdesign-vue-next-starter',
  },
  'tdesign-react-starter': {
    title: '## React for Starter 发布 ',
    changelogUrl: 'https://raw.githubusercontent.com/Tencent/tdesign-react-starter/refs/heads/main/CHANGELOG.md',
    tagPrefix: '',
    repo: 'Tencent/tdesign-react-starter',
  },
  '@tdesign-vue-next/chat': {
    title: '## Vue3 for AI Chat 发布',
    changelogUrl:
      'https://raw.githubusercontent.com/Tencent/tdesign-vue-next/refs/heads/main/packages/tdesign-vue-next-chat/CHANGELOG.md',
    tagPrefix: '@tdesign-vue-next/chat@',
    repo: 'Tencent/tdesign-vue-next',
  },
  '@tdesign-react/chat': {
    title: '## React for AI Chat 发布',
    changelogUrl:
      'https://raw.githubusercontent.com/Tencent/tdesign-react/refs/heads/main/packages/tdesign-react-aigc/CHANGELOG.md',
    tagPrefix: '@tdesign-react/chat@',
    repo: 'Tencent/tdesign-react',
  },
  '@tdesign/uniapp-chat': {
    title: '## Uniapp for AI Chat 发布',
    changelogUrl:
      'https://raw.githubusercontent.com/Tencent/tdesign-miniprogram/refs/heads/main/packages/tdesign-uniapp-chat/CHANGELOG.md',
    tagPrefix: '@tdesign/uniapp-chat@',
    repo: 'Tencent/tdesign-miniprogram',
  },
};

export type SubmoduleItem = keyof typeof submodules;

export const submodulesKeys: SubmoduleItem[] = [
  'tdesign-vue',
  'tdesign-vue-next',
  'tdesign-react',
  'tdesign-miniprogram',
  'tdesign-mobile-vue',
  'tdesign-mobile-react',
  'tdesign-flutter',
  '@tdesign/uniapp',
  'tdesign-vue-starter',
  'tdesign-vue-next-starter',
  'tdesign-react-starter',
  '@tdesign-vue-next/chat',
  '@tdesign-react/chat',
  '@tdesign/uniapp-chat',
];
