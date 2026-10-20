"""Check provenance.schema.json and an example record, plus negative cases.

Run: uv run --no-project --with jsonschema python docs/spec/tools/validate_provenance.py docs/spec/examples/provenance.marriage.bhavesh.7th-lord-own-or-exalted.json
"""
import json, copy, sys
from jsonschema import Draft202012Validator, FormatChecker
s = json.load(open("docs/spec/provenance.schema.json"))
Draft202012Validator.check_schema(s)
v = Draft202012Validator(s, format_checker=FormatChecker())
ex = json.load(open(sys.argv[1]))
errs = list(v.iter_errors(ex)); print("example errors:", [e.message for e in errs])
def bad(name, f):
    d = copy.deepcopy(ex); f(d); print(name, "rejected" if list(v.iter_errors(d)) else "ACCEPTED (bug)")
bad("no tests", lambda d: d.update(tests=[]))
bad("notlocated without searched", lambda d: d["sources"][0]["locator"].update(verse="NOT LOCATED"))
bad("verse-checked with NOT LOCATED", lambda d: (d["sources"][0]["locator"].update(verse="NOT LOCATED", searched="x"), d["review"].update(status="verse-checked")))
bad("reviewed without independent fixture", lambda d: d["review"].update(status="reviewed"))
bad("popular without definition", lambda d: d.update(popularTradition=True, family="popular", rule="marriage.popular.kaal-sarp@1"))
bad("classical with no sources", lambda d: d.update(sources=[]))
bad("bad rule id", lambda d: d.update(rule="Marriage.x@0"))
ok = copy.deepcopy(ex); ok["sources"][0]["locator"].update(verse="NOT LOCATED", searched="x"); print("draft NOT LOCATED ok:", not list(v.iter_errors(ok)))
