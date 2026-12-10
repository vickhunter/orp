# Agent instructions for ORP

ORP is the neutral protocol repository. Allagio is only the first implementation; do not add Allagio product onboarding, hosted-service policy, or implementation-specific behavior here.

## Required checks

```bash
npm ci
npm test
cd tools/orp-conformance && npm test
cd ../../site && npm ci && npm test
```

## Invariants

- `SPEC.md` is frozen at the wire level. A wire change requires matching schemas, examples, conformance coverage, and a decision-log entry.
- Do not break existing schema `$id` values or published `allagio.dev/orp/...` compatibility URLs without an explicit versioned migration and redirects.
- The reference host and SDK exist for conformance. They are not the Allagio hosted service.
- Keep implementation-specific extensions out of the protocol unless they are required for interoperability.
- Do not commit credentials.
