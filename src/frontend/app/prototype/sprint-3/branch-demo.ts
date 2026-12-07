"use client";

import { useSyncExternalStore } from "react";

type Ticket = { number: string; arrival: string };
type Counter = { name: string; service: string; active: Ticket | null; waiting: Ticket[]; completed: number };

const fixtures: Counter[] = [
  {
    name: "Teller 1", service: "Teller", completed: 8,
    active: { number: "B-014", arrival: "09.09" },
    waiting: [{ number: "B-015", arrival: "09.12" }, { number: "B-016", arrival: "09.15" }],
  },
  {
    name: "CS 1", service: "Customer Service", completed: 10,
    active: null,
    waiting: [{ number: "A-008", arrival: "09.10" }, { number: "A-009", arrival: "09.16" }],
  },
];
const key = "antree:sprint-3:counters";
const initial = JSON.stringify(fixtures);
let fallback = initial;

function snapshot() {
  try { return localStorage.getItem(key) ?? fallback; }
  catch { return fallback; }
}

function subscribe(refresh: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === null || event.key === key) refresh();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(key, refresh);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(key, refresh);
  };
}

export function useDemoCounters(): Counter[] {
  return JSON.parse(useSyncExternalStore(subscribe, snapshot, () => initial));
}

export function updateDemoCounter(name: string, action: "call" | "complete", expectedNumber: string) {
  const current = JSON.parse(snapshot()) as Counter[];
  const counter = current.find((item) => item.name === name);
  const ticket = action === "complete" ? counter?.active : counter?.waiting[0];
  if (!counter || ticket?.number !== expectedNumber || (action === "call" && counter.active)) return null;
  const updated = action === "complete"
    ? { ...counter, active: null, completed: counter.completed + 1 }
    : { ...counter, active: ticket, waiting: counter.waiting.slice(1) };
  const value = JSON.stringify(current.map((item) => item === counter ? updated : item));
  try { localStorage.setItem(key, value); }
  catch { fallback = value; }
  window.dispatchEvent(new Event(key));
  return ticket;
}
