import os
import math
from datetime import datetime
from graph import get_driver, clear_graph

SCAN_DEPTH = int(os.getenv("SCAN_DEPTH", "4"))


def scan_filesystem(root_path: str, max_depth: int = SCAN_DEPTH) -> dict:
    root_path = os.path.expanduser(root_path)
    if not os.path.exists(root_path):
        raise ValueError(f"Path does not exist: {root_path}")

    clear_graph()

    nodes_created = 0
    edges_created = 0

    driver = get_driver()
    with driver.session() as session:
        # Create root directory node
        root_name = os.path.basename(root_path) or root_path
        session.run(
            """
            CREATE (d:Directory {
                name: $name, path: $path, size: 0,
                depth: 0, child_count: 0, modified: $modified
            })
            """,
            {
                "name": root_name,
                "path": root_path,
                "modified": _mtime(root_path),
            },
        )
        nodes_created += 1

        for dirpath, dirnames, filenames in os.walk(root_path, followlinks=False):
            depth = _depth(root_path, dirpath)
            if depth >= max_depth:
                dirnames.clear()
                continue

            # Skip hidden directories
            dirnames[:] = [d for d in dirnames if not d.startswith(".")]

            parent_path = dirpath
            child_count = len(dirnames) + len(filenames)

            # Update child_count on the current directory
            session.run(
                "MATCH (d:Directory {path: $path}) SET d.child_count = $count",
                {"path": parent_path, "count": child_count},
            )

            # Create subdirectory nodes + CONTAINS edges
            for dirname in dirnames:
                subdir_path = os.path.join(dirpath, dirname)
                sub_depth = depth + 1
                session.run(
                    """
                    MERGE (d:Directory {path: $path})
                    SET d.name = $name, d.depth = $depth,
                        d.child_count = 0, d.modified = $modified, d.size = 0
                    """,
                    {
                        "name": dirname,
                        "path": subdir_path,
                        "depth": sub_depth,
                        "modified": _mtime(subdir_path),
                    },
                )
                session.run(
                    """
                    MATCH (parent:Directory {path: $parent_path})
                    MATCH (child:Directory {path: $child_path})
                    MERGE (parent)-[:CONTAINS]->(child)
                    """,
                    {"parent_path": parent_path, "child_path": subdir_path},
                )
                nodes_created += 1
                edges_created += 1

            # Create file nodes + CONTAINS edges
            for filename in filenames:
                if filename.startswith("."):
                    continue
                file_path = os.path.join(dirpath, filename)
                try:
                    size = os.path.getsize(file_path)
                except OSError:
                    size = 0
                ext = os.path.splitext(filename)[1].lstrip(".").lower()
                session.run(
                    """
                    CREATE (f:File {
                        name: $name, path: $path, size: $size,
                        extension: $ext, depth: $depth, modified: $modified
                    })
                    """,
                    {
                        "name": filename,
                        "path": file_path,
                        "size": size,
                        "ext": ext,
                        "depth": depth + 1,
                        "modified": _mtime(file_path),
                    },
                )
                session.run(
                    """
                    MATCH (parent:Directory {path: $parent_path})
                    MATCH (child:File {path: $child_path})
                    MERGE (parent)-[:CONTAINS]->(child)
                    """,
                    {"parent_path": parent_path, "child_path": file_path},
                )
                nodes_created += 1
                edges_created += 1

    return {"nodes_created": nodes_created, "edges_created": edges_created}


def _depth(root: str, path: str) -> int:
    rel = os.path.relpath(path, root)
    if rel == ".":
        return 0
    return len(rel.split(os.sep))


def _mtime(path: str) -> str:
    try:
        return datetime.fromtimestamp(os.path.getmtime(path)).isoformat()
    except OSError:
        return ""
