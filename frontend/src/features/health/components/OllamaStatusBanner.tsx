import { Banner } from "../../../shared/components/Banner";
import { useOllamaStatus } from "../hooks/useOllamaStatus";

/** Shows a warning only when Ollama or the backend is unreachable. */
export function OllamaStatusBanner() {
  const status = useOllamaStatus();

  if (status === "ollama-offline") {
    return (
      <Banner tone="warning">
        Ollama is not running. Open the Ollama app or run <code>ollama serve</code>. This message
        goes away once it is back.
      </Banner>
    );
  }
  if (status === "backend-offline") {
    return (
      <Banner tone="error">
        Can't reach the backend. Start it with{" "}
        <code>uvicorn app.main:app --reload --port 8000</code>.
      </Banner>
    );
  }
  return null;
}
