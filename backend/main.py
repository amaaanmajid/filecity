import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

from graph import get_all_nodes_and_edges, get_node_by_id, close_driver
from scanner import scan_filesystem
from cypher_gen import chat


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    close_driver()


app = FastAPI(title="FileCity API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ScanRequest(BaseModel):
    path: str
    depth: int = int(os.getenv("SCAN_DEPTH", "4"))


class ChatRequest(BaseModel):
    message: str
    history: list[dict] = []


@app.post("/api/scan")
def scan(req: ScanRequest):
    try:
        result = scan_filesystem(req.path, req.depth)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/graph")
def graph():
    return get_all_nodes_and_edges()


@app.post("/api/chat")
def chat_endpoint(req: ChatRequest):
    try:
        return chat(req.message, req.history)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/node/{node_id:path}")
def node(node_id: str):
    result = get_node_by_id(node_id)
    if not result:
        raise HTTPException(status_code=404, detail="Node not found")
    return result


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
