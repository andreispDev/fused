// The app's radix-ui, except that portals open inside the filmed window instead of <body>.
import { createContext, useContext, type ComponentProps } from "react";
import { Dialog as RealDialog, DropdownMenu as RealMenu } from "radix-ui-real";

export * from "radix-ui-real";

/** The element inside the filmed window that dialogs and menus render into. */
export const PortalTarget = createContext<HTMLElement | null>(null);

function DialogPortal(props: ComponentProps<typeof RealDialog.Portal>) {
  const container = useContext(PortalTarget);
  return <RealDialog.Portal {...props} container={container ?? undefined} />;
}

function MenuPortal(props: ComponentProps<typeof RealMenu.Portal>) {
  const container = useContext(PortalTarget);
  return <RealMenu.Portal {...props} container={container ?? undefined} />;
}

export const Dialog = { ...RealDialog, Portal: DialogPortal };
export const DropdownMenu = { ...RealMenu, Portal: MenuPortal };
