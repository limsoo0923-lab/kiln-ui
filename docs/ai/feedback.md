# Handling Missing Components & Allowed Private Styles

[AI Entry Point](../../AGENTS.md) · [Component Registry](registry.md) · [Static Audit Rules](audit.md) · [Component Spec](../SPEC.md) · [Public Contract](public.json)

## Classify the Gap First

| What You Found | Action for the Integrating Agent | Private UI CSS Allowed? |
|---|---|---|
| Existing component or composition solves it | Reuse it directly and wire your business data and callbacks | No |
| Missing in installed copy, exists in another version | Note the version difference and propose an upgrade or composition; do not swap the bundle unasked | No |
| Implemented, but docs, entry point, or example missing | Log a doc gap; follow public evidence if present, otherwise mark as unverified | No |
| Component exists but has a bug | Record minimal repro, impact, version, and expected behavior; fix it in the shared library | No — never patch over shared selectors |
| Missing generic capability | Log the gap, evaluate composition, variant, or new component; finish unaffected work first | Only temporary exceptions reviewed when no composition works |
| Domain-specific graphic or canvas | Log purpose and scope; read 100% of tokens from `--kiln-*` and keep surrounding controls standard | Yes — small set of exact, registered rules |

## Log Gaps in Your Project (`.kiln/feedback.md`)

```md
### GAP-001 · Short task summary
- Status & type: Pending review / version, docs, bug, composition, variant, new component, domain graphic
- Environment: project code, page, host, version, buildId, owner
- Repro & evaluation: public APIs checked, compositions tried, specific limitation, proposed fix
- Current plan: private rule ID, review date (`reviewBy`), removal condition (`exit`)
```

## Register Domain-Specific Styles (`.kiln/private-styles.json`)

Tables, buttons, badges, forms, layouts, and overlays must always use public Kiln UI components. For approved domain-specific graphics (such as floor plans or part contours), register each individual rule as a JSON array entry (do not create an empty file if none are needed).

**File discovery priority** (`applyReviews()` in `scripts/audit-policy.mjs`):
1. `<audited-base>/.kiln/private-styles.json`
2. `<configRoot>/.kiln/private-styles.json` (when using `--config` or auto-discovered `.kiln/audit.json` in a parent directory)

```json
[
  {
    "id": "GAP-001-R1",
    "kind": "domain",
    "owner": "owning-team",
    "purpose": "Part contour needs to indicate machining direction",
    "scope": ".shop-drawing",
    "file": "drawing.css",
    "selector": ".shop-drawing .contour",
    "line": 1,
    "sha256": "copy the sha256 reported for this private-style by audit-plugin.mjs",
    "host": "web",
    "buildId": "copy buildId from the installed manifest.json",
    "reviewBy": "YYYY-MM-DD",
    "exit": "remove when the diagram is retired or covered by a shared component"
  }
]
```

### Exact Schema Validation Rules

Every field is strictly validated by `audit-policy.mjs`. Any failure produces an `invalid-exception` error:

| Field | Required Constraint |
| --- | --- |
| `id` | Unique within the file; must match `^GAP-\d+-R\d+$`. |
| `kind` | Must be `"domain"` (domain-specific graphics) or `"temporary"` (time-boxed gap with exit plan). |
| `owner`, `purpose`, `exit` | Non-empty strings. |
| `scope` | Single CSS class selector matching `^\.[a-zA-Z][\w-]*$` (no `*`, spaces, or combinators). |
| `file` | Non-empty path relative to `<configRoot>` (or `<audited-base>`). Must **not** contain `*` or `..`. |
| `selector` | Must start with `scope + " "` (descendant selector inside `scope`, never the scope alone or a global selector). |
| `line` | Positive integer (`>= 1`, 1-based line number of the rule). |
| `sha256` | Exact 64-character lowercase hex digest reported by `audit-plugin.mjs` for that trimmed rule block. |
| `host` | Must match the audited `--host` (`"web"` or `"wp"`). |
| `buildId` | Must match the installed `manifest.json` `buildId` (update when upgrading Kiln UI). |
| `reviewBy` | `YYYY-MM-DD` date that is **not expired** (`reviewBy >= today` in UTC ISO date). |

> **Line-shift warning:** Because entries bind to exact `line` + `sha256`, adding or removing lines **above** a registered CSS rule shifts its line number and triggers a `stale-exception` error. Update `line` (and `sha256` if edited) in `.kiln/private-styles.json` whenever the file shifts.

## Rules That Can Never Be Exempted

`.kiln/private-styles.json` can **only** waive individual `private-style` warnings. It can **never** exempt:

- `unknown-kiln-class` (invented `.kiln-*` classes or `wpOnly` classes on `--host web`)
- `shared-style-override` (selectors touching `.kiln-`, `[data-kiln-`, bare elements, or `--kiln-host-top` on `--host wp`)
- `unsafe-kiln-link-override` (`.kiln-admin a` outside `:where(...)`)
- `possible-ui-duplicate` (custom selectors containing `btn`, `button`, `modal`, `badge`, `drawer`, `input`, `card`, `table`, `toast`, `sidebar`, `select`, `dropdown`)
- `hardcoded-color` (`#hex`, `rgb(a)`, `hsl(a)` values)
- `hardcoded-ui-size` (`px` layout/radius/font/shadow values)
- `custom-css-bloat` (> 30 non-token CSS lines in a file)
- Entire CSS files or globs (one rule block per entry only)
