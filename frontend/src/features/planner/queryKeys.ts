export const plannerKeys = {
  all: ["planner"] as const,
  notes: (projectId: string) => ["planner", "notes", projectId] as const,
  tasks: (projectId: string) => ["planner", "tasks", projectId] as const,
  today: ["planner", "today"] as const,
};
