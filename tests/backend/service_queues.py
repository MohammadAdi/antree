"""Exercise the controller API against a fresh local database loaded with seed.sql."""

from concurrent.futures import ThreadPoolExecutor
import json
import os
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from uuid import uuid4

TENANT = "10000000-0000-4000-8000-000000000001"
OTHER_TENANT = "10000000-0000-4000-8000-000000000002"
BRANCH = "20000000-0000-4000-8000-000000000001"
OTHER_BRANCH = "20000000-0000-4000-8000-000000000002"
CS = "30000000-0000-4000-8000-000000000001"
TELLER = "30000000-0000-4000-8000-000000000002"
COUNTER_1 = "40000000-0000-4000-8000-000000000001"
COUNTER_2 = "40000000-0000-4000-8000-000000000002"
TELLER_COUNTER = "40000000-0000-4000-8000-000000000003"
BASE_URL = os.getenv("ANTREE_TEST_URL", "http://127.0.0.1:5080").rstrip("/")
KEYS = [os.environ[f"Pilot__Operators__{i}__Key"] for i in range(3)]


def scope(tenant=TENANT, branch=BRANCH):
    return f"/api/tenants/{tenant}/branches/{branch}"


def request(path, expected, body=None, key=None, method=None):
    headers = {}
    if body is not None:
        headers["Content-Type"] = "application/json"
    if key:
        headers["Authorization"] = f"Pilot {key}"
    data = None if body is None else json.dumps(body).encode()
    try:
        response = urlopen(Request(BASE_URL + path, data, headers, method=method), timeout=10)
    except HTTPError as error:
        response = error
    with response:
        raw = response.read()
        assert response.code == expected, (path, response.code, expected, raw.decode())
        return json.loads(raw) if raw else None


def register(service, expected=201, request_id=None, branch_path=None):
    return request(f"{branch_path or scope()}/tickets", expected,
                   {"serviceId": service, "requestId": request_id or str(uuid4())})


def call(counter, key, request_id, expected=200):
    return request(f"{scope()}/counters/{counter}/call-next", expected, {"requestId": request_id}, key)


def complete(counter, key, ticket, expected=200):
    return request(f"{scope()}/counters/{counter}/tickets/{ticket}/complete", expected, key=key, method="POST")


def run():
    assert [s["prefix"] for s in request(scope(), 200)["services"]] == ["A", "B"]
    register("00000000-0000-0000-0000-000000000000", expected=400)
    register(TELLER, expected=404, branch_path=scope(branch=OTHER_BRANCH))
    request(f"{scope()}/counters/{COUNTER_1}", 401)
    request(f"{scope()}/counters/{COUNTER_2}", 403, key=KEYS[0])
    request(f"{scope(OTHER_TENANT)}/counters/{COUNTER_1}", 403, key=KEYS[0])
    request(f"{scope(branch=OTHER_BRANCH)}/counters/{COUNTER_1}", 403, key=KEYS[0])

    request_id = str(uuid4())
    first = register(CS, request_id=request_id)
    assert register(CS, expected=200, request_id=request_id) == first
    second = register(CS)
    assert (first["number"], second["number"]) == ("A-001", "A-002")
    teller = register(TELLER)
    assert teller["number"] == "B-001"
    assert register(CS, branch_path=scope(OTHER_TENANT))["number"] == "A-001"
    assert register(CS, branch_path=scope(branch=OTHER_BRANCH))["number"] == "A-001"
    request(f"{scope(OTHER_TENANT)}/tickets/{first['id']}", 404)
    request(f"{scope(branch=OTHER_BRANCH)}/tickets/{first['id']}", 404)

    dispatch_ids = [str(uuid4()), str(uuid4())]
    with ThreadPoolExecutor(max_workers=2) as pool:
        pending = [pool.submit(call, c, k, r)
                   for c, k, r in zip([COUNTER_1, COUNTER_2], KEYS, dispatch_ids)]
        claims = [p.result() for p in pending]
    assert {c["id"] for c in claims} == {first["id"], second["id"]}
    assert [c["counterName"] for c in claims] == ["Loket 1", "Loket 2"]
    assert call(COUNTER_1, KEYS[0], dispatch_ids[0]) == claims[0]
    call(COUNTER_1, KEYS[0], str(uuid4()), expected=409)
    assert request(f"{scope()}/counters/{COUNTER_1}", 200, key=KEYS[0])["waitingCount"] == 0
    assert call(TELLER_COUNTER, KEYS[2], str(uuid4()))["id"] == teller["id"]
    public_display = request(f"{scope()}/display", 200)["currentCalls"]
    assert {c["number"] for c in public_display} == {"A-001", "A-002", "B-001"}
    assert all(set(c) == {"number", "counterName"} for c in public_display)
    assert request(f"{scope(OTHER_TENANT)}/display", 200)["currentCalls"] == []
    assert request(f"{scope(branch=OTHER_BRANCH)}/display", 200)["currentCalls"] == []

    complete(COUNTER_2, KEYS[1], claims[0]["id"], expected=404)
    completed = complete(COUNTER_1, KEYS[0], claims[0]["id"])
    assert completed["status"] == "completed"
    assert complete(COUNTER_1, KEYS[0], claims[0]["id"]) == completed
    assert call(COUNTER_1, KEYS[0], dispatch_ids[0]) == completed
    assert request(f"{scope()}/tickets/{claims[0]['id']}", 200) == completed
    call(COUNTER_1, KEYS[0], str(uuid4()), expected=204)
    print("PostgreSQL API checks passed: separate services, retries, concurrent dispatch, scoped access, and display.")


if __name__ == "__main__":
    run()
