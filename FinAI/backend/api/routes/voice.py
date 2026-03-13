"""
api/routes/voice.py — Voice-to-expense transcription
"""
import os, uuid, aiofiles
from typing import Annotated
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from api.middleware.auth import CurrentUser
from db.database import get_db
from models.orm import VoiceEntry
from schemas.schemas import VoiceEntryResponse
from core.config import get_settings

router   = APIRouter(prefix="/voice", tags=["Voice Entries"])
settings = get_settings()


@router.post("/transcribe")
async def transcribe_voice(
    current_user: CurrentUser,
    db:           Annotated[AsyncSession, Depends(get_db)],
    audio: UploadFile = File(...),
):
    upload_dir = settings.UPLOAD_DIR
    os.makedirs(upload_dir, exist_ok=True)
    fname = f"voice_{uuid.uuid4()}.webm"
    fpath = os.path.join(upload_dir, fname)

    async with aiofiles.open(fpath, "wb") as f:
        await f.write(await audio.read())

    transcript = ""
    parsed     = {}
    try:
        from services.voice_service import transcribe_audio, parse_expense
        transcript = await transcribe_audio(fpath)
        parsed     = await parse_expense(transcript)
    except Exception:
        transcript = "Voice transcription unavailable — Whisper not configured."

    entry = VoiceEntry(
        user_id          = current_user.user_id,
        audio_url        = f"/uploads/{fname}",
        transcript       = transcript,
        stt_engine       = "Whisper",
        parsed_amount    = parsed.get("amount"),
        parsed_merchant  = parsed.get("merchant"),
        parsed_category  = parsed.get("category"),
        parsed_date      = parsed.get("date"),
        parse_status     = "parsed" if parsed.get("amount") else "partial",
    )
    db.add(entry)
    await db.flush()
    await db.refresh(entry)

    return {
        "text":        transcript,
        "transaction": {
            "amount":   parsed.get("amount"),
            "merchant": parsed.get("merchant"),
            "category": parsed.get("category"),
            "date":     str(parsed.get("date") or ""),
        } if parsed.get("amount") else None,
        "voice_entry": VoiceEntryResponse.model_validate(entry),
    }
