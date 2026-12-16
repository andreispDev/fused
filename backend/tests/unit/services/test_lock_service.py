"""The lock closes by itself after a long idle time."""

from app.core.constants import AUTO_LOCK_SECONDS
from app.domain.security import WrappedKey
from app.providers.crypto.aes_crypto import AesGcmCrypto
from app.services.lock_service import LockService
from app.services.vault import Vault


class MemoryLockStore:
    def __init__(self) -> None:
        self.wrapped: WrappedKey | None = None

    def get(self) -> WrappedKey | None:
        return self.wrapped

    def save(self, wrapped: WrappedKey) -> None:
        self.wrapped = wrapped

    def clear(self) -> None:
        self.wrapped = None


class NoChatData:
    """Nothing to re-encrypt or wipe."""

    def reseal(self) -> None:
        return None

    async def wipe(self) -> None:
        return None


def test_auto_locks_after_idle_time() -> None:
    now = [0.0]
    crypto = AesGcmCrypto()
    service = LockService(
        MemoryLockStore(), crypto, Vault(crypto), NoChatData(), clock=lambda: now[0]
    )
    service.enable("2468")

    now[0] = AUTO_LOCK_SECONDS - 1
    assert service.is_locked() is False
    service.touch()
    now[0] += AUTO_LOCK_SECONDS + 1
    assert service.is_locked() is True


def test_wrapped_key_opens_only_with_its_pin() -> None:
    crypto = AesGcmCrypto()
    key = crypto.new_key()
    wrapped = crypto.wrap_key(key, "2468")

    assert crypto.unwrap_key(wrapped, "2468") == key
    assert crypto.unwrap_key(wrapped, "2469") is None
    assert crypto.decrypt(key, crypto.encrypt(key, "héllo")) == "héllo"
