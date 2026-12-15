"""One place to set up logging for the whole backend."""

import logging

LOG_FORMAT = "%(asctime)s %(levelname)s %(name)s: %(message)s"


def configure_logging(level: str) -> None:
    """Send logs to the console at the given level (e.g. "INFO")."""
    logging.basicConfig(level=level.upper(), format=LOG_FORMAT)
