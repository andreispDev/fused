import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { lockKeys } from "../features/lock";
import { UiProvider } from "../shared/components/setup/provider/provider";
import { ApiError } from "../shared/lib/http";

type Props = { children: ReactNode };

const MAX_RETRIES = 2;

/** Retry network hiccups, but not answers like 404 or 422: asking again won't change them. */
function shouldRetry(failureCount: number, error: Error): boolean {
  const isClientError = error instanceof ApiError && error.status >= 400 && error.status < 500;
  return !isClientError && failureCount < MAX_RETRIES;
}

function createQueryClient() {
  // Any "app locked" answer (e.g. after the idle auto-lock) brings up the lock screen at once.
  const onError = (error: Error) => {
    if (error instanceof ApiError && error.code === "app_locked") {
      void client.invalidateQueries({ queryKey: lockKeys.status });
    }
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: { queries: { retry: shouldRetry } },
  });
  return client;
}

/** App-wide context providers (UI theme, server-state cache). */
export function AppProviders({ children }: Props) {
  const [queryClient] = useState(createQueryClient);
  return (
    <UiProvider>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </UiProvider>
  );
}
