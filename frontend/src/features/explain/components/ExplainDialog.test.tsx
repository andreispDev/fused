import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExplainDialog } from "./ExplainDialog";

const explainTerm = vi.hoisted(() => vi.fn());
vi.mock("../api", () => ({ explainTerm }));

function show(term: string | null) {
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <ExplainDialog term={term} context="I am a React JS developer." onClose={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe("ExplainDialog", () => {
  it("asks about the highlighted term with its sentence and shows the answer", async () => {
    explainTerm.mockResolvedValue("React JS is a tool for building web pages.");

    show("React JS");

    expect(
      await screen.findByText("React JS is a tool for building web pages."),
    ).toBeInTheDocument();
    expect(explainTerm).toHaveBeenCalledWith(
      "React JS",
      "I am a React JS developer.",
      expect.anything(),
    );
  });

  it("asks nothing while no term is chosen", () => {
    explainTerm.mockClear();
    show(null);
    expect(explainTerm).not.toHaveBeenCalled();
  });
});
