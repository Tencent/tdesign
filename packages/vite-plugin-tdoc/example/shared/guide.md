---
title: Plugin Playground
description: A demo document rendered by @tdesign/vite-plugin-tdoc
---

[[toc]]

## Introduction :sparkles:

This page is transformed from **Markdown** at build time. Edit `guide.md` and the dev server will hot-reload it.

Features on this page:

- Header anchors with hidden permalinks
- A table of contents via `[[toc]]`
- Emoji shortcodes like `:smile:`
- Custom containers
- Inline brace literals and API tables kept verbatim

## Custom containers

::: tip
This is a **tip** container.
:::

::: warning
Watch out! This is a warning container.
:::

## Code highlighting

```js {2}
export function greet(name) {
  const message = `Hello, ${name}!`;
  return message;
}
```

```ts
interface User {
  name: string;
}
```

## Links

- [TDesign](https://tdesign.tencent.com/)
- [Vite](https://vite.dev/)

## Inline data in text

Config objects written in prose stay verbatim, such as `{ a: 1 }`, `{ 0: 8, 640: 12, 1024: 16 }`, and nested `{ a: { b: 2 }, c: 3 }`.

Attributes still work — this paragraph gets a class and a colon-valued style: {.demo-attrs style="color:red"}

The next heading gets an id: {#demo-heading}

API tables render brace types and escaped pipes correctly too:

### Props

| name      | type            | default | description                                                                    | required |
| --------- | --------------- | ------- | ------------------------------------------------------------------------------ | -------- |
| className | String          | -       | className of component                                                         | N        |
| column    | Number / Object | 2       | Columns (e.g. `{ 0: 2, 640: 3, 1024: 4 }`), `number \| Record<number, number>` | N        |
| gap       | Number / Object | 0       | Gap (e.g. `{ 0: 8, 640: 12, 1024: 16 }`), `number \| Record<number, number>`   | N        |

## A second heading

More content to show that the table of contents contains multiple entries.

## Inline code inside HTML blocks

<div class="tip">
If a package like `tdesign-icons-vue-next` does not render, check its version. See the [icon repository](https://github.com/Tencent/tdesign-icons) for details.
</div>

The text above is written inside a `<div>` in Markdown. Before the fix, the backticks and link
syntax were rendered literally in Vue (see [issue #2](https://github.com/honkinglin/vite-plugin-tdoc/issues/2)).
