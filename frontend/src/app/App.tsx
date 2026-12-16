import { LockGate } from "../features/lock";
import { AppShell } from "../layout/AppShell";
import { AppProviders } from "./providers";

/** Root component: providers around the app layout. */
export function App() {
  return (
    <AppProviders>
      <LockGate>
        <AppShell />
      </LockGate>
    </AppProviders>
  );
}
