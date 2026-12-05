import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

const base = process.env.ANTREE_TEST_URL ?? "http://127.0.0.1:5080";
const tenant = "10000000-0000-4000-8000-000000000001";
const otherTenant = "10000000-0000-4000-8000-000000000002";
const branch = "20000000-0000-4000-8000-000000000001";
const service = "30000000-0000-4000-8000-000000000001";
const counter = "40000000-0000-4000-8000-000000000001";
const api = `/api/tenants/${tenant}/branches/${branch}`;
const boundary = "\x1e";

async function request(path, expected, data, key) {
  const headers = data === undefined ? {} : { "Content-Type": "application/json" };
  if (key) headers.Authorization = `Pilot ${key}`;
  const response = await fetch(base + path, {
    method: data === undefined ? "GET" : "POST",
    headers,
    body: data === undefined ? undefined : JSON.stringify(data),
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(response.status, expected);
  return response.json();
}

function openHub() {
  const url = new URL("/hubs/queue", base);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(url);
  const inbox = [];
  let nextId = 0;
  socket.addEventListener("message", ({ data }) => {
    for (const frame of String(data).split(boundary).filter(Boolean)) inbox.push(JSON.parse(frame));
  });
  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ protocol: "json", version: 1 }) + boundary);
  }, { once: true });

  async function take(predicate) {
    for (let count = 0; count < 200; count++) {
      const index = inbox.findIndex(predicate);
      if (index >= 0) return inbox.splice(index, 1)[0];
      await delay(25);
    }
    assert.fail("No matching SignalR message arrived.");
  }

  return {
    ready: () => take((frame) => frame.type === undefined),
    async invoke(target, ...args) {
      const invocationId = String(++nextId);
      socket.send(JSON.stringify({ type: 1, invocationId, target, arguments: args }) + boundary);
      return take((frame) => frame.type === 3 && frame.invocationId === invocationId);
    },
    event: () => take(isQueueChange),
    hasEvent: () => inbox.some(isQueueChange),
    close: () => socket.close(),
  };
}

function isQueueChange(frame) {
  return frame.type === 1 && frame.target === "QueueChanged";
}

const display = openHub();
const foreignDisplay = openHub();
const customer = openHub();
try {
  await Promise.all([display.ready(), foreignDisplay.ready(), customer.ready()]);
  assert.equal((await display.invoke("WatchDisplay", tenant, branch)).error, undefined);
  assert.equal((await foreignDisplay.invoke("WatchDisplay", otherTenant, branch)).error, undefined);

  const ticket = await request(`${api}/tickets`, 201, { serviceId: service, requestId: randomUUID() });
  await display.event();
  assert.match((await customer.invoke("WatchTicket", otherTenant, branch, ticket.id)).error, /Ticket not found/);
  assert.equal((await customer.invoke("WatchTicket", tenant, branch, ticket.id)).error, undefined);
  const called = await request(`${api}/counters/${counter}/call-next`, 200, { requestId: randomUUID() }, process.env.Pilot__Operators__0__Key);
  assert.equal(called.id, ticket.id);
  await Promise.all([display.event(), customer.event()]);
  assert.equal((await request(`${api}/tickets/${ticket.id}`, 200)).counterName, "Loket 1");

  customer.close();
  await request(`${api}/counters/${counter}/tickets/${ticket.id}/complete`, 200, {}, process.env.Pilot__Operators__0__Key);
  await display.event();
  const reconnected = openHub();
  try {
    await reconnected.ready();
    assert.equal((await reconnected.invoke("WatchTicket", tenant, branch, ticket.id)).error, undefined);
    assert.equal((await request(`${api}/tickets/${ticket.id}`, 200)).status, "completed");
  } finally {
    reconnected.close();
  }
  assert.equal(foreignDisplay.hasEvent(), false);
  console.log("SignalR checks passed: scoped subscription, committed update, and HTTP recovery on reconnect.");
} finally {
  display.close();
  foreignDisplay.close();
  customer.close();
}
