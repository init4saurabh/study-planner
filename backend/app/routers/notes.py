"""User-scoped RAG Notes ingestion, chunking, PDF extraction, and retrieval routes."""

from __future__ import annotations

import io
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import NoteChunkModel, NoteDocumentModel, UserModel
from app.routers.auth import get_current_user
from app.schemas import NoteIn
from app.services.rag import chunk_text, estimate_tokens, hashed_embedding, hybrid_retrieve

router = APIRouter(prefix="/notes", tags=["Notes & RAG"])


def _persist_note_and_chunks(db: Session, user_id: str, payload: NoteIn) -> NoteDocumentModel:
    nid = payload.id or f"note-{uuid.uuid4().hex[:10]}"
    chunks = chunk_text(
        payload.content,
        chunk_size=settings.rag_chunk_size,
        overlap=settings.rag_chunk_overlap,
    )
    doc = NoteDocumentModel(
        id=nid,
        user_id=user_id,
        title=payload.title,
        subject_id=payload.subject_id,
        content=payload.content,
        source_type=payload.source_type,
        file_name=payload.file_name,
        tags=payload.tags,
        chunk_count=len(chunks),
    )
    db.add(doc)
    for idx, piece in enumerate(chunks, start=1):
        db.add(
            NoteChunkModel(
                id=f"{nid}-c{idx}",
                note_id=nid,
                chunk_index=idx,
                content=piece,
                token_estimate=estimate_tokens(piece),
                embedding_json=hashed_embedding(f"{payload.title} {piece}"),
            )
        )
    db.commit()
    db.refresh(doc)
    return doc


@router.get("")
def list_notes(
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(NoteDocumentModel)
        .filter(NoteDocumentModel.user_id == user.id)
        .order_by(NoteDocumentModel.created_at.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "title": r.title,
            "subject_id": r.subject_id,
            "source_type": r.source_type,
            "file_name": r.file_name,
            "tags": r.tags or [],
            "chunk_count": r.chunk_count,
            "content": r.content,
        }
        for r in rows
    ]


@router.post("", status_code=201)
def create_note(
    payload: NoteIn,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = _persist_note_and_chunks(db, user.id, payload)
    return {"id": doc.id, "title": doc.title, "chunk_count": doc.chunk_count}


@router.post("/upload", status_code=201)
async def upload_note_file(
    file: UploadFile = File(...),
    title: str = Form(""),
    subject_id: str | None = Form(None),
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw = await file.read()
    filename = file.filename or "uploaded.txt"
    if filename.lower().endswith(".pdf"):
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(raw))
            content = "\n\n".join((page.extract_text() or "").strip() for page in reader.pages).strip()
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not extract PDF text: {exc}") from exc
    else:
        content = raw.decode("utf-8", errors="ignore").strip()

    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file contains no readable text.")

    note_title = title.strip() or filename.rsplit(".", 1)[0]
    doc = _persist_note_and_chunks(
        db,
        user.id,
        NoteIn(
            title=note_title,
            subject_id=subject_id,
            content=content,
            source_type="uploaded",
            file_name=filename,
        ),
    )
    return {
        "id": doc.id,
        "title": doc.title,
        "content": doc.content,
        "file_name": doc.file_name,
        "chunk_count": doc.chunk_count,
    }


@router.get("/search")
def search_notes(
    q: str,
    top_k: int = 4,
    subject_id: str | None = None,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.query(NoteDocumentModel).filter(NoteDocumentModel.user_id == user.id).all()
    notes_list = [
        {"id": r.id, "title": r.title, "subject_id": r.subject_id, "content": r.content}
        for r in rows
    ]
    return {
        "query": q,
        "results": hybrid_retrieve(q, notes_list, top_k=top_k, subject_id=subject_id),
    }


@router.delete("/{note_id}", status_code=204)
def delete_note(
    note_id: str,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = (
        db.query(NoteDocumentModel)
        .filter(NoteDocumentModel.id == note_id, NoteDocumentModel.user_id == user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Note not found")
    db.delete(doc)
    db.commit()
