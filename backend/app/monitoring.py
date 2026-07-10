"""
Basic monitoring and metrics tracking for request rate and errors.
"""
import time
from typing import Dict, Any

class MetricsTracker:
    def __init__(self):
        self.total_requests = 0
        self.total_errors = 0
        self.total_latency_ms = 0.0
        self.cache_hits = 0
        self.total_input_tokens = 0
        self.total_output_tokens = 0

    def record_request(self, latency_ms: float, is_error: bool = False, cache_hit: bool = False, input_tokens: int = 0, output_tokens: int = 0):
        self.total_requests += 1
        if is_error:
            self.total_errors += 1
        self.total_latency_ms += latency_ms
        if cache_hit:
            self.cache_hits += 1
        self.total_input_tokens += input_tokens
        self.total_output_tokens += output_tokens

    def get_metrics(self) -> Dict[str, Any]:
        avg_latency = self.total_latency_ms / max(1, self.total_requests - self.cache_hits)
        error_rate = f"{(self.total_errors / max(1, self.total_requests)) * 100:.1f}%"
        cache_hit_rate = f"{(self.cache_hits / max(1, self.total_requests)) * 100:.1f}%"
        return {
            "total_requests": self.total_requests,
            "total_errors": self.total_errors,
            "error_rate": error_rate,
            "avg_latency_ms": avg_latency,
            "cache_hit_rate": cache_hit_rate,
            "total_input_tokens": self.total_input_tokens,
            "total_output_tokens": self.total_output_tokens,
        }

metrics_tracker = MetricsTracker()
