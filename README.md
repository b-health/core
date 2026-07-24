# @b-health/core

Shared **value objects** for B.Health services — small, pure, dependency-free
validators and normalizers used by more than one service. Extracting them here
keeps a single source of truth instead of copies that drift apart per repo.

## What belongs here

Pure primitives only: a function inspects or transforms a value and returns a
result. **No** state, **no** secrets, **no** external SDKs, **no** error classes
or loggers. If it needs configuration or talks to a provider, it does not belong
in this package.

## Install

Consumed as a pinned git dependency (no registry, no tokens):

```bash
npm install "github:b-health/core#v1.0.0"
```

The compiled output ships in the tag (`dist/` is committed), so installs work
with `--ignore-scripts`.

## Usage

```ts
import { Phone, EMail, DNI } from "@b-health/core";

Phone.isValid("3513290031");          // true  — 10-digit local form
Phone.normalize("+54 9 3513290031");  // "3513290031"      (patient keyspace)
Phone.toWaCanonical("3513290031");    // "543513290031"    (WhatsApp keyspace)

EMail.isValid("user@example.com");    // true
DNI.isValid("12345678");              // true
```

### Exports

| Export | Purpose |
|---|---|
| `Phone` | AR phone validation + local / WhatsApp canonical forms |
| `EMail` | email validation |
| `DNI` | AR national ID validation |
| `Sex` | `M` / `F` / `O` validation |
| `URL` | localhost / http(s) / S3 checks, path extraction |
| `Number` | numeric coercion, mode |
| `Text` | undefined-tolerant case + trimming helpers |
| `Base64` | base64 / data-URL validation and image extension |
| `CheckValue` | type/emptiness guards (building block for the above) |

## Development

```bash
npm install
npm run build   # compiles src → dist
npm test
```

`dist/` is committed on purpose. CI rebuilds and fails if the committed output
is stale, so the tag always ships a matching compile.

## Releasing

Merge to `master` with [Conventional Commits](https://www.conventionalcommits.org/);
the release workflow bumps the version, rebuilds, tags and publishes a GitHub
release automatically:

- `feat:` → minor
- `fix:` / other → patch
- `type!:` or `BREAKING CHANGE:` in the body → major

Consumers upgrade explicitly: `npm install "github:b-health/core#vX.Y.Z"`.
Never re-tag a released version; never depend on `#master`.
