# ADR 002 · Feature-oriented frontend Clean Architecture

## Status

Accepted by the Product Owner for the Antree frontend.

## Decision

Next.js App Router owns route entry points and adapter selection. Organize interactive application code by feature. The queue feature separates domain types, application ports, infrastructure adapters, and presentation.

```mermaid
flowchart TD
    App["Next.js route and adapter selection"] --> View["Presentation"]
    App --> Infra["Mock or HTTP and SignalR adapter"]
    View --> Ports["Application ports"]
    Infra --> Ports
    Ports --> Domain["Domain types"]
```

Use separate customer, operator, and display ports to keep response fields scoped to each role. Keep per-view state in React. Fetch the authoritative HTTP snapshot after SignalR events and rejoin the subscription after reconnect. A periodic HTTP refresh covers delivery gaps.

By default, Vercel previews use synthetic browser-local storage. The first API integration is local and uses the backend's Development-only operator grant. Production identity remains a backend decision. Keep production queue rules in the .NET service.

## Verification

Build the Next.js app and type-check the feature. Exercise the browser-based demo and the API mode. Validate Teller registration, dispatch, expected destination, completion, and reconnect across separate browser profiles.
