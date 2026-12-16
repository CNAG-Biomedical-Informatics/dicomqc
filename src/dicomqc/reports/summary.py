"""Aggregate export. Never include input context or user-defined policy labels."""

from collections import Counter
import json

from dicomqc import __version__


def write_summary(result, path):
    counts = Counter(
        (f.severity.value, "project_policy" if f.profile_id.startswith("policy.") else f.rule_id)
        for f in result.findings
    )
    payload = {
        "dicomqc": __version__, "profile": result.profile_id,
        "policy_sha256": result.policy["sha256"] if result.policy else None,
        "uid_checks": result.uid_checks is not None,
        "scanner_inventory": result.vendor_summary is not None,
        "files_read": result.files_scanned, "files_skipped": len(result.skipped_files),
        "exit_code": result.exit_code(),
        "findings": [{"severity": level, "rule": rule, "count": count}
                     for (level, rule), count in sorted(counts.items())],
        "scope": "Metadata only. Review coverage and findings before sharing.",
    }
    if hasattr(result, "comparison"):
        payload["comparison"] = result.comparison
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
