"""Why a turn ``/retry`` or a rewind cannot resend losslessly: a typed reason the surfaces translate."""

from __future__ import annotations

from typing import Literal

RetryRefusalReason = Literal["not_user_turn", "non_text", "media", "annotated", "text_missing", "empty"]

_RETRY_REFUSAL_TEXT: dict[RetryRefusalReason, str] = {
    "not_user_turn": "selected row is not a user-originated turn",
    "non_text": "retry does not support non-text content",
    "media": "retry does not support media or unknown content parts",
    "annotated": "retry cannot losslessly flatten annotated text parts",
    "text_missing": "retry text parts must contain text",
    "empty": "retry found no text to send",
}


class RetryRefused(ValueError):
    """A turn ``/retry`` or a rewind cannot resend losslessly. The message stays English (logs, error matching);
    surfaces show ``agent.turn_failure_copy.turn_refusal_text``, the reason's copy in the user's language."""

    def __init__(self, reason: RetryRefusalReason) -> None:
        self.reason: RetryRefusalReason = reason
        super().__init__(_RETRY_REFUSAL_TEXT[reason])
