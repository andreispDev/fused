"""The PIN lock: turn it on or off, unlock, lock, change the PIN, slow down guessing."""

from collections.abc import Callable
from time import monotonic

from app.core.constants import AUTO_LOCK_SECONDS, MAX_PIN_ATTEMPTS, PIN_LOCKOUT_SECONDS
from app.core.errors import LockStateConflict, TooManyPinAttempts, WrongPin
from app.domain.interfaces import Crypto, LockStore
from app.domain.security import WrappedKey
from app.schemas.lock import LockStatusOut
from app.services.vault import Vault


class LockService:
    """While the lock is on, the app is usable only with the data key in the vault."""

    def __init__(
        self, store: LockStore, crypto: Crypto, vault: Vault, clock: Callable[[], float] = monotonic
    ) -> None:
        self._store = store
        self._crypto = crypto
        self._vault = vault
        self._clock = clock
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
        """Turn the lock on with a new data key; the app stays unlocked."""
        if self._store.get() is not None:
            raise LockStateConflict("The lock is already on.")
        key = self._crypto.new_key()
        self._store.save(self._crypto.wrap_key(key, pin))
        self._vault.open_with(key)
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
        """Turn the lock off (the PIN is needed)."""
        self._key_for(pin)
        self._store.clear()
        self._vault.close()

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
