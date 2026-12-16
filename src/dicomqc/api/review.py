"""Group the complete audit before paging individual findings."""

from collections import Counter, defaultdict


def changes(previous, current):
    if not current.get("scope_hash") or previous.get("scope_hash") != current["scope_hash"]:
        return None

    def counts(report):
        return Counter((f["path"], f["rule_id"], f.get("tag"), f["severity"])
                       for f in report["findings"])

    before, after = counts(previous), counts(current)
    return {"resolved": (before - after).total(), "persistent": (before & after).total(),
            "new": (after - before).total()}


def review_page(value, offset, limit, group=None):
    findings = value.pop("findings")
    if "comparison" not in value:
        value["affected_files"] = len({f["path"] for f in findings})
    value.pop("scope_hash", None)
    grouped = defaultdict(list)
    for f in findings:
        grouped[f["rule_id"], f["severity"], f.get("keyword")].append(f)
    groups = []
    selected = findings
    ordered = sorted(grouped.items(), key=lambda item: (
        {"error": 0, "warning": 1}.get(item[0][1], 2), -len(item[1])))
    for index, ((rule, severity, keyword), rows) in enumerate(ordered):
        groups.append({"severity": severity, "message": rows[0]["message"], "rule": rule, "keyword": keyword,
                       "files": len({row["path"] for row in rows}), "count": len(rows)})
        if index == group:
            selected = rows
    if group is not None and not 0 <= group < len(groups):
        raise ValueError("Unknown finding group.")
    return {**value, "groups": groups, "findings": selected[offset:offset + limit],
            "total_findings": len(selected)}
