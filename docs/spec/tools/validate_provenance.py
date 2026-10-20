"""Check provenance.schema.json, one example record, and negative cases.

Run: uv run --no-project --with jsonschema python docs/spec/tools/validate_provenance.py docs/spec/examples/provenance.marriage.bhavesh.7th-lord-own-or-exalted.json

Exit status 0 only if the schema passes the 2020-12 meta-schema, the example
is valid, every negative case is rejected and the positive variant is accepted.
"""
import copy
import json
import sys
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

SCHEMA = Path(__file__).resolve().parent.parent / "provenance.schema.json"


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def extra_errors(record):
    """Cross-field rules JSON Schema 2020-12 cannot express."""
    errs = []
    if record.get("rule") in record.get("exceptions", []):
        errs.append("exceptions contains the record's own rule id")
    return errs


def errors(validator, record):
    return [e.message for e in validator.iter_errors(record)] + extra_errors(record)


def main():
    schema = load(SCHEMA)
    Draft202012Validator.check_schema(schema)
    v = Draft202012Validator(schema, format_checker=FormatChecker())
    ex = load(sys.argv[1])
    failures = 0

    errs = errors(v, ex)
    print("example errors:", errs)
    failures += bool(errs)

    def src(d):
        return d["sources"][0]

    def not_located(d, searched="BPHS e-text, full-text search for 'X'"):
        src(d)["locator"].update(verse="NOT LOCATED", searched=searched)
        src(d).update(verseSa=None, translationEn=None)

    negatives = {
        "no tests": lambda d: d.update(tests=[]),
        "no direction": lambda d: d.pop("direction"),
        "no noteEn": lambda d: d.pop("noteEn"),
        "empty noteEn": lambda d: d.update(noteEn=""),
        "notlocated without searched": lambda d: (not_located(d), src(d)["locator"].pop("searched")),
        "notlocated with empty searched": lambda d: not_located(d, searched=""),
        "notlocated with verseSa": lambda d: (not_located(d), src(d).update(verseSa="x")),
        "located with verseSa null": lambda d: src(d).update(verseSa=None),
        "located with empty verseSa": lambda d: src(d).update(verseSa=""),
        "located with translationEn null": lambda d: src(d).update(translationEn=None),
        "located with empty translationEn": lambda d: src(d).update(translationEn=""),
        "verse-checked with NOT LOCATED": lambda d: (not_located(d), d["review"].update(status="verse-checked")),
        "reviewed without independent fixture": lambda d: d["review"].update(status="reviewed"),
        "review.by empty": lambda d: d["review"].update(by=[]),
        "popular without definition": lambda d: d.update(popularTradition=True, family="popular", rule="marriage.popular.kaal-sarp@1"),
        "classical with no sources": lambda d: d.update(sources=[]),
        "bad rule id": lambda d: d.update(rule="Marriage.x@0"),
        "rule prefix != domain": lambda d: d.update(domain="personality"),
        "rule family segment != family": lambda d: d.update(family="karaka"),
        "own id in exceptions": lambda d: d.update(exceptions=d["exceptions"] + [d["rule"]]),
    }
    for name, mutate in negatives.items():
        d = copy.deepcopy(ex)
        mutate(d)
        rejected = bool(errors(v, d))
        print(f"{name}: {'rejected' if rejected else 'ACCEPTED (bug)'}")
        failures += not rejected

    ok = copy.deepcopy(ex)
    not_located(ok)
    accepted = not errors(v, ok)
    print("draft NOT LOCATED accepted:", accepted)
    failures += not accepted

    print("FAIL" if failures else "OK", f"({failures} failure(s))")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
