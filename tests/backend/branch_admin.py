"""Exercise ANT-07 through ANT-10 with a fresh, branch-only local database.

Seed the three branches from seed.sql without queue or counter rows. Provision
admin@example.invalid in Menteng and other-admin@example.invalid in Kemang with
the synthetic ANTREE_STAFF_TEST_PASSWORD before running this script.
"""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from urllib.parse import urlsplit
from uuid import uuid4

from staff_access import BASE, BRANCH, OTHER_BRANCH, OTHER_TENANT, PASSWORD, TENANT, Client, branch

ADMIN = "/api/staff/admin"
OPERATOR = "/api/staff/operator/counter"
ACTIVATE = "/api/staff/activate"


def mutate(client, path, status, body=None, method="POST", csrf=True):
    return client.request(path, status, method, body, client.token() if csrf else None)[0]


def login(email, expected_role, expected_branch):
    user = Client()
    staff, _ = user.login(email, PASSWORD, headers=user.token())
    assert (staff["role"], staff["tenantId"], staff["branchId"]) == (
        expected_role, TENANT, expected_branch,
    )
    return user


def service(admin, name, prefix):
    return mutate(admin, f"{ADMIN}/services", 201, {"name": name, "prefix": prefix})


def counter(admin, name, service_id):
    return mutate(admin, f"{ADMIN}/counters", 201, {"name": name, "serviceId": service_id})


def invite(admin, email, counter_id):
    return mutate(admin, f"{ADMIN}/operators", 201, {"email": email, "counterId": counter_id})


def activate_and_sign_in(admin, email, counter_id, name, verify_single_use=False):
    invitation = invite(admin, email, counter_id)
    token = invitation["activationToken"]
    assert token and datetime.fromisoformat(invitation["expiresAt"]) > datetime.now(timezone.utc)
    activation = {"token": token, "password": PASSWORD}
    user = Client()
    if verify_single_use:
        mutate(user, ACTIVATE, 400, activation, csrf=False)
    mutate(user, ACTIVATE, 204, activation)
    if verify_single_use:
        mutate(Client(), ACTIVATE, 400, activation)
    operator = login(email, "operator", BRANCH)
    assert operator.request(OPERATOR, 200)[0]["name"] == name
    return operator, invitation["operator"]["id"]


def register(customer, service_id):
    request = {"serviceId": service_id, "requestId": str(uuid4())}
    return customer.request(f"{branch()}/tickets", 201, "POST", request)[0]


def call(operator, requested_counter_id=None):
    body = {"requestId": str(uuid4())}
    if requested_counter_id is not None:
        body["counterId"] = requested_counter_id
    return mutate(operator, f"{OPERATOR}/call-next", 200, body)


def run():
    if urlsplit(BASE).hostname not in {"127.0.0.1", "::1", "localhost"}:
        raise ValueError("Run the Branch Admin regression against a synthetic loopback API only.")

    anon = Client()
    anon.request(f"{ADMIN}/configuration", 401)
    anon.request(OPERATOR, 401)
    assert anon.request(branch(), 200)[0]["services"] == []
    admin = login("admin@example.invalid", "branchAdmin", BRANCH)
    other = login("other-admin@example.invalid", "branchAdmin", OTHER_BRANCH)
    admin.request(OPERATOR, 403)
    admin.request(f"{branch(branch_id=OTHER_BRANCH)}/admin/context", 403)
    admin.request(f"{branch(OTHER_TENANT)}/admin/context", 403)

    mutate(admin, f"{ADMIN}/services", 400, {"name": "CS", "prefix": "A"}, csrf=False)
    assert anon.request(branch(), 200)[0]["services"] == []
    cs = service(admin, "Customer Service", "A")
    teller = service(admin, "Teller", "B")
    mutate(admin, f"{ADMIN}/services", 409, {"name": "Duplicate", "prefix": " a "})
    foreign_service = service(other, "Kemang Customer Service", "A")
    mutate(admin, f"{ADMIN}/counters", 404, {"name": "Wrong branch", "serviceId": foreign_service["id"]})
    foreign_counter = counter(other, "Loket Kemang", foreign_service["id"])
    mutate(admin, f"{ADMIN}/operators", 404,
           {"email": "foreign-counter@example.invalid", "counterId": foreign_counter["id"]})
    foreign_operator = invite(other, "kemang-operator@example.invalid", foreign_counter["id"])
    mutate(admin, f"{ADMIN}/operators/{foreign_operator['operator']['id']}", 404, method="DELETE")

    cs_one = counter(admin, "Loket CS 1", cs["id"])
    cs_two = counter(admin, "Loket CS 2", cs["id"])
    teller_counter = counter(admin, "Loket Teller", teller["id"])
    configuration, headers = admin.request(f"{ADMIN}/configuration", 200)
    assert "no-store" in headers.get("Cache-Control", "")
    assert {row["id"] for row in configuration["services"]} == {cs["id"], teller["id"]}
    assert {row["id"] for row in configuration["counters"]} == {
        cs_one["id"], cs_two["id"], teller_counter["id"],
    }

    op_one, _ = activate_and_sign_in(admin, "cs1@example.invalid", cs_one["id"], "Loket CS 1")
    op_two, _ = activate_and_sign_in(admin, "cs2@example.invalid", cs_two["id"], "Loket CS 2")
    op_teller, teller_operator_id = activate_and_sign_in(
        admin, "teller@example.invalid", teller_counter["id"], "Loket Teller", verify_single_use=True,
    )
    op_teller.request(f"{ADMIN}/configuration", 403)
    mutate(op_teller, f"{ADMIN}/services", 403, {"name": "Unauthorized", "prefix": "X"})
    operators, _ = admin.request(f"{ADMIN}/operators", 200)
    assert len(operators) == 3
    forbidden_keys = {"activationToken", "token", "password", "passwordHash", "activationTokenHash"}
    assert all(not forbidden_keys.intersection(row) for row in operators)

    assert {row["prefix"] for row in anon.request(branch(), 200)[0]["services"]} == {"A", "B"}
    assert {row["id"] for row in anon.request(branch(branch_id=OTHER_BRANCH), 200)[0]["services"]} == {
        foreign_service["id"],
    }
    assert anon.request(branch(OTHER_TENANT), 200)[0]["services"] == []
    teller_ticket = register(anon, teller["id"])
    first = register(anon, cs["id"])
    second = register(anon, cs["id"])
    assert (teller_ticket["number"], first["number"], second["number"]) == ("B-001", "A-001", "A-002")

    mutate(op_teller, f"{OPERATOR}/call-next", 400, {"requestId": str(uuid4())}, csrf=False)
    assert op_teller.request(OPERATOR, 200)[0]["currentTicket"] is None
    with ThreadPoolExecutor(max_workers=2) as pool:
        pending = [pool.submit(call, operator) for operator in (op_one, op_two)]
        cs_calls = [request.result() for request in pending]
    assert {ticket["id"] for ticket in cs_calls} == {first["id"], second["id"]}
    assert [ticket["counterName"] for ticket in cs_calls] == ["Loket CS 1", "Loket CS 2"]

    ticket = call(op_teller, requested_counter_id=cs_one["id"])
    assert (ticket["id"], ticket["counterName"]) == (teller_ticket["id"], "Loket Teller")
    assert anon.request(f"{branch()}/tickets/{ticket['id']}", 200)[0]["counterName"] == "Loket Teller"
    anon.request(f"{branch(branch_id=OTHER_BRANCH)}/tickets/{ticket['id']}", 404)
    anon.request(f"{branch(OTHER_TENANT)}/tickets/{ticket['id']}", 404)
    display = anon.request(f"{branch()}/display", 200)[0]["currentCalls"]
    assert {call["number"] for call in display} == {"A-001", "A-002", "B-001"}
    assert all(set(call) == {"number", "counterName"} for call in display)
    for scope in (branch(branch_id=OTHER_BRANCH), branch(OTHER_TENANT)):
        assert anon.request(f"{scope}/display", 200)[0]["currentCalls"] == []

    complete = f"{OPERATOR}/tickets/{ticket['id']}/complete"
    mutate(op_one, complete, 404)
    assert mutate(op_teller, complete, 200)["status"] == "completed"
    assert anon.request(f"{branch()}/tickets/{ticket['id']}", 200)[0]["status"] == "completed"

    revoke = f"{ADMIN}/operators/{teller_operator_id}"
    mutate(admin, revoke, 400, method="DELETE", csrf=False)
    op_teller.request(OPERATOR, 200)
    mutate(admin, revoke, 204, method="DELETE")
    op_teller.request(OPERATOR, 401)
    op_teller.request("/api/staff/me", 401)
    op_teller.request(f"{OPERATOR}/call-next", 401, "POST", {"requestId": str(uuid4())})
    updated_operators, _ = admin.request(f"{ADMIN}/operators", 200)
    revoked = next(row for row in updated_operators if row["id"] == teller_operator_id)
    assert revoked["state"] == "revoked" and revoked["counterId"] is None
    print("Branch Admin checks passed: configuration, CSRF, activation, revocation, concurrent calls, and public scope.")


if __name__ == "__main__":
    run()
