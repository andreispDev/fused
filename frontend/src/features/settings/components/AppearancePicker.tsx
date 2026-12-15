import { Monitor, Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { SegmentedControl } from "../../../shared/components/SegmentedControl";
import type { ColorScheme } from "../colorScheme";
import { useColorScheme } from "../hooks/useColorScheme";

const ICON = "size-3.5";
const OPTIONS: { value: ColorScheme; label: string; icon: ReactNode }[] = [
  { value: "system", label: "System", icon: <Monitor className={ICON} aria-hidden="true" /> },
  { value: "light", label: "Light", icon: <Sun className={ICON} aria-hidden="true" /> },
  { value: "dark", label: "Dark", icon: <Moon className={ICON} aria-hidden="true" /> },
];

/** Light, dark, or follow the computer's setting. */
export function AppearancePicker() {
  const { scheme, choose } = useColorScheme();
  return <SegmentedControl label="Theme" value={scheme} options={OPTIONS} onChange={choose} />;
}
