type Props = {
  title: string;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
};

/** One row in the sidebar: open on click, delete with ×. */
export function ConversationItem({ title, isActive, onSelect, onDelete }: Props) {
  const rowClasses = isActive
    ? "bg-indigo-50 text-indigo-900"
    : "text-slate-700 hover:bg-slate-100";
  return (
    <li className={`group flex items-center rounded-lg ${rowClasses}`}>
      <button
        type="button"
        onClick={onSelect}
        aria-current={isActive ? "page" : undefined}
        className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm"
        title={title}
      >
        {title}
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${title}`}
        className="mr-1 rounded px-2 py-1 text-slate-400 opacity-0 hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
      >
        ×
      </button>
    </li>
  );
}
