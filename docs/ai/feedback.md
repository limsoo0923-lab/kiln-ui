# Handling Missing Components & Allowed Private Styles

[AI Entry Point](../../AGENTS.md) · [Component Registry](registry.md) · [Static Audit Rules](audit.md)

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

Tables, buttons, badges, forms, layouts, and overlays must always use public Kiln UI components. For approved domain-specific graphics (such as floor plans or part contours), create `.kiln/private-styles.json` at the **audited business directory root** and register each rule by hash (do not create an empty file if none are needed):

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

- `kind` accepts only `domain` (domain-specific graphics) or `temporary` (time-boxed gap with an exit date). Each entry must match the exact file, line, scope, descendant selector, SHA-256, host, and `buildId`, with an unexpired `reviewBy` date.
- Exemptions are never allowed for unknown `.kiln-*` class names, suspected duplicate generic controls (`possible-ui-duplicate`), shared selector overrides (`shared-style-override`), hard-coded colors, or entire CSS files.
