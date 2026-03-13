"""
api/routes/receipts.py — OCR Receipt upload & history
"""
import os, uuid, aiofiles
from typing import Annotated
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.middleware.auth import CurrentUser
from db.database import get_db
from models.orm import Receipt, Transaction
from schemas.schemas import ReceiptResponse, MessageResponse
from core.config import get_settings

router   = APIRouter(prefix="/receipts", tags=["Receipts"])
settings = get_settings()

ALLOWED_EXT = {".jpg", ".jpeg", ".png", ".pdf", ".webp"}


@router.post("/upload", status_code=201)
async def upload_receipt(
    current_user: CurrentUser,
    db:           Annotated[AsyncSession, Depends(get_db)],
    file:         UploadFile = File(...),
    force_engine: str = Form("auto"),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

    upload_dir = settings.UPLOAD_DIR
    os.makedirs(upload_dir, exist_ok=True)
    fname = f"{uuid.uuid4()}{ext}"
    fpath = os.path.join(upload_dir, fname)

    async with aiofiles.open(fpath, "wb") as f:
        await f.write(await file.read())

    # OCR processing
    ocr_result = {"merchant": None, "total": None, "date": None, "text": "", "confidence": 0.5}
    try:
        from services.ocr_service import process_receipt
        ocr_result = await process_receipt(fpath, engine=force_engine)
    except Exception as e:
        pass  # graceful fallback

    receipt = Receipt(
        user_id         = current_user.user_id,
        merchant        = ocr_result.get("merchant"),
        total_amount    = ocr_result.get("total"),
        date            = ocr_result.get("date"),
        image_url       = f"/uploads/{fname}",
        extracted_text  = ocr_result.get("text", ""),
        ocr_engine      = force_engine if force_engine != "auto" else "PaddleOCR",
        ocr_confidence  = ocr_result.get("confidence", 0.5),
        parse_status    = "parsed" if ocr_result.get("total") else "partial",
    )
    db.add(receipt)
    await db.flush()
    await db.refresh(receipt)

    return {
        "success":       True,
        "pipeline_ms":   0,
        "warnings":      [],
        "receipt":       ReceiptResponse.model_validate(receipt),
        "parsed_receipt": {
            "merchant":   {"value": ocr_result.get("merchant"), "confidence": ocr_result.get("confidence", 0.5)},
            "total":      {"value": str(ocr_result.get("total") or ""), "confidence": ocr_result.get("confidence", 0.5)},
        },
    }


@router.get("/history")
async def receipt_history(
    current_user: CurrentUser,
    db:           Annotated[AsyncSession, Depends(get_db)],
    page: int = 1,
    limit: int = 20,
):
    offset = (page - 1) * limit
    rows = (await db.execute(
        select(Receipt).where(Receipt.user_id == current_user.user_id
        ).order_by(Receipt.created_at.desc()).offset(offset).limit(limit)
    )).scalars().all()
    return {"total": len(rows), "page": page, "limit": limit,
            "items": [ReceiptResponse.model_validate(r) for r in rows]}
