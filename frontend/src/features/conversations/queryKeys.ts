/** React Query keys. Invalidating `all` refreshes the list and every open conversation. */
export const conversationKeys = {
  all: ["conversations"] as const,
  list: ["conversations", "list"] as const,
  detail: (id: string) => ["conversations", "detail", id] as const,
  folders: ["folders"] as const,
};
