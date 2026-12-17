"""One helper to send a made file (Word, Excel) as a download."""

from urllib.parse import quote

from fastapi import Response

MEDIA_TYPES = {
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}


def download(filename: str, data: bytes) -> Response:
    """The file as an attachment; the name is encoded so any language survives."""
    extension = filename[filename.rfind(".") :].lower()
    return Response(
        content=data,
        media_type=MEDIA_TYPES.get(extension, "application/octet-stream"),
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"},
    )
