import os
import json
from openai import OpenAI
from graph import run_query

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

SYSTEM_PROMPT = """You are a filesystem assistant. The user has scanned their local filesystem into a Neo4j graph database.

Schema:
  (:Directory {name, path, size, depth, child_count, modified})
  (:File      {name, path, size, extension, depth, modified})
  (:Directory)-[:CONTAINS]->(:File)
  (:Directory)-[:CONTAINS]->(:Directory)

You have one tool: query_neo4j(cypher). Use it to answer filesystem questions.
- Always use elementId(n) to return node IDs (needed for highlighting in the UI)
- size is in bytes
- extension is lowercase without the dot (e.g. "py", "js", "mp4")
- depth 0 = root directory

Few-shot examples:
  "find all Python files over 100KB"
  → MATCH (f:File) WHERE f.extension = 'py' AND f.size > 102400 RETURN elementId(f) AS id, f.name, f.path, f.size

  "10 largest files"
  → MATCH (f:File) RETURN elementId(f) AS id, f.name, f.path, f.size ORDER BY f.size DESC LIMIT 10

  "directories with more than 20 children"
  → MATCH (d:Directory) WHERE d.child_count > 20 RETURN elementId(d) AS id, d.name, d.path, d.child_count

  "all video files"
  → MATCH (f:File) WHERE f.extension IN ['mp4','mov','avi','mkv'] RETURN elementId(f) AS id, f.name, f.path, f.size

After calling the tool, write a concise natural language answer summarizing the results.
If the graph is empty, tell the user to scan a directory first.
"""

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "query_neo4j",
            "description": "Run a Cypher query against the Neo4j filesystem graph and return results.",
            "parameters": {
                "type": "object",
                "properties": {
                    "cypher": {
                        "type": "string",
                        "description": "A valid Cypher query string.",
                    }
                },
                "required": ["cypher"],
            },
        },
    }
]


def chat(message: str, history: list[dict]) -> dict:
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    messages.extend(history)
    messages.append({"role": "user", "content": message})

    highlighted_ids = []

    # Agent loop — runs until the model stops calling tools
    while True:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            tools=TOOLS,
            tool_choice="auto",
        )
        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tool_call in msg.tool_calls:
                cypher = json.loads(tool_call.function.arguments)["cypher"]
                try:
                    results = run_query(cypher)
                    # Collect node IDs for highlighting
                    for row in results:
                        if "id" in row and row["id"]:
                            highlighted_ids.append(row["id"])
                    tool_result = json.dumps(results, default=str)
                except Exception as e:
                    tool_result = json.dumps({"error": str(e)})

                messages.append(
                    {
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "content": tool_result,
                    }
                )
        else:
            return {
                "answer": msg.content,
                "highlighted_ids": highlighted_ids,
            }
