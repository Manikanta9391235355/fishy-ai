import math


def estimate_tokens(text: str) -> int:
    """
    Heuristic token count based on English words and character lengths.
    Approximately 4 characters per token on average.
    """
    if not text:
        return 0
    words = text.split()
    # Average of character heuristic and word heuristic
    char_est = math.ceil(len(text) / 4.0)
    word_est = math.ceil(len(words) * 1.33)
    return max(1, math.ceil((char_est + word_est) / 2.0))


def record_usage(
    usage_target: dict | None,
    provider_usage: any,
    prompt_fallback: str,
    output_fallback: str,
) -> None:
    """
    Populate usage_target dictionary with real provider token counts if available,
    or locally estimated counts if unavailable.
    """
    if usage_target is None:
        return

    in_tokens = getattr(provider_usage, "prompt_tokens", None)
    out_tokens = getattr(provider_usage, "completion_tokens", None)

    if in_tokens is None and isinstance(provider_usage, dict):
        in_tokens = provider_usage.get("prompt_tokens")
        out_tokens = provider_usage.get("completion_tokens")

    if in_tokens is not None and out_tokens is not None:
        usage_target["input_tokens"] = int(in_tokens)
        usage_target["output_tokens"] = int(out_tokens)
        usage_target["estimated"] = False
    else:
        usage_target["input_tokens"] = estimate_tokens(prompt_fallback)
        usage_target["output_tokens"] = estimate_tokens(output_fallback)
        usage_target["estimated"] = True
