"""Sprint 2 smoke and regression checks against a synthetic loopback API.

Provision owner@example.invalid and other-owner@example.invalid for the two test tenants.
Run after branch_admin.py has configured Customer Service and Teller.
"""

from datetime import datetime, timedelta
from urllib.parse import urlencode, urlsplit
from uuid import uuid4
from zoneinfo import ZoneInfo

from staff_access import BASE, BRANCH, OTHER_BRANCH, OTHER_TENANT, PASSWORD, TENANT, Client, branch

OWNER = "/api/staff/owner"
ADMIN_PROFILE = "/api/staff/admin/branch-profile"


def login(email, role, tenant):
    client = Client()
    session, _ = client.login(email, PASSWORD, headers=client.token())
    assert session["role"] == role and session["tenantId"] == tenant, session
    if role == "owner":
        assert session["branchId"] is None and session["branchName"] is None
    return client


def report(client, start, end, branch_id=None, status=200):
    query = {"from": start, "to": end}
    if branch_id:
        query["branchId"] = branch_id
    return client.request(f"{OWNER}/analytics?{urlencode(query)}", status)[0]


def run():
    if urlsplit(BASE).hostname not in {"127.0.0.1", "::1", "localhost"}:
        raise ValueError("Use a synthetic loopback API.")

    anon = Client()
    owner = login("owner@example.invalid", "owner", TENANT)
    other_owner = login("other-owner@example.invalid", "owner", OTHER_TENANT)
    admin = login("admin@example.invalid", "branchAdmin", TENANT)
    anon.request(f"{OWNER}/company", 401)
    admin.request(f"{OWNER}/company", 403)
    admin.request(f"{OWNER}/branches", 403, "POST", {}, admin.token())
    owner.request(ADMIN_PROFILE, 403)
    owner.request("/api/staff/admin/configuration", 403)
    owner.request("/api/staff/operator/counter", 403)
    first = owner.request(f"{OWNER}/company", 200)[0]
    updated = {**first, "name": "Bank Sprint 2", "companyType": "Bank", "email": "private@example.invalid", "theme": "blue"}
    owner.request(f"{OWNER}/company", 400, "PUT", updated)
    owner.request(f"{OWNER}/company", 400, "PUT", {**updated, "logoUrl": "http://example.invalid/logo.png"}, owner.token())
    owner.request(f"{OWNER}/company", 200, "PUT", updated, owner.token())
    assert login("owner@example.invalid", "owner", TENANT).request(f"{OWNER}/company", 200)[0] == updated
    assert other_owner.request(f"{OWNER}/company", 200)[0]["name"] != updated["name"]

    profile = {"name": "Cabang Uji", "email": "branch-private@example.invalid", "hours": "", "timeZone": "Asia/Makassar"}
    created, _ = owner.request(f"{OWNER}/branches", 201, "POST", profile, owner.token())
    created_id = created["id"]
    assert created["hours"] == "" and created["timeZone"] == profile["timeZone"]
    assert created_id in {item["id"] for item in owner.request(f"{OWNER}/branches", 200)[0]}
    assert created_id not in {item["id"] for item in other_owner.request(f"{OWNER}/branches", 200)[0]}
    other_owner.request(f"{OWNER}/branches/{created_id}", 404, "PUT", profile, other_owner.token())
    owner.request(f"{OWNER}/branches/{created_id}", 400, "PUT", {**profile, "timeZone": "unknown"}, owner.token())
    assigned = admin.request(ADMIN_PROFILE, 200)[0]
    assert assigned["id"] == BRANCH
    changed, _ = admin.request(ADMIN_PROFILE, 200, "PUT", {**assigned, "hours": "Senin–Jumat 08.00–16.00"}, admin.token())
    assert changed["hours"] and changed["id"] == BRANCH
    identity, _ = anon.request(f"{branch(branch_id=created_id)}/identity", 200)
    assert identity == {"companyName": updated["name"], "logoUrl": "", "theme": "blue",
                        "branchName": profile["name"], "timeZone": profile["timeZone"]}
    assert anon.request(f"{branch(OTHER_TENANT)}/identity", 200)[0]["companyName"] != updated["name"]
    anon.request(f"{branch(OTHER_TENANT, created_id)}/identity", 404)

    today = datetime.now(ZoneInfo("Asia/Jakarta")).date()
    admin.request(f"{OWNER}/analytics?from={today}&to={today}", 403)
    report(owner, today, today - timedelta(days=1), status=400)
    report(owner, today - timedelta(days=31), today, status=400)
    report(other_owner, today, today, created_id, status=404)
    empty = report(owner, today, today, created_id)
    assert (empty["issued"], empty["completed"], empty["called"], empty["average"], empty["p90"]) == (0, 0, 0, None, None)

    service = next(row for row in anon.request(branch(), 200)[0]["services"] if row["prefix"] == "B")
    before = report(owner, today, today, BRANCH)
    request = {"serviceId": service["id"], "requestId": str(uuid4())}
    ticket, _ = anon.request(f"{branch()}/tickets", 201, "POST", request)
    duplicate, _ = anon.request(f"{branch()}/tickets", 200, "POST", request)
    assert ticket["id"] == duplicate["id"] and ticket["number"].startswith("B-") and ticket["createdAt"]
    anon.request(f"{branch(branch_id=OTHER_BRANCH)}/tickets/{ticket['id']}", 404)

    after = report(owner, today, today, BRANCH)
    assert after["issued"] == before["issued"] + 1 and after["completed"] == before["completed"]
    assert after["issued"] == sum(day["issued"] for day in after["daily"]) == sum(item["issued"] for item in after["branches"])
    assert after["completed"] == sum(day["completed"] for day in after["daily"])
    assert after["called"] and after["average"] >= 0 and after["p90"] >= 0
    all_branches = report(owner, today - timedelta(days=1), today)
    assert len(all_branches["daily"]) == 2
    assert all_branches["issued"] == sum(item["issued"] for item in all_branches["branches"])
    print("Sprint 2 API passed: staff roles, persistence, company isolation, safe public identity, digital ticket, and analytics reconciliation.")


if __name__ == "__main__":
    run()
