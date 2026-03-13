"""
services/ocr_service.py — Receipt OCR (PaddleOCR / Tesseract fallback)
"""
import re
from datetime import date
from typing import Optional


async def process_receipt(filepath: str, engine: str = "auto") -> dict:
    """
    Returns: {merchant, total, date, text, confidence}
    Falls back to regex extraction if PaddleOCR not available.
    """
    text = ""
    confidence = 0.5

    # Try PaddleOCR
    try:
        from paddleocr import PaddleOCR
        ocr = PaddleOCR(use_angle_cls=True, lang="en", show_log=False)
        result = ocr.ocr(filepath, cls=True)
        lines  = [word[1][0] for line in result for word in line if word[1][1] > 0.5]
        text   = "\n".join(lines)
        confidence = 0.85
    except ImportError:
        # Tesseract fallback
        try:
            import pytesseract
            from PIL import Image
            img  = Image.open(filepath)
            text = pytesseract.image_to_string(img)
            confidence = 0.65
        except Exception:
            pass

    merchant = _extract_merchant(text)
    total    = _extract_total(text)
    dt       = _extract_date(text)

    return {
        "merchant":   merchant,
        "total":      total,
        "date":       dt,
        "text":       text,
        "confidence": confidence,
    }


def _extract_merchant(text: str) -> Optional[str]:
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    if lines:
        return lines[0][:100]
    return None


def _extract_total(text: str) -> Optional[float]:
    patterns = [
        r"(?:total|grand\s+total|amount|net\s+amount)[:\s]+(?:rs\.?|₹|inr)?\s*(\d+(?:[.,]\d+)?)",
        r"₹\s*(\d+(?:[.,]\d+)?)",
        r"\btotal\b.*?(\d+(?:[.,]\d+))",
    ]
    for pat in patterns:
        m = re.search(pat, text, re.I)
        if m:
            try:
                return float(m.group(1).replace(",", ""))
            except ValueError:
                pass
    return None


def _extract_date(text: str) -> Optional[date]:
    patterns = [
        r"(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})",
        r"(\d{4})[/-](\d{1,2})[/-](\d{1,2})",
    ]
    for pat in patterns:
        m = re.search(pat, text)
        if m:
            try:
                g = m.groups()
                if len(g[2]) == 4:
                    return date(int(g[2]), int(g[1]), int(g[0]))
                else:
                    return date(int(g[0]), int(g[1]), int(g[2]))
            except (ValueError, IndexError):
                pass
    return None
