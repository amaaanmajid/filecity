import os
from neo4j import GraphDatabase
from dotenv import load_dotenv

load_dotenv()

_driver = None


def get_driver():
    global _driver
    if _driver is None:
        _driver = GraphDatabase.driver(
            os.getenv("NEO4J_URI", "bolt://localhost:7687"),
            auth=(
                os.getenv("NEO4J_USER", "neo4j"),
                os.getenv("NEO4J_PASSWORD", "filecity123"),
            ),
        )
    return _driver


def close_driver():
    global _driver
    if _driver:
        _driver.close()
        _driver = None


def run_query(cypher: str, params: dict = None):
    driver = get_driver()
    with driver.session() as session:
        result = session.run(cypher, params or {})
        return [dict(record) for record in result]


def clear_graph():
    run_query("MATCH (n) DETACH DELETE n")


def get_all_nodes_and_edges():
    nodes = run_query(
        """
        MATCH (n)
        RETURN
            elementId(n) AS id,
            labels(n)[0] AS type,
            n.name AS name,
            n.path AS path,
            n.size AS size,
            n.extension AS extension,
            n.depth AS depth,
            n.child_count AS child_count,
            n.modified AS modified
        """
    )
    edges = run_query(
        """
        MATCH (a)-[r:CONTAINS]->(b)
        RETURN elementId(a) AS source, elementId(b) AS target
        """
    )
    return {"nodes": nodes, "edges": edges}


def get_node_by_id(node_id: str):
    results = run_query(
        """
        MATCH (n)
        WHERE elementId(n) = $id
        RETURN
            elementId(n) AS id,
            labels(n)[0] AS type,
            n.name AS name,
            n.path AS path,
            n.size AS size,
            n.extension AS extension,
            n.depth AS depth,
            n.child_count AS child_count,
            n.modified AS modified
        """,
        {"id": node_id},
    )
    return results[0] if results else None
