"""ANT-06 checks against the local API with synthetic staff accounts."""

from http.cookiejar import CookieJar
import json
import os
from urllib.error import HTTPError
from urllib.request import HTTPCookieProcessor, Request, build_opener

BASE = os.getenv("ANTREE_TEST_URL", "http://127.0.0.1:5080").rstrip("/")
PASSWORD = os.environ["ANTREE_STAFF_TEST_PASSWORD"]
TENANT = "10000000-0000-4000-8000-000000000001"
BRANCH = "20000000-0000-4000-8000-000000000001"
OTHER_BRANCH = "20000000-0000-4000-8000-000000000002"
OTHER_TENANT = "10000000-0000-4000-8000-000000000002"


class Client:
    def __init__(self):
        self.jar = CookieJar()
        self.opener = build_opener(HTTPCookieProcessor(self.jar))

    def request(self, path, status, method="GET", body=None, headers=None):
        request_headers = dict(headers or {})
        data = None
        if body is not None:
            request_headers["Content-Type"] = "application/json"
            data = json.dumps(body).encode()
        request = Request(BASE + path, data, request_headers, method=method)
        try:
            response = self.opener.open(request, timeout=5)
        except HTTPError as error:
            response = error
        with response:
            raw = response.read()
            assert response.code == status, (path, status, response.code)
            return json.loads(raw) if raw else None, response.headers

    def token(self):
        response, _ = self.request("/api/staff/antiforgery", 200)
        return {"X-CSRF-TOKEN": response["requestToken"]}

    def login(self, email, password, status=200, headers=None):
        return self.request("/api/staff/sign-in", status, "POST",
                            {"email": email, "password": password}, headers)


def branch(tenant=TENANT, branch_id=BRANCH):
    return f"/api/tenants/{tenant}/branches/{branch_id}"


def run():
    admin = Client()
    admin.request("/api/staff/me", 401)
    admin.request(f"{branch()}/admin/context", 401)
    assert admin.request(branch(), 200)[0]["services"]

    admin.login("admin@example.invalid", PASSWORD, status=400)
    token = admin.token()
    wrong, _ = admin.login("admin@example.invalid", "Incorrect password for test", status=401, headers=token)
    missing, _ = admin.login("absent@example.invalid", "Incorrect password for test", status=401, headers=token)
    assert {k: v for k, v in (wrong or {}).items() if k != "traceId"} == {
        k: v for k, v in (missing or {}).items() if k != "traceId"
    }
    admin.request("/api/staff/me", 401)
    context, headers = admin.login("ADMIN@example.invalid", PASSWORD, headers=token)
    assert context == {
        "id": context["id"], "tenantId": TENANT, "branchId": BRANCH,
        "branchName": "Menteng", "role": "branchAdmin",
    }
    cookie = next(value for value in headers.get_all("Set-Cookie") if value.startswith("antree.staff="))
    assert "httponly" in cookie.lower() and "samesite=strict" in cookie.lower()
    assert "no-store" in headers.get("Cache-Control", "")
    assert admin.request("/api/staff/me", 200)[0] == context
    assert admin.request(f"{branch()}/admin/context", 200)[0] == context
    admin.request(f"{branch(OTHER_TENANT)}/admin/context", 403)
    admin.request(f"{branch(branch_id=OTHER_BRANCH)}/admin/context", 403)

    operator = Client()
    role, _ = operator.login("operator@example.invalid", PASSWORD, headers=operator.token())
    assert role["role"] == "operator"
    operator.request(f"{branch()}/admin/context", 403)

    admin.request("/api/staff/sign-out", 400, "POST", headers=token)
    admin.request("/api/staff/me", 200)
    admin.request("/api/staff/sign-out", 204, "POST", headers=admin.token())
    admin.request("/api/staff/me", 401)
    Client().request("/api/staff/me", 401, headers={"Cookie": cookie.split(";", 1)[0]})
    print("Staff access checks passed: credentials, CSRF, tenant and branch scope, role denial, and server-side sign-out.")


if __name__ == "__main__":
    run()
