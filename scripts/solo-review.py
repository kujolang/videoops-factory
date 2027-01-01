"""Project exact human playback evidence from the pinned canonical ledger."""

import fcntl
import json
from pathlib import Path
import sys

from videoops.review import ReviewService, validate_decision


def selected(ledger, status, gate):
    """Find the last applicable record, including a superseding non-pass."""
    sha = status["candidate"]["sha256"]
    for record in reversed(ledger["decisions"]):
        decision = record["decision"]
        if decision["candidate_sha256"] != sha or decision[gate] == "NOT_REVIEWED":
            continue
        validate_decision(decision)
        if (record["authority"] != "explicit-local-operator"
                or decision[gate] != "PASS"
                or [item["path"] for item in record["evidence"]] != decision["evidence"]):
            raise ValueError("Decision evidence mismatch")
        return record
    raise ValueError("Missing gate decision")


def inspect(workspace):
    runtime = workspace / "review/runtime"
    if not runtime.is_dir() or runtime.resolve() != runtime:
        raise ValueError("Missing canonical review directory")
    service = ReviewService(workspace)
    # The public status() context rewrites the ledger on exit. Use the pinned
    # service's read-only validation under its existing lock on a single snapshot.
    with service._path("review/runtime/.lock").open("rb") as lock:
        fcntl.flock(lock, fcntl.LOCK_SH)
        ledger = json.loads(service._path("review/runtime/ledger.json").read_bytes())
        if ledger["version"] != "videoops-review-ledger/v1":
            raise ValueError("Unknown review ledger version")
        status = service._status(ledger)
        if status["state"] != "APPROVED":
            raise ValueError("Both exact candidate reviews must pass")
        selected(ledger, status, "technical")
        record = selected(ledger, status, "perceptual")
        decision = record["decision"]
        reviewer = decision["reviewer"]
        if reviewer["type"] != "human" or not {
            "visual_playback", "audio_listening"
        }.issubset(reviewer["capabilities_exercised"]):
            raise ValueError("Human full playback and listening required")
        return dict(
            id=workspace.name, status=status["state"], technical=status["technical"],
            perceptual=status["perceptual"], sha256=status["candidate"]["sha256"],
            decisionId=decision["id"], reviewer=reviewer,
            reviewedAt=decision["reviewed_at"], evidence=record["evidence"],
        )


if __name__ == "__main__":
    try:
        print(json.dumps(inspect(Path(sys.argv[1]))))
    except (ValueError, OSError, KeyError, TypeError, RuntimeError) as exc:
        sys.exit(str(exc))
