Fire a series of test queries at the chat API and verify the agent is working correctly. Do the following:

1. Check the backend is running (GET http://localhost:8000/api/graph — if it fails, print startup command and stop)
2. Check the graph has data (if 0 nodes, say "Run /rescan first" and stop)
3. Fire these 5 test queries via POST http://localhost:8000/api/chat one by one:
   - "How many files are in the scanned directory?"
   - "What are the 3 largest files?"
   - "List all Python files"
   - "Which directories have the most children?"
   - "What file extensions are present?"
4. For each query, print:
   - The query sent
   - The natural language answer returned
   - How many node IDs were returned for highlighting
   - PASS or FAIL (FAIL if answer is empty, an error, or clearly wrong)
5. Print a summary: X/5 passed

If any query fails, show the raw error response to help debug.
