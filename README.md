# FileCity

Visualize your filesystem as an interactive 3D city. Files are buildings, folders are city blocks. Ask questions about your files in natural language.

![FileCity Preview](https://placeholder.com/preview.png)

## Stack

- **Backend** — Python + FastAPI
- **Database** — Neo4j (graph DB, local via Docker)
- **3D Visualization** — Three.js via React Three Fiber
- **AI Chat** — OpenAI GPT-4o-mini with tool use (generates Cypher queries)
- **Frontend** — React 18 + Vite + Tailwind CSS

## Quick Start

### Prerequisites
- Docker
- Python 3.11+
- Node 18+
- OpenAI API key

### Setup

```bash
# 1. Clone and configure
git clone https://github.com/amaaanmajid/filecity
cd filecity
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# 2. Start Neo4j
docker compose up -d

# 3. Backend
cd backend
pip3 install -r requirements.txt
python3 main.py

# 4. Frontend (new terminal)
cd frontend
npm install
npm run dev

# 5. Open http://localhost:5173
```

### Using FileCity

1. Enter a directory path in the top bar (e.g. `~/Documents`)
2. Set scan depth (default 4 levels)
3. Click **Scan** — your filesystem appears as a 3D city
4. Rotate / zoom with mouse
5. Click any building to see file details
6. Use the **AI chat panel** on the right to query your files:
   - "Find all Python files over 100KB"
   - "What are the 10 largest files?"
   - "Show all video files"
   - "Which directories have more than 50 files?"

## Visual Guide

| Element | Meaning |
|---|---|
| Flat platform | Directory |
| Building height | File size (log scale) |
| 🔵 Blue | Python / TypeScript |
| 🟡 Yellow | JavaScript / JSX |
| 🟢 Green | Images |
| 🔴 Red | Video |
| 🟠 Orange | PDF / HTML |
| 🟣 Purple | Archives |
| 🩵 Cyan | JSON / YAML |
| ⚫ Grey | Other |
| Glowing building | Matched by AI chat query |
