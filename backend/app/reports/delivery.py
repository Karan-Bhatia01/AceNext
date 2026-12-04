"""Turns the per-answer measurements into a delivery summary with plain tips. Pure code, no AI."""

# Guide values used for tips. Common rules of thumb for interviews, presented as guides.
COMFORTABLE_PACE = (120, 160)  # words a minute
FILLERS_PER_100_WORDS = 3
SLOW_START_SECONDS = 5
LONG_PAUSES = 3
FACING_SCREEN = 0.6
IN_FRAME = 0.8
MIN_WORDS_FOR_PACE = 30  # too few words to judge pace fairly


def _weighted(items: list[dict], key: str) -> float:
    total = sum(item["samples"] for item in items)
    return sum(item[key] * item["samples"] for item in items) / total


def summarise_delivery(all_metrics: list[dict | None]) -> dict | None:
    """Combine every answer's measurements. None when nothing was measured (typed interviews)."""
    deliveries = [m["delivery"] for m in all_metrics if m and m.get("delivery")]
    faces = [m["face"] for m in all_metrics if m and m.get("face") and m["face"]["samples"] > 0]
    if not deliveries and not faces:
        return None

    summary: dict = {}
    if deliveries:
        words = sum(d["words"] for d in deliveries)
        seconds = sum(d["speaking_seconds"] for d in deliveries)
        fillers = sum(d["filler_count"] for d in deliveries)
        summary.update(
            words=words,
            pace=round(words / (seconds / 60)) if seconds > 0 else None,
            fillers=fillers,
            fillers_per_100=round(100 * fillers / words, 1) if words else 0,
            long_pauses=sum(d["long_pauses"] for d in deliveries),
            average_start_delay=round(sum(d["start_delay_seconds"] for d in deliveries) / len(deliveries), 1),
        )
    if faces:
        summary.update(
            in_frame=round(_weighted(faces, "face_present_ratio"), 2),
            facing_screen=round(_weighted(faces, "facing_ratio"), 2),
        )

    summary["tips"] = delivery_tips(summary)
    return summary


def delivery_tips(summary: dict) -> list[str]:
    tips = []
    pace, words = summary.get("pace"), summary.get("words", 0)
    low, high = COMFORTABLE_PACE

    if pace and words >= MIN_WORDS_FOR_PACE and pace > high:
        tips.append(
            f"You spoke quickly, about {pace} words a minute. Slowing down a little gives the interviewer "
            f"time to follow. Around {low} to {high} is a common guide."
        )
    elif pace and words >= MIN_WORDS_FOR_PACE and pace < low:
        tips.append(
            f"You spoke slowly, about {pace} words a minute. A slightly quicker pace sounds more sure. "
            f"Around {low} to {high} is a common guide."
        )

    if summary.get("fillers_per_100", 0) > FILLERS_PER_100_WORDS:
        tips.append(
            f"You used {summary['fillers']} filler words or phrases like \"basically\" or \"you know\". "
            "A short silent pause works better than filling the gap."
        )
    if summary.get("average_start_delay", 0) > SLOW_START_SECONDS:
        tips.append(
            f"You took about {summary['average_start_delay']} seconds on average to start answering. "
            "That's fine; saying \"Let me think for a moment\" makes the silence feel natural."
        )
    if summary.get("long_pauses", 0) > LONG_PAUSES:
        tips.append(
            f"There were {summary['long_pauses']} long pauses in the middle of answers. "
            "Deciding your main point before you start helps keep answers flowing."
        )
    if "facing_screen" in summary and summary["facing_screen"] < FACING_SCREEN:
        pct = round(summary["facing_screen"] * 100)
        tips.append(
            f"You were facing the screen about {pct}% of the time. "
            "Facing the camera while you speak reads as more engaged on a video call."
        )
    if "in_frame" in summary and summary["in_frame"] < IN_FRAME:
        tips.append("You were out of frame for part of the interview. Sit so your face stays centred in the camera.")
    return tips
