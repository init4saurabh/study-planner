"""Hybrid RAG pipeline: chunking, hashed/dense embeddings, BM25 + Cosine reranking."""

from __future__ import annotations

import hashlib
import math
import re
from typing import Any

STOP_WORDS = {
    "the", "is", "in", "at", "of", "a", "an", "and", "or", "to", "for", "on", "with",
    "by", "from", "as", "that", "this", "it", "be", "are", "was", "were", "been",
    "have", "has", "had", "do", "does", "did", "will", "would", "can", "could",
    "should", "may", "might", "what", "which", "who", "how", "when", "where", "why",
    "about", "into", "than", "then", "so", "such", "if", "not", "no", "but", "we",
    "you", "they", "our", "your", "their", "my", "me", "notes", "note", "study",
    "explain", "define", "tell", "give", "please", "help",
}


def tokenize(text: str) -> list[str]:
    cleaned = re.sub(r"[^a-z0-9\s-]", " ", text.lower())
    return [t for t in cleaned.split() if len(t) > 1 and t not in STOP_WORDS]


def estimate_tokens(text: str) -> int:
    return max(1, int(math.ceil(len(text.split()) * 1.3)))


def chunk_text(text: str, chunk_size: int = 480, overlap: int = 80) -> list[str]:
    """Paragraph- and sentence-aware recursive chunker with overlap."""
    clean = text.replace("\r\n", "\n").strip()
    if not clean:
        return []
    if len(clean) <= chunk_size:
        return [clean]

    paragraphs = [p.strip() for p in re.split(r"\n{2,}", clean) if p.strip()]
    chunks: list[str] = []
    buf = ""

    for para in paragraphs:
        candidate = f"{buf}\n\n{para}".strip() if buf else para
        if len(candidate) <= chunk_size:
            buf = candidate
            continue

        if buf:
            chunks.append(buf)
        if len(para) <= chunk_size:
            tail = buf[-overlap:].strip() if buf and overlap > 0 else ""
            buf = f"{tail}\n{para}".strip() if tail and len(tail) < len(para) else para
        else:
            sentences = re.findall(r"[^.!?]+[.!?]+|[^.!?]+$", para)
            sub = ""
            for sent in sentences:
                s = sent.strip()
                if not s:
                    continue
                if len(f"{sub} {s}".strip()) <= chunk_size:
                    sub = f"{sub} {s}".strip()
                else:
                    if sub:
                        chunks.append(sub)
                    sub = s
            buf = sub

    if buf:
        chunks.append(buf)
    return chunks


def hashed_embedding(text: str, dims: int = 128) -> list[float]:
    """Lightweight deterministic vector embedding fallback (swap for Gemini/OpenAI in prod)."""
    vec = [0.0] * dims
    for tok in tokenize(text):
        digest = hashlib.blake2b(tok.encode("utf-8"), digest_size=4).digest()
        idx = int.from_bytes(digest, "big") % dims
        vec[idx] += 1.0
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [round(v / norm, 5) for v in vec]


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0 or nb == 0:
        return 0.0
    return dot / (na * nb)


def hybrid_retrieve(
    query: str,
    notes: list[dict[str, Any]],
    *,
    top_k: int = 4,
    chunk_size: int = 480,
    overlap: int = 80,
    subject_id: str | None = None,
) -> list[dict[str, Any]]:
    """Rank note chunks using BM25 + TF-IDF Cosine + hashed semantic similarity."""
    filtered = [
        n for n in notes if not subject_id or n.get("subject_id") == subject_id
    ]
    if not filtered:
        return []

    docs: list[dict[str, Any]] = []
    for note in filtered:
        pieces = chunk_text(note.get("content", ""), chunk_size=chunk_size, overlap=overlap)
        title = note.get("title", "Untitled Note")
        note_id = note.get("id", "")
        for idx, piece in enumerate(pieces, start=1):
            docs.append(
                {
                    "note_id": note_id,
                    "note_title": title,
                    "chunk_index": idx,
                    "content": piece,
                    "tokens": tokenize(f"{title} {piece}"),
                    "vec": hashed_embedding(f"{title} {piece}"),
                }
            )

    if not docs:
        return []

    q_tokens = tokenize(query)
    if not q_tokens:
        return []
    q_vec = hashed_embedding(query)
    q_lower = query.lower().strip()

    df: dict[str, int] = {}
    total_len = 0
    for d in docs:
        total_len += len(d["tokens"])
        for t in set(d["tokens"]):
            df[t] = df.get(t, 0) + 1
    avg_len = max(1.0, total_len / len(docs))
    n_docs = len(docs)

    def idf(term: str) -> float:
        c = df.get(term, 0)
        return math.log(1.0 + (n_docs - c + 0.5) / (c + 0.5))

    scored: list[tuple[float, dict[str, Any]]] = []
    for d in docs:
        tf: dict[str, int] = {}
        for t in d["tokens"]:
            tf[t] = tf.get(t, 0) + 1

        bm25 = 0.0
        for qt in q_tokens:
            f = tf.get(qt, 0)
            w = idf(qt)
            if f > 0:
                bm25 += (w * f * 2.4) / (f + 1.4 * (0.28 + 0.72 * len(d["tokens"]) / avg_len))
            elif any(dt.startswith(qt) or (len(qt) > 3 and qt in dt) for dt in d["tokens"]):
                bm25 += 0.45 * w

        cos_sim = cosine_similarity(q_vec, d["vec"])
        phrase_bonus = 0.22 if len(q_lower) > 4 and q_lower in d["content"].lower() else 0.0
        raw = bm25 * 0.26 + cos_sim * 0.68 + phrase_bonus
        if raw > 0.05:
            scored.append((raw, d))

    if not scored:
        return []

    scored.sort(key=lambda item: item[0], reverse=True)
    max_raw = max(scored[0][0], 0.75)

    results: list[dict[str, Any]] = []
    for raw, d in scored[:top_k]:
        excerpt = d["content"]
        if len(excerpt) > 320:
            excerpt = excerpt[:317].rstrip() + "…"
        results.append(
            {
                "note_id": d["note_id"],
                "note_title": d["note_title"],
                "chunk_index": d["chunk_index"],
                "excerpt": excerpt,
                "score": round(min(0.98, max(0.18, raw / max_raw)), 2),
            }
        )
    return results
