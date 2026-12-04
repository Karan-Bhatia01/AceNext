import zipfile
from io import BytesIO

from docx import Document
from docx.opc.exceptions import PackageNotFoundError
from pypdf import PdfReader
from pypdf.errors import PdfReadError

MAX_RESUME_BYTES = 5 * 1024 * 1024


class ResumeFileError(ValueError):
    """The uploaded file can't be used. The message is safe to show the user."""


def extract_text(filename: str, data: bytes) -> str:
    if len(data) > MAX_RESUME_BYTES:
        raise ResumeFileError("Resume must be 5 MB or smaller.")

    # Check the file's first bytes too, not just its name: anyone can rename a file.
    name = filename.lower()
    if name.endswith(".pdf") and data.startswith(b"%PDF-"):
        text = _pdf_text(data)
    elif name.endswith(".docx") and data.startswith(b"PK\x03\x04"):
        text = _docx_text(data)
    else:
        raise ResumeFileError("Please upload a PDF or DOCX file.")

    text = text.strip()
    if not text:
        raise ResumeFileError(
            "We couldn't find any text in this file. Scanned PDFs aren't supported, "
            "so please upload a text-based PDF or a DOCX."
        )
    return text


def _pdf_text(data: bytes) -> str:
    try:
        reader = PdfReader(BytesIO(data))
    except PdfReadError as exc:
        raise ResumeFileError("This PDF couldn't be read.") from exc

    if reader.is_encrypted:
        raise ResumeFileError("Password-protected PDFs aren't supported.")
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def _docx_text(data: bytes) -> str:
    try:
        doc = Document(BytesIO(data))
    except (PackageNotFoundError, zipfile.BadZipFile, KeyError) as exc:
        raise ResumeFileError("This DOCX file couldn't be read.") from exc

    lines = [paragraph.text for paragraph in doc.paragraphs]
    # Many resume templates put their content inside tables.
    for table in doc.tables:
        for row in table.rows:
            lines.extend(cell.text for cell in row.cells)
    return "\n".join(lines)
