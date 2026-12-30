# @tdesign/cli

将 TDesign Vue 或 React 组件源码复制到项目中。需要 Node.js 22+、TypeScript 和已配置的 Tailwind CSS v4 编译插件。

## 使用

在组件包和 CLI 发布后，从项目根目录运行以下命令。

```bash
npx @tdesign/cli init
npx @tdesign/cli list
npx @tdesign/cli add button tag --dry-run
npx @tdesign/cli add button tag
```

首次 `add` 也会初始化。CLI 从 package.json 的 dependencies 和 devDependencies 检测框架。
两种框架同时存在或均未声明时，用 `--framework vue` 或 `--framework react` 指定。
默认通过系统 npm 和 tar 下载、解包 `@tdesign/vue` 或 `@tdesign/react`，沿用项目的 npm 镜像和缓存。
初次使用默认下载 latest，支持 `--tag 1.0.0-alpha.0` 指定版本或 npm 标签。

初始化后，项目根目录的 `tdesign.json` 记录框架、实际组件包版本及源码目录。
后续命令复用该版本，显式指定 `--tag` 可切换版本。初始化时可用 `--path` 自定义目录。

```json
{
  "framework": "vue",
  "version": "1.0.0-alpha.0",
  "path": "src/tdesign"
}
```

在应用入口引入一次 `./tdesign/style.css`，按需从 `./tdesign/components/button` 导入组件。
已有 Tailwind 入口时，可将生成的 preset 导入和 `@source` 规则合并到入口，并调整扫描路径。
CLI 保留已有的 style.css，不修改应用入口或构建插件。

- `add button` 递归解析组件和共享模块。可指定多个名称或使用 `add --all`。
- `-c, --cwd <dir>` 指定项目目录。
- `--dry-run` 只预览项目变更。`--no-install` 写入源码并打印缺失依赖安装命令。两个选项仍会读取组件包。
- 默认检测 packageManager 或锁文件，使用 pnpm、yarn、bun 或 npm 安装缺失的依赖，保留已声明的版本。
- 相同文件会跳过。内容冲突时在安装和写入前停止。`-o, --overwrite` 会覆盖所选组件及传递依赖中有差异的源码。

## 本地开发

从主仓库根目录执行。使用 `--source` 指向已构建的本地 dist 目录可跳过下载，路径相对于命令执行目录。

```bash
pnpm build:cli
pnpm -C packages/cli test
node packages/cli/dist/index.js list -f vue --source /path/to/atomic/dist
node packages/cli/dist/index.js add button -c /path/to/app --source /path/to/atomic/dist --no-install
pnpm -C packages/cli pack
```

组件库负责生成 dist/registry.json 和 dist/source。清单声明 version、styles 及 items。
每项包含 name、type（component 或 shared）、files（相对 source 的路径）、
dependencies（带版本的 npm 依赖）和 registryDependencies（其他条目名称）。
CLI 构建和测试均独立于组件仓库。接入新版本时需确保组件发布包包含这两项产物。

## 可选的组件使用统计

默认关闭。设置环境变量 `TDESIGN_CLI_CLS_TOPIC_ID` 为已开通匿名上传的腾讯云 CLS 广州地域日志主题 ID 后启用。
单次命令可用 `--no-telemetry` 关闭，也可设置 `DO_NOT_TRACK=1` 禁用。请勿将密钥或 Token 填入主题 ID。

每次从 npm 读取组件包并成功写入显式选择的组件时，发送一条 `component_add` 事件
（`d=tdesign-cli`）。事件统计组件源码写入，包含覆盖更新和 npm 缓存命中。
`--no-install` 仍写入源码，因此计入。仅因依赖关系引入的组件和共享模块不计入。
`--all` 会记录实际变更的组件，并标记 `all` 为 true。
预览、本地 `--source`、无变更、命令失败、`list` 和 `init` 均不上报。

例如执行 `tdesign add button` 时，事件值 `ev` 的格式如下。

```json
{
  "framework": "vue",
  "cliVersion": "1.0.0-alpha.0",
  "packageVersion": "1.0.0-alpha.0",
  "components": ["button"],
  "all": false
}
```

事件不包含项目名称、路径、源码、完整命令行或用户标识。上报超时为 800 毫秒，失败不重试，不影响命令结果。
