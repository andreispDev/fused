// Class lists shared by several features, so their rows and toolbars line up exactly.

/** A pane's top bar: the same height and divider in the sidebar, the chat and the grammar pane. */
export const toolbarClass = "flex h-12 shrink-0 items-center gap-2 border-b border-border px-4";

/** A sidebar row (a chat, a folder, Dashboard, Settings): one height, one inset. */
export const navRowClass =
  "flex h-8 min-w-0 items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";
