# Business flow

## Proposed pilot journey

The example illustrates confirmed QR entry, tracking, dispatch, and sequential stages. Exact states and exception handling are pending.

```mermaid
flowchart TD
    Setup["Admin configures a branch workflow"] --> QR["Customer scans branch QR"]
    QR --> Register["Register and receive ticket"]
    Register --> Wait["Wait and track status"]
    Wait --> Dispatch["Operator or rule dispatches eligible ticket"]
    Dispatch --> Serve["Counter serves current stage"]
    Serve --> Next{"Another configured stage?"}
    Next -->|Yes| Wait
    Next -->|No| Complete["Complete service"]
```

## Flow template

- Identify scenario, entry channel, actor permissions, branch, and completion condition.
- Record hours, workflow template, device, and required inputs.
- Draw the flow in Mermaid. For each step describe the trigger, actor, and resulting state.
- Document applicable exceptions such as duplicate scans, missed calls, and disconnections.
- Link business rules, acceptance examples, decision owner, and sign-off.
