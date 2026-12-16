import { CloseButton, Dialog as UiDialog, Portal } from "@chakra-ui/react";
import { useRef, type ReactNode } from "react";

type Props = {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  /** "wide" for forms; "window" for a big two-column window (Settings). */
  size?: "default" | "wide" | "window";
};

const SIZES = { default: "md", wide: "xl", window: "xl" } as const;

/** A Saas UI modal: scales in and out; closes with Esc, the × button or a click outside. */
export function Dialog({ title, isOpen, onClose, children, size = "default" }: Props) {
  const contentRef = useRef<HTMLDivElement>(null);
  const isWindow = size === "window";
  return (
    <UiDialog.Root
      open={isOpen}
      onOpenChange={(event) => !event.open && onClose()}
      size={SIZES[size]}
      placement="center"
      motionPreset="scale"
      scrollBehavior="inside"
      // Focus a control named with data-initial-focus (e.g. Cancel), else the window itself,
      // so opening a dialog does not draw a focus ring on its first control.
      initialFocusEl={() =>
        contentRef.current?.querySelector<HTMLElement>("[data-initial-focus]") ?? contentRef.current
      }
    >
      <Portal>
        <UiDialog.Backdrop backdropFilter="blur(2px)" />
        <UiDialog.Positioner>
          <UiDialog.Content
            ref={contentRef}
            rounded="2xl"
            maxW={isWindow ? "4xl" : undefined}
            h={isWindow ? "min(42rem, calc(100dvh - 2rem))" : undefined}
            bg={isWindow ? "bg.surface" : "bg.panel"}
          >
            <UiDialog.Header borderBottomWidth={isWindow ? "1px" : 0} py={isWindow ? 3 : undefined}>
              <UiDialog.Title fontSize="md">{title}</UiDialog.Title>
            </UiDialog.Header>
            <UiDialog.Body
              p={isWindow ? 0 : undefined}
              display={isWindow ? "flex" : undefined}
              flexDirection="column"
            >
              {children}
            </UiDialog.Body>
            <UiDialog.CloseTrigger asChild>
              <CloseButton size="xs" aria-label="Close" color="fg.subtle" />
            </UiDialog.CloseTrigger>
          </UiDialog.Content>
        </UiDialog.Positioner>
      </Portal>
    </UiDialog.Root>
  );
}
