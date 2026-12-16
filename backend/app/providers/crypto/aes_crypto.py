"""AES-256-GCM encryption, with the data key wrapped by a key made from the PIN (scrypt)."""

import base64
import hashlib
import os

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from app.core.constants import (
    KEY_BYTES,
    NONCE_BYTES,
    SALT_BYTES,
    SCRYPT_MAX_MEMORY,
    SCRYPT_N,
    SCRYPT_P,
    SCRYPT_R,
)
from app.core.errors import DecryptionFailed
from app.domain.security import WrappedKey


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def _unb64(text: str) -> bytes:
    return base64.b64decode(text.encode("ascii"))


def _pin_key(pin: str, salt: bytes) -> bytes:
    """A key made from the PIN; slow on purpose so guessing all PINs takes a long time."""
    return hashlib.scrypt(
        pin.encode(), salt=salt, n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P,
        maxmem=SCRYPT_MAX_MEMORY, dklen=KEY_BYTES,
    )  # fmt: skip


def _seal(key: bytes, data: bytes) -> bytes:
    nonce = os.urandom(NONCE_BYTES)
    return nonce + AESGCM(key).encrypt(nonce, data, None)


def _unseal(key: bytes, sealed: bytes) -> bytes:
    """Raises InvalidTag if the key is wrong or the data was changed."""
    return AESGCM(key).decrypt(sealed[:NONCE_BYTES], sealed[NONCE_BYTES:], None)


class AesGcmCrypto:
    """Implements Crypto. A wrong PIN fails AES-GCM's check, so no PIN hash is stored."""

    def new_key(self) -> bytes:
        """A random 256-bit data key."""
        return AESGCM.generate_key(bit_length=KEY_BYTES * 8)

    def wrap_key(self, key: bytes, pin: str) -> WrappedKey:
        """The data key encrypted with a key made from the PIN and a fresh salt."""
        salt = os.urandom(SALT_BYTES)
        return WrappedKey(salt=_b64(salt), blob=_b64(_seal(_pin_key(pin, salt), key)))

    def unwrap_key(self, wrapped: WrappedKey, pin: str) -> bytes | None:
        """The data key, or None if the PIN is wrong."""
        try:
            return _unseal(_pin_key(pin, _unb64(wrapped.salt)), _unb64(wrapped.blob))
        except InvalidTag:
            return None

    def encrypt(self, key: bytes, text: str) -> str:
        """Text in, base64 (nonce + ciphertext + tag) out."""
        return _b64(_seal(key, text.encode()))

    def decrypt(self, key: bytes, token: str) -> str:
        """The reverse of encrypt. DecryptionFailed if the key is wrong or the data was changed."""
        try:
            return _unseal(key, _unb64(token)).decode()
        except (InvalidTag, ValueError) as exc:
            raise DecryptionFailed() from exc
