import io
import time

from contextlib import redirect_stdout
from unittest.mock import patch

from openai.resources.chat.completions import Completions


def measure_workflow(
    workflow,
    title,
    price,
    category
):
    metrics = {
        "success": False,
        "execution_time_seconds": 0,
        "api_calls": 0,
        "successful_api_calls": 0,
        "input_tokens": 0,
        "output_tokens": 0,
        "total_tokens": 0,
        "usage_missing_calls": 0,
        "cache_hit": False,
        "cache_miss": False,
        "validation_failures": 0,
        "generation_attempts": 0,
        "fallback_used": False,
        "ai_validation_passed": False,
        "word_count": 0,
        "word_count_compliant": False,
        "description": "",
        "market_data": None,
        "error": None,
    }

    original_create = Completions.create


    def tracked_create(client, *args, **kwargs):

        metrics["api_calls"] += 1

        response = original_create(
            client,
            *args,
            **kwargs
        )

        metrics["successful_api_calls"] += 1

        usage = getattr(response, "usage", None)

        if usage is not None:

            metrics["input_tokens"] += (
                usage.prompt_tokens or 0
            )

            metrics["output_tokens"] += (
                usage.completion_tokens or 0
            )

            metrics["total_tokens"] += (
                usage.total_tokens or 0
            )

        else:
            metrics["usage_missing_calls"] += 1

        return response

    log_buffer = io.StringIO()

    start_time = time.perf_counter()

    try:

        with patch.object(
            Completions,
            "create",
            new=tracked_create
        ):

            with redirect_stdout(log_buffer):

                result = workflow(
                    title=title,
                    price=price,
                    category=category
                )

        description = result.get("description", "")

        metrics["success"] = bool(description.strip())

        metrics["description"] = description

        metrics["market_data"] = result.get(
            "market_data"
        )

        metrics["word_count"] = len(
            description.split()
        )

        metrics["word_count_compliant"] = (
            40 <= metrics["word_count"] <= 60
        )

    except Exception as error:

        metrics["error"] = str(error)

    finally:

        metrics["execution_time_seconds"] = round(
            time.perf_counter() - start_time,
            4
        )


    logs = log_buffer.getvalue()

    metrics["cache_hit"] = (
        "AI STEP 1: Cache HIT" in logs
    )

    metrics["cache_miss"] = (
        "AI STEP 1: Cache MISS" in logs
    )

    metrics["validation_failures"] = logs.count(
        "AI STEP 2: Validation FAILED"
    )

    metrics["generation_attempts"] = logs.count(
        "AI STEP 2: Attempt "
    )


    if (
        metrics["generation_attempts"] == 0
        and "AI STEP 2: Generating description..." in logs
        and metrics["api_calls"] >= 2
    ):
        metrics["generation_attempts"] = 1

    metrics["fallback_used"] = (
        "AI STEP 2: Fallback validation PASSED" in logs
    )

    metrics["ai_validation_passed"] = (
        "AI STEP 2: Validation PASSED" in logs
    )

    metrics["logs"] = logs

    return metrics