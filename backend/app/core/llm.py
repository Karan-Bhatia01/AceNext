import json
import logging

import groq
from pydantic import BaseModel, ValidationError

from app.admin.monitor import record
from app.core.config import get_settings

client = groq.AsyncGroq(api_key=get_settings().groq_api_key)
log = logging.getLogger(__name__)


class LLMError(Exception):
    """The AI call failed or kept replying in the wrong shape."""


async def ask_for_json[T: BaseModel](system: str, user: str, schema: type[T], model: str | None = None) -> T:
    """Ask the model for JSON matching `schema`. If the reply doesn't fit, ask once more."""
    instructions = f"{system}\n\nReply with only JSON matching this schema:\n"
    instructions += json.dumps(schema.model_json_schema())
    messages = [
        {"role": "system", "content": instructions},
        {"role": "user", "content": user},
    ]

    for _attempt in range(2):
        try:
            response = await client.chat.completions.create(
                model=model or get_settings().groq_model,
                messages=messages,
                response_format={"type": "json_object"},
                temperature=0,
            )
        except groq.APIError as exc:
            log.warning("Groq call failed: %s", exc)  # e.g. 429 rate limit, 401 bad key
            raise LLMError("The AI service is unavailable right now.") from exc

        if response.usage:
            record("Groq / " + (model or get_settings().groq_model), "tokens", response.usage.total_tokens)
        reply = response.choices[0].message.content or ""
        try:
            return schema.model_validate_json(reply)
        except ValidationError as exc:
            messages.append({"role": "assistant", "content": reply})
            messages.append(
                {"role": "user", "content": f"That JSON didn't match the schema: {exc}. Try again."}
            )

    log.warning("Groq reply didn't match %s twice", schema.__name__)
    raise LLMError("The AI reply didn't match the expected format.")
