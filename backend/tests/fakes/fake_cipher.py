"""A cipher that stores text as it is (implements Cipher), for repository tests."""


class PlainCipher:
    """No encryption: seal and open return the text unchanged."""

    def seal(self, text: str) -> str:
        """Unchanged."""
        return text

    def open(self, text: str) -> str:
        """Unchanged."""
        return text
