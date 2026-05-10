Clear the Neo4j graph and trigger a fresh filesystem scan. Steps:

1. Ask the user: "Which directory path do you want to scan? (e.g. ~/Documents)" — wait for their input via $ARGUMENTS or ask if not provided
2. POST to http://localhost:8000/api/scan with body `{"path": "<user_path>", "depth": 4}`
3. Report how many nodes and relationships were created
4. Then GET http://localhost:8000/api/graph and confirm node counts match

If backend is not running, print the startup command:
```
cd backend && uvicorn main:app --reload --port 8000
```

The directory to scan is: $ARGUMENTS
