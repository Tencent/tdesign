# CONTRIBUTING

**如果你想要新增特性或修复 Bug，建议阅读本文档，以便更好地理解代码的实现**

## 📁 目录结构

项目 UI 层由一个浮动入口 `dock` 和一个包含多个功能面板的侧边 `panel` 组成：

```mermaid
graph TB
  A[Generator] --> B[float-dock]
  A[Generator] --> C[panel-drawer]

  C[panel-drawer] --> D[color-panel]
  C[panel-drawer] --> E[font-panel]
  C[panel-drawer] --> F[shadow-panel]
  C[panel-drawer] --> G[radius-panel]
  C[panel-drawer] --> H[size-panel]

  classDef panelFill fill:#e6fffb,stroke:#13c2c2,stroke-width:2px;
  class D,E,F,G,H panelFill;
```

项目还包含两个文件夹：

```mermaid
graph TB
  A[styles] --> B["*.min.css 样式文件"]

  C[common] --> D[components 通用组件]
  C[common] --> E[i18n 国际化]
  C[common] --> F[theme 核心逻辑<br>（包括内置主题模板和颜色算法等实现）]
  C[common] --> G[utils 工具函数]

  classDef themeFill fill:#e6f7ff,stroke:#1890ff,stroke-width:2px;
  class F themeFill
```

`*.min.css` 文件来自 `tdesign-vue-next` 且经过二次压缩

- 额外添加了 `:host` 选择器，确保 Web Components 打包后样式正常
- 移除 `td-brand-color-x` 系列颜色 Token，使主题生成器能与外部主题色直接同步

## 🧚 交互逻辑

### 数据持久化

1. `custom-theme-options`：

| Key                           | 类型                       | 示例                  |
| ----------------------------- | -------------------------- | --------------------- |
| `theme`                       | 主题                       | `TCloud`              |
| `color`                       | 主题色                     | `#45C58B`             |
| `gray/success/warning/danger` | 功能色的品牌色             | `#2ba471`             |
| `font/radius/shadow`          | 预设步骤中的位置           | `1`                   |
| `line-height`                 | 固定或递增模式及其参数 | `plus_9` / `time_1.5` |
| `recommend`                   | 智能推荐                   | `true`                |
| `neutral`                     | 关联主题色                 | `true`                |

2. `custom-theme-tokens`：各种 `--td-*` token，主要来自用户手动修改单个变量的操作

### 执行流程

1. **初始化**：根据本地存储的 `theme`（或默认主题），进行 CSS 模板挂载

2. **配置恢复**：在面板挂载前恢复 `options` 中的预设及 `tokens` 中的单项修改。字号及其单项覆盖先于行高计算；其余单项 Token 覆盖优先于预设。恢复过程不写入或清除本地缓存。

3. **面板渲染**：各个 Panel 根据已恢复的 CSS 和 `options` 确定初始化数值。选项的程序同步只更新显示；只有用户操作才写入配置。

## 😈 开发规范

### 浏览器刷新回归

修改预设、单项 Token、派生值或配置恢复逻辑后，运行组件测试及真实浏览器回归：

```sh
pnpm --filter @tdesign/theme-generator test
pnpm --filter @tdesign/theme-generator exec playwright install chromium
pnpm --filter @tdesign/theme-generator test:browser
```

浏览器脚本使用新构建的生产产物和隔离存储，检查 Web、Mobile、Mini Program、Uni App 参数及浅色／深色配置。每个场景连续整页刷新两次，比较 Token、实际计算样式、下拉档位、滑块位置、预览和缓存，并通过真实面板操作验证手调匹配预设、重选当前行高、灰阶撤销及阴影小数回填。

Linux CI 可使用 `playwright install --with-deps chromium` 安装浏览器及系统依赖。已有 Chrome 时，也可设置 `PLAYWRIGHT_CHANNEL=chrome`。设备参数覆盖不代表原生小程序运行时测试。

修改主题生成器、锁文件或浏览器工作流的 PR，会自动触发 `Theme Generator Browser Regression` 检查。

### 代码规范

1. **常量管理**：使用 `UPPER_CASE` 命名方式，独立存放在 JS 文件中，与 Vue 逻辑分离

2. **全局状态管理**：避免通过 props 层层传递共享变量，优先使用 `inject`、`mixin` 或 `store` 等

3. **动态编码管理**：避免硬编码数值，特别是 Token 相关的映射，优先从 CSS 中获取配置

4. **组件导入**：TDesign 组件一律从无样式入口 `tdesign-vue-next/lib` 导入，例如：

   ```js
   import { Button as TButton } from 'tdesign-vue-next/lib';
   import ArrowIcon from 'tdesign-vue-next/lib/common-components/fake-arrow';
   ```

   **不要**使用裸导入 `tdesign-vue-next`。原因：本挂件以 Web Component 形式渲染，组件级 CSS 无法落到 shadowRoot 内，全量样式已通过 `?inline` 注入 shadowRoot（见 `src/wc-entry.js`）。裸导入会引入组件级 CSS 污染宿主页并造成重复打包。vite 不再通过 alias 重定向，所以源码中必须显式写全 `lib` 路径。
