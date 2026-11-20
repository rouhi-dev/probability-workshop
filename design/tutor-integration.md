# Tutor integration — the external dependency

The platform tutors without any external service. This document describes the
**optional** model path: what it needs, what it must never be given, and what the
product does when it is absent.

## What works with no dependency at all

The default provider is `authored`. It serves the progressive hints written for
each exercise and the strategy blocks written for each assignment problem. This
is not a placeholder — it is the project's existing teaching content, and it is
the reason the product is usable offline.

In this mode:

- The guidance ladder works: a Socratic prompt, then authored hints in order,
  then the full sequence, then the direct answer.
- The Socratic rung does **not** serve a hint in disguise. It asks the learner to
  locate where their reasoning stalled. That is a real move and needs no model.
- The panel says, in every state, which kind of help answered.

## What the model path requires

**A proxy service that you run.** Not a model vendor's API directly.

The reason is that this is a static site with no backend. A key placed in this
page would be readable by anyone who opens it. The build is tested to contain no
credential, no model host, and no default endpoint.

| Requirement | Detail |
|---|---|
| **You provide** | An HTTPS endpoint accepting `POST` with a JSON body |
| **The key lives** | On that server, never in this page |
| **Configured via** | The tutor panel's disclosure, stored in local progress state |
| **Default** | Empty. With no endpoint set, **no request leaves the page** |

### Request

```
POST <your endpoint>
Content-Type: application/json

{
  "level":     "socratic" | "hint" | "stepwise" | "direct",
  "context":   { "kind": "exercise" | "assignment", "itemId": "1-1" },
  "work":      "<the learner's own text, verbatim>",
  "hintsUsed": 2,
  "policy":    { "revealSolution": false, "language": "fa" }
}
```

### Response

```
{
  "text": "<guidance, in Persian>",
  "observations": [
    {
      "decisionPoint": "chose the wrong partition",
      "dimension":     "reasoning quality",
      "verdict":       false,
      "errorKind":     "conceptual" | "slip" | null,
      "targets":       ["exp"]
    }
  ]
}
```

`observations` is optional. Anything in it is recorded with provenance
**`inferred`**, carries lower diagnosticity than observed work, and the learner
can dispute it. A disputed inference never counts against them and never becomes
confirmed by silence.

## The policy the proxy must honour

`policy.revealSolution` is `false` on every rung below `direct`. A proxy that
ignores it and returns the full answer breaks the product's central educational
rule, and the platform cannot detect that it has happened.

This is the one part of the contract that is enforced by convention rather than
by code, and it is the reason the model path is optional rather than default.

## Failure behaviour

- Endpoint unreachable, non-2xx, or malformed → falls back to the authored
  provider and labels the answer *"سرویس مدل در دسترس نبود"*.
- The learner is never left with nothing.

## What asking costs the learner's record

Guidance changes what later evidence means, so it is written into the ledger:

| Rung | Effect |
|---|---|
| `socratic` | Nothing. A question reveals nothing, so it is not assistance |
| `hint`, `stepwise` | Increments assistance; later success is no longer unaided |
| `direct` | Records the solution as seen. **Burns the item** — it can never again supply independent evidence |

The direct rung asks for confirmation before it does this, and says why.

## Security posture, and how it changed

The published site previously contained **no outbound call of any kind**, pinned
by a build test. The tutor boundary narrowed that guarantee to: exactly one call
site, guarded by learner-supplied configuration, with `XMLHttpRequest`,
`WebSocket` and `sendBeacon` still forbidden outright, and no credential, model
host or default endpoint in the build. Those are all pinned by tests in
`tests/build.test.mjs`.

This is a real weakening of a previously absolute property, recorded here so it
is visible rather than discovered later.
