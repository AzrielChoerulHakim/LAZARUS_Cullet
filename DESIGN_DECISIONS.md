# Design decisions


## Visual polish — 2026-12-17
Improve separation and chromatic legibility of the contour demonstration and make the printed work feel like an exhibition.
Retain the established palette, font families, source attribution, content and all existing interaction logic. This is a scoped composition revision, not a catalogue identity change.

### Source delivery — 2026-12-17
Owner explicitly requested direct main source commit on 2026-12-17 after being informed of incomplete predeployment QA; not a release-ready certification. Automatic deployment may follow.

- Scoped core geometry and interaction passed at 320, 390, 1440 and 844x390; mobile reverse, text resize, spacing and reduced-motion checks passed.
- Formal predeployment gate incomplete; no independent visual verification or full release sign-off.
- User explicitly instructed direct main source commit despite disclosed gaps.
- Rollback baseline: `b9a92b86182b02624da1dd3d7231e89e93cb2bc0`. Revert the polish commit rather than force-push.
