"""Records the replies of a real provider as fixtures, to replay them later (US-6.3 AC-10).

`RecordingProvider` wraps the provider of an evaluation run. Each request is keyed like a
FixtureProvider request (fixture_key), and the replies its attempts got are written to
`<directory>/<agent>/<key>.json` in the fixture format, so `FixtureProvider(directory)` replays the
run: same prompts in, same recorded replies out, no network. A call that failed (ProviderCallError:
a 429, a 5xx left after the SDK retries) is recorded too, so its replay fails the same way. A
replay of a request the run never made raises FixtureMissingError, as a missing fixture does
anywhere else.

A request identical to an earlier one of the run (two candidates with the same CV, two answers
with the same text) is not sent again: it gets the earlier replies with zero usage, as a replay
keyed by the request will give them. So the live metrics and the replayed ones are the same (a
replay counts the tokens of such a repeat again).

Only the evaluation runner uses it. The worker never records: replies of real calls hold CV text,
which the llm-logs bucket (SSE-S3) already keeps under its own rules.
"""

import json
from collections.abc import Sequence
from pathlib import Path
from typing import Any

from app.llm.providers import LLMProvider
from app.llm.providers.fixture_provider import (
    KEY_FIELDS,
    fixture_key,
    fixture_params,
    served_reply,
)
from app.llm.types import Document, LLMRequest, Provider, ProviderCallError, ProviderResponse, Usage

PROVIDER_PARAMS = "provider_params"
"""Where the wrapped provider's own parameters travel inside the recording parameters."""


class RecordingProvider:
    def __init__(self, inner: LLMProvider, directory: Path) -> None:
        self._inner = inner
        self._dir = directory
        self.name: Provider = inner.name
        self.model = inner.model
        self._recorded: dict[str, list[dict[str, Any]]] = {}
        self._served: dict[str, int] = {}
        """Replies already served to the current generate call of each recorded request."""

    def build_params(self, request: LLMRequest) -> dict[str, Any]:
        params = fixture_params(request)
        # One generate call builds its parameters once: its attempts read the replies in order
        # from the first, as FixtureProvider restarts its sequence.
        key = fixture_key(params)
        self._recorded.setdefault(key, [])
        self._served[key] = 0
        return {**params, PROVIDER_PARAMS: self._inner.build_params(request)}

    async def send(
        self, params: dict[str, Any], documents: Sequence[Document] = ()
    ) -> ProviderResponse:
        key_params = {name: value for name, value in params.items() if name != PROVIDER_PARAMS}
        key = fixture_key(key_params)
        replies = self._recorded.setdefault(key, [])
        served = self._served.get(key, 0)
        self._served[key] = served + 1
        if served < len(replies):
            # An identical request earlier in the run: its reply again, nothing paid for.
            return served_reply(replies[served]).model_copy(update={"usage": Usage()})
        try:
            response = await self._inner.send(params[PROVIDER_PARAMS], documents)
        except ProviderCallError as error:
            failed = {"message": str(error), "retryable": error.retryable, "status": error.status}
            replies.append({"error": failed})
            self._write(key_params, key, replies)
            raise
        # The raw SDK reply is for the llm-logs file only; a replay needs the normalised fields.
        replies.append(response.model_copy(update={"raw_response": {}}).model_dump(mode="json"))
        self._write(key_params, key, replies)
        return response

    def _write(self, key_params: dict[str, Any], key: str, replies: list[dict[str, Any]]) -> None:
        path = self._dir / key_params["agent"] / f"{key}.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        request = {name: key_params[name] for name in KEY_FIELDS if name in key_params}
        path.write_text(
            json.dumps({"request": request, "responses": replies}, ensure_ascii=False, indent=1),
            encoding="utf-8",
            newline="\n",
        )
