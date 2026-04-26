"""Simple in-memory rate limiter for auth endpoints."""

import time
from collections import defaultdict


class InMemoryRateLimiter:
    """Token-bucket-style rate limiter keyed by identifier (e.g., IP address)."""

    def __init__(self):
        # key -> list of timestamps
        self._attempts: dict[str, list[float]] = defaultdict(list)

    def _clean(self, key: str, window_seconds: float) -> None:
        """Remove timestamps outside the window."""
        cutoff = time.monotonic() - window_seconds
        self._attempts[key] = [
            t for t in self._attempts[key] if t > cutoff
        ]

    def is_rate_limited(self, key: str, max_attempts: int, window_seconds: float) -> bool:
        """Check if a key has exceeded the rate limit.

        Returns True if the request should be BLOCKED.
        """
        self._clean(key, window_seconds)
        if len(self._attempts[key]) >= max_attempts:
            return True
        self._attempts[key].append(time.monotonic())
        return False


# Singleton instances
login_limiter = InMemoryRateLimiter()
register_limiter = InMemoryRateLimiter()
