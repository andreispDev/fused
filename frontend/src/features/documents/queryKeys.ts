export const documentKeys = {
  letters: ["documents", "letters"] as const,
  templates: ["documents", "templates"] as const,
  templateText: (id: string) => ["documents", "templates", id, "text"] as const,
};
