"""Fixed values used across the app. Change them here, nowhere else."""

API_PREFIX = "/api"

# Document mode refusal (CLAUDE.md hard rule 2). Never write this string anywhere else.
NOT_IN_DOCUMENT = "This information is not in the document."

# Storage
SQLITE_FILENAME = "app.db"

# Conversations
DEFAULT_CONVERSATION_TITLE = "New chat"
MAX_TITLE_LENGTH = 60
MAX_CHAT_MESSAGE_CHARS = 20_000
TITLE_TEMPERATURE = 0.2
TITLE_MAX_TOKENS = 24  # a 2-6 word title; stops a chatty model from writing a paragraph
TITLE_SOURCE_MAX_CHARS = 500

# Ollama
OLLAMA_TAGS_PATH = "/api/tags"
OLLAMA_CHAT_PATH = "/api/chat"
OLLAMA_CONNECT_TIMEOUT_SECONDS = 5.0
# Long: on a CPU a model can take minutes before its first word, more if answers are queued.
OLLAMA_READ_TIMEOUT_SECONDS = 600.0
OLLAMA_HEALTH_TIMEOUT_SECONDS = 2.0
OLLAMA_KEEP_ALIVE_FOREVER = -1
OLLAMA_UNAVAILABLE_MESSAGE = "Ollama is not running. Start the Ollama app or run `ollama serve`."
OLLAMA_TIMEOUT_MESSAGE = (
    "The model took too long to answer. It may be busy with another answer, or too big "
    "for this computer. Try again, or pick a smaller model in Settings."
)

# Streaming
INTERNAL_ERROR_MESSAGE = "Something went wrong on the server. Please try again."
