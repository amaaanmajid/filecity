import os
import json
import re
from openai import OpenAI
from graph import run_query

client = OpenAI(
    api_key=os.getenv("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
)

CYPHER_PROMPT = """You are a filesystem assistant. The user has scanned their local filesystem into a Neo4j graph database.

Schema:
  (:Directory {name, path, size, depth, child_count, modified})
  (:File      {name, path, size, extension, depth, modified})
  (:Directory)-[:CONTAINS]->(:File)
  (:Directory)-[:CONTAINS]->(:Directory)

Rules:
- Always include elementId(n) AS id in RETURN clause (needed for UI highlighting)
- size is in bytes
- extension is lowercase without dot (e.g. "py", "js", "mp4")
- depth 0 = root directory

Examples:
  "find all Python files over 100KB"
  → MATCH (f:File) WHERE f.extension = 'py' AND f.size > 102400 RETURN elementId(f) AS id, f.name, f.path, f.size

  "10 largest files"
  → MATCH (f:File) RETURN elementId(f) AS id, f.name, f.path, f.size ORDER BY f.size DESC LIMIT 10

  "directories with more than 20 children"
  → MATCH (d:Directory) WHERE d.child_count > 20 RETURN elementId(d) AS id, d.name, d.path, d.child_count

  "all video files"
  → MATCH (f:File) WHERE f.extension IN ['mp4','mov','avi','mkv'] RETURN elementId(f) AS id, f.name, f.path, f.size

IMPORTANT: You do NOT have any prior knowledge of the filesystem. You MUST always query Neo4j to answer filesystem questions. Never answer from memory or training data.

Respond with ONLY a JSON object (no markdown, no explanation):
{"cypher": "<your cypher query here>"}

Only if the question is completely unrelated to files/directories (e.g. "what is the weather"), respond with:
{"cypher": null, "answer": "<your direct answer>"}
"""

ANSWER_PROMPT = """You are a helpful filesystem assistant. The user asked a question and you queried a Neo4j graph database for them.

Summarize the results in a friendly, concise natural language response.
- Mention file names and sizes where relevant (convert bytes: 1024=1KB, 1048576=1MB)
- If results are empty, say so clearly
- Keep it brief (2-4 sentences max)
"""


def _get_graph_context() -> str:
    try:
        roots = run_query(
            "MATCH (d:Directory) WHERE d.depth = 0 RETURN d.path AS path, d.name AS name"
        )
        dirs = run_query(
            "MATCH (d:Directory) RETURN d.path AS path LIMIT 20"
        )
        files_count = run_query("MATCH (f:File) RETURN count(f) AS n")[0]["n"]
        dirs_count = run_query("MATCH (d:Directory) RETURN count(d) AS n")[0]["n"]
        root_paths = [r["path"] for r in roots]
        sample_paths = [d["path"] for d in dirs[:10]]
        return (
            f"Graph contains {dirs_count} directories and {files_count} files.\n"
            f"Root directories: {root_paths}\n"
            f"Sample directory paths: {sample_paths}\n"
            "Always use full absolute paths (e.g. '/Users/amaanmajid/Documents') when matching by path."
        )
    except Exception:
        return ""


def chat(message: str, history: list[dict]) -> dict:
    graph_context = _get_graph_context()

    # Step 1: Generate Cypher from the user question
    cypher_messages = [
        {"role": "system", "content": CYPHER_PROMPT + "\n\nCurrent graph state:\n" + graph_context},
        {"role": "user", "content": message},
    ]

    cypher_response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=cypher_messages,
        temperature=0,
    )

    raw = cypher_response.choices[0].message.content.strip()

    # Strip markdown code fences if present
    raw = re.sub(r"^```(?:json)?\s*", "", raw)
    raw = re.sub(r"\s*```$", "", raw)

    print(f"[cypher_gen] raw model output: {raw}")
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        return {"answer": raw, "highlighted_ids": []}
    print(f"[cypher_gen] cypher: {parsed.get('cypher')}")

    # Direct answer (no query needed)
    if parsed.get("cypher") is None:
        return {"answer": parsed.get("answer", raw), "highlighted_ids": []}

    # Step 2: Execute the Cypher query
    try:
        results = run_query(parsed["cypher"])
    except Exception as e:
        return {"answer": f"Query error: {e}", "highlighted_ids": []}

    highlighted_ids = [row["id"] for row in results if row.get("id")]

    # Step 3: Ask model to summarize results
    summary_messages = [
        {"role": "system", "content": ANSWER_PROMPT},
        {"role": "user", "content": f"Question: {message}\n\nResults: {json.dumps(results[:20], default=str)}"},
    ]

    summary_response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=summary_messages,
        temperature=0.3,
    )

    answer = summary_response.choices[0].message.content.strip()
    return {"answer": answer, "highlighted_ids": highlighted_ids}
