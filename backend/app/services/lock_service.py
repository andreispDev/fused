"""The PIN lock: on/off (encrypting chats), unlock, lock, change PIN, reset, slow guessing."""

from collections.abc import Callable
from time import monotonic

from app.core.constants import AUTO_LOCK_SECONDS, MAX_PIN_ATTEMPTS, PIN_LOCKOUT_SECONDS
from app.core.errors import LockStateConflict, TooManyPinAttempts, WrongPin
from app.domain.interfaces import Crypto, LockStore, ProtectedData
from app.domain.security import WrappedKey
from app.schemas.lock import LockStatusOut
from app.services.vault import Vault


class LockService:
    """While the lock is on, chats are encrypted and readable only with the key in the vault."""

    def __init__(
        self,
        store: LockStore,
        crypto: Crypto,
        vault: Vault,
        data: ProtectedData,
        clock: Callable[[], float] = monotonic,
    ) -> None:
        self._store = store
        self._crypto = crypto
        self._vault = vault
        self._data = data
        self._clock = clock
        vault.require_encryption(store.get() is not None)
        self._last_activity = clock()
        self._failures = 0
        self._blocked_until = 0.0

    def status(self) -> LockStatusOut:
        """On or off, locked or not."""
        return LockStatusOut(enabled=self._store.get() is not None, locked=self.is_locked())

    def is_locked(self) -> bool:
        """True when the lock is on and the app isn't unlocked (or has been idle too long)."""
        if self._vault.is_open and self._clock() - self._last_activity > AUTO_LOCK_SECONDS:
            self._vault.close()
        return self._store.get() is not None and not self._vault.is_open

    def touch(self) -> None:
        """Note activity, which pushes the auto-lock back."""
        self._last_activity = self._clock()

    def enable(self, pin: str) -> None:
        """Turn the lock on with a new data key and encrypt every chat; stays unlocked."""
        if self._store.get() is not None:
            raise LockStateConflict("The lock is already on.")
        key = self._crypto.new_key()
        self._store.save(self._crypto.wrap_key(key, pin))  # first, so the key is never lost
        self._vault.open_with(key)
        self._vault.require_encryption(True)
        self._data.reseal()
        self.touch()

    def unlock(self, pin: str) -> None:
        """Open the vault with the PIN."""
        self._vault.open_with(self._key_for(pin))
        self.touch()

    def lock(self) -> None:
        """Lock now."""
        self._vault.close()

    def change_pin(self, old_pin: str, new_pin: str) -> None:
        """Wrap the same data key with the new PIN (nothing needs re-encrypting)."""
        self._store.save(self._crypto.wrap_key(self._key_for(old_pin), new_pin))

    def disable(self, pin: str) -> None:
        """Turn the lock off and decrypt every chat (the PIN is needed)."""
        self._vault.open_with(self._key_for(pin))
        self._vault.require_encryption(False)
        self._data.reseal()
        self._store.clear()
        self._vault.close()

    async def reset(self) -> None:
        """Forgot the PIN: delete every chat (it can't be decrypted) and turn the lock off."""
        self._wrapped()  # LockStateConflict if the lock is off
        self._vault.close()
        self._vault.forget_unreadable()
        self._vault.require_encryption(False)
        await self._data.wipe()
        self._store.clear()
        self._failures, self._blocked_until = 0, 0.0

    def _key_for(self, pin: str) -> bytes:
        """The data key if the PIN is right; WrongPin or TooManyPinAttempts otherwise."""
        wrapped = self._wrapped()
        now = self._clock()
        if now < self._blocked_until:
            raise TooManyPinAttempts(int(self._blocked_until - now) + 1)
        key = self._crypto.unwrap_key(wrapped, pin)
        if key is None:
            self._count_failure(now)
            raise WrongPin()
        self._failures = 0
        return key

    def _count_failure(self, now: float) -> None:
        self._failures += 1
        if self._failures >= MAX_PIN_ATTEMPTS:
            self._failures = 0
            self._blocked_until = now + PIN_LOCKOUT_SECONDS

    def _wrapped(self) -> WrappedKey:
        wrapped = self._store.get()
        if wrapped is None:
            raise LockStateConflict("The lock is off.")
        return wrapped
