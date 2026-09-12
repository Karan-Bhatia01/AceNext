from pypdf import PdfReader
from docx import Document
import io

def extract_resume_text(file_bytes: bytes, filename: str) -> str:
    if filename.lower().endswith('.pdf'):
        reader = PdfReader(io.BytesIO(file_bytes))
        text = ""
        for page in reader.pages:
            text += page.extract_text() or ""
        return text.strip()

    elif filename.lower().endswith('.docx'):
        doc = Document(io.BytesIO(file_bytes))
        text = "\n".join(p.text for p in doc.paragraphs)
        return text.strip()

    return ""