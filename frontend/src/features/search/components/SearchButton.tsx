import { Search } from "lucide-react";
import { useEffect } from "react";
import { IconButton } from "../../../shared/components/IconButton";
import { useSearchDialog } from "../searchDialogStore";

/** Opens search (also with Ctrl+K / Cmd+K from anywhere). */
export function SearchButton() {
  const open = useSearchDialog((state) => state.open);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return <IconButton icon={Search} label="Search chats (Ctrl+K)" onClick={open} />;
}
