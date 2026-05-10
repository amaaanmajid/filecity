Inspect the current state of the Neo4j graph database. Do the following:

1. Read backend/graph.py to find the driver connection setup
2. Run these Cypher queries via the backend's `/api/graph` endpoint (GET http://localhost:8000/api/graph) and report results:
   - Total File nodes
   - Total Directory nodes
   - Total CONTAINS relationships
   - Top 5 largest files (name, size, extension)
   - Top 5 deepest directories (path, depth)
   - Extension breakdown (count per extension)

If the backend is not running, say so clearly and show the command to start it.

Print results in a clean table format. If the graph is empty, say "Graph is empty — run a scan first via POST /api/scan".
