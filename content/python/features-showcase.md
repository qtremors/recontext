# Features Showcase

This is a test of the **Premium MDX Stack**.

## Smart Content Loading
If you are seeing this title as "Features Showcase", then the **Auto-Title** feature in `lib/content.ts` is working! (I didn't include frontmatter in this file).

## GitHub Flavored Markdown

| Feature | Support | Status |
| :--- | :---: | ---: |
| Tables | ✅ | Working |
| Alignment | ✅ | Center/Right |
| GFM | ✅ | Indexed |

~~Strikethrough~~ is also supported.

- [x] Task list item 1
- [ ] Task list item 2

## Syntax Highlighting (Cosmic)

```typescript title="lib/test.ts"
// This block should have line numbers and a copy button
function hello(name: string) {
    console.log(`Hello, ${name}!`);
    return true;
}
```

## Callouts

<Callout type="note" title="Note">
  This is a standard note with a blue accent.
</Callout>

<Callout type="warning" title="Warning">
  Watch out! This has a yellow accent.
</Callout>

<Callout type="danger" title="Danger Zone">
  Critical error or dangerous action here. Red accent.
</Callout>

<Callout type="tip" title="Pro Tip">
  This is a tip with a purple accent/lightning icon.
</Callout>

<Callout type="success" title="Success">
  Operation completed successfully. Green accent.
</Callout>

## Code Tabs

<CodeTabs labels={["npm", "yarn", "pnpm"]}>

```bash
npm install recontext
```

```bash
yarn add recontext
```

```bash
pnpm add recontext
```

</CodeTabs>
