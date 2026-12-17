import { AbsoluteFill } from "remotion";
import { theme } from "../theme";

/** The paper the window sits on: warm grey with a faint light from above. */
export function Ground({ dark = false }: { dark?: boolean }) {
  return (
    <AbsoluteFill
      style={{
        background: dark
          ? `radial-gradient(120% 90% at 50% 0%, #1d1d20 0%, ${theme.night} 70%)`
          : `radial-gradient(120% 90% at 50% 0%, #ffffff 0%, ${theme.paper} 62%, #e9e9e6 100%)`,
      }}
    />
  );
}
