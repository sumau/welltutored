// How every field looks, on public pages and in the Workspace; each adds its
// own size. It is a string, not a component, so a public page can use it
// without downloading tailwind-merge, which `cn` needs.
export const fieldStyles =
  'rounded-[10px] border border-input bg-card px-3.5 text-base transition-colors placeholder:text-muted-foreground outline-none focus:border-foreground';
