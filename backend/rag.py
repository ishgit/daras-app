"""DARAS RAG engine — multilingual sentence-transformers + in-memory cosine search.

Re-indexes the markdown files in ./knowledge_base on startup and keeps the
vectors in process memory (numpy matrix) for fast cosine retrieval. Each file
is tagged with a language slice (en | hi | bn | hinglish) so queries can be
scoped to the user's UI language to avoid cross-language top-N crowding.
"""
from __future__ import annotations

import logging
import os
import re
import threading
from pathlib import Path
from typing import List, Optional

import numpy as np
from sentence_transformers import SentenceTransformer

log = logging.getLogger(__name__)

_DIR = Path(__file__).parent
KB_DIR = _DIR / "knowledge_base"
MODEL_NAME = "paraphrase-multilingual-MiniLM-L12-v2"

_LANG_SUFFIXES = {"en", "hi", "bn"}
_LANG_SLICES = {
    "hi": {"hi", "hinglish"},
    "bn": {"bn"},
    "en": {"en"},
}


def _parse_filename(fname: str):
    stem = Path(fname).stem
    parts = stem.rsplit("_", 1)
    if len(parts) == 2 and parts[1] in _LANG_SUFFIXES:
        return parts[0], parts[1]
    return stem, "hinglish"


def _chunk(text: str, max_chars: int = 1200, overlap: int = 120) -> List[str]:
    paragraphs = [p.strip() for p in re.split(r"\n{2,}", text.strip()) if len(p.strip()) > 30]
    chunks: List[str] = []
    buf = ""
    for p in paragraphs:
        if len(buf) + len(p) + 2 <= max_chars:
            buf = (buf + "\n\n" + p).strip()
        else:
            if buf:
                chunks.append(buf)
            if len(p) > max_chars:
                # split big paragraph by sentence-ish boundaries (incl. devanagari/bengali danda)
                sents = re.split(r"(?<=[.!?।])\s+", p)
                sbuf = ""
                for s in sents:
                    if len(sbuf) + len(s) + 1 <= max_chars:
                        sbuf = (sbuf + " " + s).strip()
                    else:
                        if sbuf:
                            chunks.append(sbuf)
                        sbuf = s
                if sbuf:
                    buf = sbuf
                else:
                    buf = ""
            else:
                buf = p
    if buf:
        chunks.append(buf)
    return chunks


class RagEngine:
    """In-memory multilingual RAG over the knowledge_base markdown files."""

    def __init__(self) -> None:
        self._model: Optional[SentenceTransformer] = None
        self._vectors: Optional[np.ndarray] = None  # (N, dim) L2-normalised
        self._chunks: List[str] = []
        self._metas: List[dict] = []
        self._lock = threading.Lock()
        self._ready = False

    def _ensure_model(self) -> SentenceTransformer:
        if self._model is None:
            log.info("[RAG] Loading multilingual embedding model %s", MODEL_NAME)
            self._model = SentenceTransformer(MODEL_NAME)
        return self._model

    def index(self) -> int:
        """Re-index the knowledge_base directory. Returns total chunk count."""
        with self._lock:
            model = self._ensure_model()
            if not KB_DIR.is_dir():
                log.warning("[RAG] knowledge_base dir missing: %s", KB_DIR)
                self._ready = False
                return 0

            chunks: List[str] = []
            metas: List[dict] = []
            files = sorted(p for p in KB_DIR.iterdir() if p.suffix in {".md", ".txt"})
            for fpath in files:
                try:
                    text = fpath.read_text(encoding="utf-8")
                except Exception as e:
                    log.warning("[RAG] read fail %s: %s", fpath.name, e)
                    continue
                topic, lang = _parse_filename(fpath.name)
                title_match = next(
                    (ln.lstrip("# ").strip() for ln in text.splitlines() if ln.startswith("# ")),
                    "",
                )
                for i, chunk in enumerate(_chunk(text)):
                    body = chunk if not title_match or chunk.lstrip().startswith(f"# {title_match}") else f"{title_match}\n\n{chunk}"
                    chunks.append(body)
                    metas.append({
                        "file": fpath.name,
                        "topic": topic,
                        "lang": lang,
                        "chunk_idx": i,
                        "title": title_match,
                    })

            if not chunks:
                log.warning("[RAG] no chunks found")
                self._ready = False
                return 0

            log.info("[RAG] Embedding %d chunks…", len(chunks))
            vecs = model.encode(chunks, batch_size=32, show_progress_bar=False, normalize_embeddings=True)
            self._vectors = np.asarray(vecs, dtype=np.float32)
            self._chunks = chunks
            self._metas = metas
            self._ready = True
            log.info("[RAG] Indexed %d chunks across %d files", len(chunks), len(files))
            return len(chunks)

    def is_ready(self) -> bool:
        return self._ready and self._vectors is not None and len(self._chunks) > 0

    def stats(self) -> dict:
        langs: dict[str, int] = {}
        topics: set[str] = set()
        for m in self._metas:
            langs[m["lang"]] = langs.get(m["lang"], 0) + 1
            topics.add(m["topic"])
        return {
            "ready": self.is_ready(),
            "model": MODEL_NAME,
            "chunks": len(self._chunks),
            "files": len({m["file"] for m in self._metas}),
            "topics": len(topics),
            "languages": langs,
        }

    def search(self, query: str, n: int = 4, language: Optional[str] = None) -> List[dict]:
        """Return top-n chunks as [{text, meta, score}]. Empty list if not ready."""
        if not self.is_ready() or not query.strip():
            return []
        model = self._ensure_model()
        qv = model.encode([query], normalize_embeddings=True)[0].astype(np.float32)
        scores = self._vectors @ qv  # cosine on L2-normed vectors

        # Language filter
        slices = _LANG_SLICES.get((language or "").lower())
        if slices:
            mask = np.array([m["lang"] in slices for m in self._metas])
            if mask.any():
                idxs = np.where(mask)[0]
                local_scores = scores[idxs]
                order = np.argsort(-local_scores)[:n]
                picked = idxs[order]
            else:
                picked = np.argsort(-scores)[:n]
        else:
            picked = np.argsort(-scores)[:n]

        results = []
        for i in picked:
            results.append({
                "text": self._chunks[int(i)],
                "meta": self._metas[int(i)],
                "score": float(scores[int(i)]),
            })

        # Fallback: if language-filtered top result is very weak, broaden search
        if slices and (not results or results[0]["score"] < 0.30):
            order = np.argsort(-scores)[:n]
            broaden = []
            for i in order:
                broaden.append({
                    "text": self._chunks[int(i)],
                    "meta": self._metas[int(i)],
                    "score": float(scores[int(i)]),
                })
            if broaden and (not results or broaden[0]["score"] > results[0]["score"]):
                return broaden
        return results


_engine: Optional[RagEngine] = None


def get_engine() -> RagEngine:
    global _engine
    if _engine is None:
        _engine = RagEngine()
    return _engine
