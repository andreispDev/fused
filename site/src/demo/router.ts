// A tiny /api for the demo: the app's own fetch calls are answered here, inside the page.
export class DemoError extends Error {
  constructor(
    message: string,
    readonly status = 409,
  ) {
    super(message);
  }
}

export type ApiRequest = {
  params: string[];
  query: URLSearchParams;
  body: unknown;
  signal?: AbortSignal;
};
export type Route = {
  method: string;
  pattern: RegExp;
  handle: (request: ApiRequest) => unknown;
};

/** Describes one endpoint; ":id" in the path is passed on in `params`. */
export function route(
  method: string,
  path: string,
  handle: Route["handle"],
): Route {
  return {
    method,
    pattern: new RegExp(`^${path.replaceAll(":id", "([^/]+)")}$`),
    handle,
  };
}

/** An endpoint the demo leaves out, with the reason to show. */
export const off = (message: string) => () => {
  throw new DemoError(message);
};

export const wait = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const NOT_IN_DEMO =
  "This part is turned off in the demo. It works in the installed app.";
const JSON_TYPE = { "Content-Type": "application/json" };

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body ?? null), {
    status,
    headers: JSON_TYPE,
  });
}

async function answer(
  routes: Route[],
  method: string,
  url: URL,
  init?: RequestInit,
) {
  const path = url.pathname.slice("/api".length);
  const found = routes.find((r) => r.method === method && r.pattern.test(path));
  try {
    if (!found) throw new DemoError(NOT_IN_DEMO);
    const body: unknown =
      typeof init?.body === "string" ? JSON.parse(init.body) : null;
    const params = (found.pattern.exec(path) ?? [])
      .slice(1)
      .map(decodeURIComponent);
    const signal = init?.signal ?? undefined;
    const result = await found.handle({
      params,
      query: url.searchParams,
      body,
      signal,
    });
    return result instanceof Response ? result : reply(200, result);
  } catch (error) {
    if (!(error instanceof DemoError)) throw error;
    return reply(error.status, { error: "demo", message: error.message });
  }
}

/** Answers the app's /api calls from `routes`; every other request goes out as usual. */
export function installRoutes(routes: Route[]): void {
  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(
      input instanceof Request ? input.url : input,
      window.location.origin,
    );
    const isApi =
      url.origin === window.location.origin && url.pathname.startsWith("/api/");
    if (!isApi) return realFetch(input, init);
    return answer(routes, (init?.method ?? "GET").toUpperCase(), url, init);
  };
}
