"""Fixed values used across the app. Change them here, nowhere else."""

API_PREFIX = "/api"

# Document mode refusal (CLAUDE.md hard rule 2). Never write this string anywhere else.
NOT_IN_DOCUMENT = "This information is not in the document."

# Ollama
OLLAMA_TAGS_PATH = "/api/tags"
OLLAMA_TIMEOUT_SECONDS = 120.0
OLLAMA_HEALTH_TIMEOUT_SECONDS = 2.0
OLLAMA_UNAVAILABLE_MESSAGE = "Ollama is not running. Start the Ollama app or run `ollama serve`."
