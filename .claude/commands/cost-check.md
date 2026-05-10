Audit every service and dependency in this project for cost. Check the following and report FREE or PAID for each:

1. **Neo4j** — read docker-compose.yml and confirm it uses `neo4j:community` image (free) not Enterprise
2. **OpenAI** — read backend/cypher_gen.py and check which model is used. GPT-4o-mini costs ~$0.15/1M input tokens (not free). Calculate rough cost: assume 50 chat queries/day × avg 500 tokens = estimate monthly cost in USD. Flag if a free alternative like Ollama + llama3 could replace it.
3. **Python packages** — read backend/requirements.txt and flag any package with a paid tier or API cost
4. **Frontend packages** — read frontend/package.json and flag any with paid tiers
5. **Docker** — confirm Docker Desktop is free for personal use (it is, flag if used commercially)
6. **Hosting** — this app runs locally so hosting is free. Note this.

Then print a summary table:

| Service | Cost | Notes |
|---|---|---|
| Neo4j (Docker) | FREE | Community Edition |
| ... | ... | ... |

End with: **Total estimated monthly cost: $X** and list any free swap-outs available.
