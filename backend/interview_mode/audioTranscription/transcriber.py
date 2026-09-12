import assemblyai as aai
import os
from dotenv import load_dotenv

load_dotenv()
aai.settings.api_key = os.getenv("ASSEMBLYAI_API_KEY")

def transcribe_audio(file_path: str) -> dict:
    config = aai.TranscriptionConfig(
        sentiment_analysis=True,
        auto_highlights=True,
    )

    transcript = aai.Transcriber().transcribe(file_path, config=config)

    if transcript.status == aai.TranscriptStatus.error:
        return {"error": transcript.error}

    sentiment_results = [
        {
            "text": s.text,
            "sentiment": s.sentiment,
            "confidence": s.confidence
        }
        for s in (transcript.sentiment_analysis or [])
    ]

    highlights_result = getattr(transcript, "auto_highlights_result", None)

    highlights = [
        {
            "text": h.text,
            "rank": h.rank,
            "count": h.count
        }
        for h in (highlights_result.results if highlights_result else [])
    ]

    return {
        "transcript_text": transcript.text,
        "sentiment": sentiment_results,
        "highlights": highlights
    }