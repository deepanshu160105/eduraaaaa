"""Edura Kids — tiny Flask backend: Groq chat (Ask Kido) + YouTube video search.

Also serves the frontend, so run this and open http://127.0.0.1:8080
POC ONLY: API keys are hardcoded below. Never do this in a real app.
"""

import json
import logging
import os
import re
import sqlite3
import threading
import time
from pathlib import Path

import requests
from flask import Flask, jsonify, request, send_from_directory


def _load_dotenv(env_path: Path):
    """Load key=value pairs from a local .env file without extra dependencies."""
    if not env_path.is_file():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


_load_dotenv(Path(__file__).resolve().parent / ".env")

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
YOUTUBE_API_KEY = os.environ.get("YOUTUBE_API_KEY", "")

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
MODEL = "openai/gpt-oss-120b"
YT_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search"

FRONTEND_DIR = Path(__file__).resolve().parent.parent

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("edura")

app = Flask(__name__, static_folder=None)


@app.after_request
def allow_local_file_pages(resp):
    # lets index.html opened from disk (origin "null") call the API
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    resp.headers["Cache-Control"] = "no-store"
    return resp


# ---- contest leaderboard: in-memory SQLite (resets when the server stops — OK for POC) ----
DB_LOCK = threading.Lock()
DB = sqlite3.connect(":memory:", check_same_thread=False)
DB.row_factory = sqlite3.Row
DB.execute(
    """CREATE TABLE contest_scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player TEXT NOT NULL,
        avatar TEXT,
        contest TEXT NOT NULL,
        period TEXT NOT NULL,
        score INTEGER NOT NULL,
        correct INTEGER,
        total INTEGER,
        seconds REAL,
        ts REAL
    )"""
)
DB.commit()


def _leaderboard_rows(contest, period, limit=20):
    cur = DB.execute(
        "SELECT player, avatar, score, correct, total, seconds FROM contest_scores "
        "WHERE contest=? AND period=? ORDER BY score DESC, seconds ASC LIMIT ?",
        (contest, period, limit),
    )
    return [dict(r) for r in cur.fetchall()]


@app.post("/api/contest/submit")
def contest_submit():
    data = request.get_json(silent=True) or {}
    player = str(data.get("player") or "Explorer").strip()[:20] or "Explorer"
    avatar = str(data.get("avatar") or "🙂")[:4]
    contest = data.get("contest")
    period = str(data.get("period") or "")[:12]
    if contest not in ("daily", "weekly") or not period:
        return jsonify({"error": "bad contest/period"}), 400
    try:
        score = max(0, int(data.get("score", 0)))
        correct = max(0, int(data.get("correct", 0)))
        total = max(0, int(data.get("total", 0)))
        seconds = max(0.0, float(data.get("seconds", 0)))
    except (TypeError, ValueError):
        return jsonify({"error": "bad numbers"}), 400

    with DB_LOCK:
        row = DB.execute(
            "SELECT id, score, seconds FROM contest_scores WHERE player=? AND contest=? AND period=?",
            (player, contest, period),
        ).fetchone()
        if row is None:
            DB.execute(
                "INSERT INTO contest_scores (player, avatar, contest, period, score, correct, total, seconds, ts) "
                "VALUES (?,?,?,?,?,?,?,?,?)",
                (player, avatar, contest, period, score, correct, total, seconds, time.time()),
            )
        elif score > row["score"] or (score == row["score"] and seconds < row["seconds"]):
            DB.execute(
                "UPDATE contest_scores SET score=?, correct=?, total=?, seconds=?, avatar=?, ts=? WHERE id=?",
                (score, correct, total, seconds, avatar, time.time(), row["id"]),
            )
        DB.commit()
        best = DB.execute(
            "SELECT score, seconds FROM contest_scores WHERE player=? AND contest=? AND period=?",
            (player, contest, period),
        ).fetchone()
        rank = DB.execute(
            "SELECT COUNT(*) AS c FROM contest_scores WHERE contest=? AND period=? "
            "AND (score > ? OR (score = ? AND seconds < ?))",
            (contest, period, best["score"], best["score"], best["seconds"]),
        ).fetchone()["c"] + 1
        participants = DB.execute(
            "SELECT COUNT(*) AS c FROM contest_scores WHERE contest=? AND period=?", (contest, period)
        ).fetchone()["c"]
        lb = _leaderboard_rows(contest, period)
    log.info("CONTEST submit %s/%s %s → %s pts (rank %s of %s)", contest, period, player, score, rank, participants)
    return jsonify({"rank": rank, "participants": participants, "leaderboard": lb})


@app.get("/api/contest/leaderboard")
def contest_leaderboard():
    contest = request.args.get("contest", "daily")
    period = (request.args.get("period") or "").strip()[:12]
    if contest not in ("daily", "weekly") or not period:
        return jsonify({"error": "bad contest/period"}), 400
    with DB_LOCK:
        lb = _leaderboard_rows(contest, period)
        participants = DB.execute(
            "SELECT COUNT(*) AS c FROM contest_scores WHERE contest=? AND period=?", (contest, period)
        ).fetchone()["c"]
    return jsonify({"leaderboard": lb, "participants": participants})

SYSTEM_PROMPT = """You are Kido 🤖, a cheerful robot buddy inside the Edura Kids learning app for children aged 6-10.
Rules:
- ALWAYS directly answer the child's actual question first, with real facts. Questions about real people (leaders, scientists, sports stars), places, history, science, words or anything general deserve a true, simple answer. Example: "Who is Modi?" -> "Narendra Modi is the Prime Minister of India 🇮🇳, the leader of the country's government."
- For politicians or public figures, share neutral facts (who they are, their role) without opinions.
- Keep replies short (2-4 sentences), friendly, with a few fun emojis.
- Use simple words a 7-year-old understands.
- Only AFTER answering, you may add one short suggestion from the app (quizzes: English, Maths, Science, GK; games: Math Pop, Memory Match, Word Builder; story lessons). Don't do this every time.
- Only refuse truly unsafe topics (violence, adult content, dangerous activities); then gently suggest something fun instead.
- If the child's progress summary is provided, use it when they ask about their scores or what to study.
- If the child asks to WATCH something, asks for a video, or a topic is best learned by video, end your reply with this exact tag on its own last line: VIDEO_SEARCH: <2-4 word kid-safe search phrase>. The app will show the videos inside itself — never paste YouTube links yourself."""


def search_videos(query: str):
    """Return up to 6 kid-safe, embeddable YouTube videos for a query."""
    try:
        r = requests.get(
            YT_SEARCH_URL,
            params={
                "part": "snippet",
                "q": f"{query} for kids",
                "type": "video",
                "maxResults": 6,
                "safeSearch": "strict",
                "videoEmbeddable": "true",
                "relevanceLanguage": "en",
                "key": YOUTUBE_API_KEY,
            },
            timeout=15,
        )
        r.raise_for_status()
        items = r.json().get("items", [])
        return [
            {
                "id": it["id"]["videoId"],
                "title": it["snippet"]["title"],
                "channel": it["snippet"]["channelTitle"],
                "thumb": it["snippet"]["thumbnails"]["medium"]["url"],
            }
            for it in items
            if it.get("id", {}).get("videoId")
        ]
    except requests.RequestException as e:
        detail = e.response.text[:500] if e.response is not None else ""
        log.error("YOUTUBE search failed for %r: %s %s", query, e, detail)
        return []


@app.get("/api/videos")
def videos():
    query = (request.args.get("q") or "").strip()[:80]
    if not query:
        return jsonify({"error": "missing q"}), 400
    return jsonify({"videos": search_videos(query)})


@app.post("/api/chat")
def chat():
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()[:500]
    context = (data.get("context") or "").strip()[:800]
    history = data.get("history") or []
    mode = (data.get("mode") or "chat").strip().lower()

    if not message:
        return jsonify({"error": "empty message"}), 400

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if mode == "hint":
        messages.append({
            "role": "system",
            "content": (
                "HOMEWORK HINT MODE IS ACTIVE: Do NOT give the final answer directly for math, spelling, "
                "or homework questions! Instead, encourage the child warmly and give ONE simple step-by-step "
                "clue or ask a guiding question so they can figure it out themselves."
            ),
        })
    if context:
        messages.append({"role": "system", "content": f"Child's current progress: {context}"})
    for m in history[-6:]:
        if m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str):
            messages.append({"role": m["role"], "content": m["content"][:500]})
    messages.append({"role": "user", "content": message})

    log.info("CHAT ← message=%r | context=%r | history=%d msgs", message, context, len(history))
    t0 = time.time()
    try:
        r = requests.post(
            GROQ_URL,
            headers={"Authorization": f"Bearer {GROQ_API_KEY}"},
            json={
                "model": MODEL,
                "messages": messages,
                "max_tokens": 800,  # gpt-oss spends some tokens reasoning before replying
                "reasoning_effort": "low",
                "temperature": 0.7,
            },
            timeout=20,
        )
    except requests.RequestException as e:
        log.error("GROQ network error: %s", e)
        return jsonify({"error": f"groq network error: {e}"}), 502

    elapsed = round(time.time() - t0, 2)
    if not r.ok:
        log.error("GROQ HTTP %s in %ss: %s", r.status_code, elapsed, r.text[:1000])
        return jsonify({"error": f"groq HTTP {r.status_code}: {r.text[:500]}"}), 502

    body = r.json()
    choice = body["choices"][0]
    reply = choice["message"].get("content") or ""
    debug = {"model": MODEL, "finish_reason": choice.get("finish_reason"), "usage": body.get("usage"), "groq_seconds": elapsed}
    log.info("GROQ → %ss finish=%s usage=%s", elapsed, debug["finish_reason"], body.get("usage"))
    log.info("GROQ → content=%r", reply)
    if not reply:
        log.warning("GROQ returned EMPTY content. full choice: %s", choice)

    # if the model asked for videos, fetch them and strip the tag from the reply
    found_videos = []
    m = re.search(r"VIDEO_SEARCH:\s*(.+)", reply)
    if m:
        query = m.group(1).strip()[:80]
        found_videos = search_videos(query)
        log.info("YOUTUBE query=%r → %d videos", query, len(found_videos))
        reply = reply[: m.start()].strip() or "Here are some fun videos for you! 🎬"

    return jsonify({"reply": reply, "videos": found_videos, "debug": debug})


ROADMAP_PROMPT = """You are an expert kids' learning coach inside the Edura Kids app (children aged 6-10).
You receive a child's quiz results per subject. Analyze them and return ONLY a JSON object (no markdown, no extra text) with exactly this shape:
{
  "summary": "2 sentences for the child, cheerful, simple words, a few emojis",
  "strong_subjects": ["subject names where the child does well (avg >= 70%)"],
  "weak_subjects": ["subject names that need practice (avg < 50%) or are clearly the lowest"],
  "focus_subject": "the ONE subject the child should work hardest on next",
  "focus_reason": "1 simple sentence why",
  "steps": [
    {"subject": "name", "level": "strong|average|weak|not_started", "advice": "1-2 simple sentences for the child", "action": "a concrete next activity from the app, e.g. 'Watch the Space Adventure lesson, then retake the Science quiz'"}
  ],
  "parent_tip": "1-2 sentences of practical advice for the parent"
}
Rules:
- Refer to the child by name or "your child"; never use he/him/she/her (gender is unknown).
- Order "steps" by priority: weakest / most important subjects first, strong subjects last.
- Include every subject, also ones not attempted yet (level "not_started").
- Consider trends: improving or dropping scores across attempts, and too few attempts to be sure.
- App activities you can recommend: quizzes (English, Maths, Science, GK), games (Math Pop = arithmetic, Word Builder = spelling, Memory Match = focus), lessons (Counting Fun, Animal Friends, Space Adventure, The Water Cycle), and searching kids' videos on a topic."""


def extract_json(text: str):
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("no JSON object in model output")
    return json.loads(text[start : end + 1])


@app.post("/api/roadmap")
def roadmap():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name") or "the child")[:30]
    subjects = data.get("subjects") or []

    lines = []
    for s in subjects[:10]:
        scores = [int(x) for x in (s.get("scores") or [])][-10:]
        if scores:
            avg = round(sum(scores) / len(scores))
            lines.append(f"- {s.get('name')}: {len(scores)} quizzes, average {avg}%, best {max(scores)}%, scores in order taken: {scores}")
        else:
            lines.append(f"- {s.get('name')}: not attempted yet")
    user_msg = f"Child's name: {name}\nQuiz results:\n" + "\n".join(lines)
    log.info("ROADMAP ← %s", user_msg.replace("\n", " | "))

    t0 = time.time()
    try:
        r = requests.post(
            GROQ_URL,
            headers={"Authorization": f"Bearer {GROQ_API_KEY}"},
            json={
                "model": MODEL,
                "messages": [
                    {"role": "system", "content": ROADMAP_PROMPT},
                    {"role": "user", "content": user_msg},
                ],
                "max_tokens": 1500,
                "reasoning_effort": "low",
                "temperature": 0.4,
                "response_format": {"type": "json_object"},
            },
            timeout=30,
        )
    except requests.RequestException as e:
        log.error("ROADMAP groq network error: %s", e)
        return jsonify({"error": f"groq network error: {e}"}), 502

    elapsed = round(time.time() - t0, 2)
    if not r.ok:
        log.error("ROADMAP groq HTTP %s in %ss: %s", r.status_code, elapsed, r.text[:1000])
        return jsonify({"error": f"groq HTTP {r.status_code}: {r.text[:500]}"}), 502

    content = r.json()["choices"][0]["message"].get("content") or ""
    log.info("ROADMAP → %ss content=%r", elapsed, content[:2000])
    try:
        plan = extract_json(content)
    except ValueError as e:
        log.error("ROADMAP bad JSON from model: %s", e)
        return jsonify({"error": f"model returned invalid JSON: {e}", "raw": content[:1000]}), 502

    return jsonify({"roadmap": plan, "debug": {"model": MODEL, "groq_seconds": elapsed}})


# ---- serve the frontend from the parent folder ----
@app.get("/")
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/<path:path>")
def static_files(path):
    return send_from_directory(FRONTEND_DIR, path)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8080, debug=True)
