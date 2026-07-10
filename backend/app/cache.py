"""
Simple in-memory and file-based cache for agent responses.
"""
import time
from typing import Optional, Any
import os

class ResponseCache:
    def __init__(self):
        self.cache = {}
        self.ttl = int(os.getenv("CACHE_TTL_SECONDS", "300"))

    def get(self, key: str) -> Optional[Any]:
        if key in self.cache:
            entry = self.cache[key]
            # Check expiration
            if time.time() - entry["timestamp"] < self.ttl:
                return entry["value"]
            else:
                del self.cache[key]
        return None

    def set(self, key: str, value: Any):
        self.cache[key] = {
            "value": value,
            "timestamp": time.time()
        }

    def clear(self):
        self.cache.clear()
