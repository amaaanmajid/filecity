# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project: FileCity

A local web application that visualizes your filesystem as an interactive 3D city, backed by a Neo4j graph database, with an AI chat panel (agent-style, tool use) for querying the graph in natural language.

## Architecture Overview

```
filesystem-city/
├── docker-compose.yml       # Neo4j Community (localhost:7687, browser: localhost:7474)
├── .env                     # OPENAI_API_KEY, NEO4J_URI, NEO4J_PASSWORD
├── backend/                 # Python + FastAPI (localhost:8000)
│   ├── main.py              # FastAPI app, CORS, route registration
│   ├── scanner.py           # os.walk → Neo4j nodes/relationships
│   ├── graph.py             # Neo4j driver wrapper, query helpers
│   ├── cypher_gen.py        # OpenAI tool-use agent: NL → Cypher → answer
│   └── requirements.txt
└── frontend/                # React + Vite (localhost:5173)
    └── src/
        ├── App.jsx          # Layout: 3D city (left) + chat panel (right)
        ├── CityScene.jsx    # Three.js scene, buildings, orbit controls, highlight
        ├── ChatPanel.jsx    # Message history, input, triggers highlight in city
        └── api.js           # fetch wrappers for backend endpoints
```

## Stack

- **Backend**: Python 3.11, FastAPI, `neo4j` driver, `openai` SDK
- **Frontend**: React 18, Vite, Three.js, Tailwind CSS
- **Graph DB**: Neo4j Community via Docker Compose
- **LLM**: OpenAI GPT-4o-mini with **tool use** (function calling) — agent decides when to call `query_neo4j(cypher)`, runs it, then synthesizes a natural language answer

## Neo4j Schema

```cypher
(:Directory {name, path, size, depth, child_count, modified})
(:File      {name, path, size, extension, depth, modified})
(:Directory)-[:CONTAINS]->(:File)
(:Directory)-[:CONTAINS]->(:Directory)
```

## Key API Endpoints

| Route | Method | Body | Purpose |
|---|---|---|---|
| `/api/scan` | POST | `{path, depth}` | Walk filesystem → populate Neo4j |
| `/api/graph` | GET | — | Return all nodes + edges for Three.js |
| `/api/chat` | POST | `{message, history}` | Agent loop: NL → tool call → Cypher → answer |
| `/api/node/{id}` | GET | — | File/dir metadata for sidebar |

## Chat Agent Design (cypher_gen.py)

Uses **OpenAI tool use** (not a dumb template). Flow:
1. User message + conversation history sent to GPT-4o-mini
2. System prompt includes Neo4j schema + few-shot Cypher examples
3. LLM decides to call `query_neo4j(cypher)` tool (or answers directly)
4. Backend executes Cypher, returns results to LLM
5. LLM writes a natural language answer + result node IDs (for highlighting in Three.js)

## 3D City Visual Rules

- **Directory** = flat platform (width ∝ child_count)
- **File** = building on its parent platform
  - Height = `log2(size + 1)`
  - Color by extension: `.py`→blue, `.js`→yellow, `.md`→white, `.png/.jpg`→green, `.mp4`→red, other→grey
- Chat results → matched buildings pulse/glow (emissive material)
- Depth scan default: 4 levels (configurable via UI slider)

## Dev Commands

```bash
# Start Neo4j
docker compose up -d

# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend
cd frontend
npm install
npm run dev        # http://localhost:5173

# Neo4j browser (inspect graph manually)
open http://localhost:7474   # user: neo4j, pass: from .env
```

## Environment Variables (.env)

```
OPENAI_API_KEY=sk-...
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=filecity123
SCAN_DEPTH=4
```

## Project Status

**Phase: Pre-coding setup complete. No code written yet. Start from scratch.**

Build order to follow:
1. `docker-compose.yml` + `.env` + `.env.example`
2. `backend/scanner.py` — filesystem walker + Neo4j ingestion
3. `backend/graph.py` — Neo4j driver wrapper
4. `backend/main.py` — FastAPI app with all routes
5. `backend/cypher_gen.py` — OpenAI tool-use agent (NL → Cypher → answer)
6. Frontend scaffold (Vite + React + Three.js + Tailwind)
7. `frontend/src/CityScene.jsx` — Three.js 3D city
8. `frontend/src/ChatPanel.jsx` + highlight logic
9. `frontend/src/App.jsx` — layout wiring
10. Polish: sidebar, color legend, depth slider, loading states

## Claude Code Setup

**Custom skills** (invoke with `/skill-name`):
- `/cost-check` — audit every service for FREE vs PAID, estimate monthly cost
- `/graph-inspect` — show Neo4j node/relationship counts and top files
- `/rescan <path>` — clear Neo4j and trigger fresh filesystem scan
- `/update-claude-md` — add new learnings/gotchas to this file
- `/test-chat` — fire 5 test queries at chat API, report PASS/FAIL

**GitHub MCP server** configured in `.claude/settings.json` (local scope, streamable-http transport at `https://api.githubcopilot.com/mcp/`). Restart Claude Code to activate.

**Node version**: 22.22.2 (via Homebrew). `npx` available.

## Important Constraints

- **Skip symlinks** in `scanner.py` to avoid infinite loops (`os.walk(followlinks=False)`)
- **Cap scan depth** at `SCAN_DEPTH` env var (default 4) — deep trees overwhelm the scene
- **Clear Neo4j before re-scan** — always `MATCH (n) DETACH DELETE n` before ingesting a new path
- **CORS**: FastAPI must allow `http://localhost:5173`
- Node IDs returned from `/api/chat` must match Three.js mesh `userData.id` so highlight logic works
