// While false, visitors see nothing of Resources: no links, no tutor-profile
// section, and the /resources pages are Not Found. Tutors still write and
// publish them in the Workspace, which says they aren't public yet.
//
// Turning it on also means restoring the Public Site Smoke's Resource checks
// in scripts/smoke/public-site.ts and its definition in GLOSSARY.md, inverting
// the tests that assert the hidden state, and inverting the Workspace Smoke's
// check that a published Resource's public page is Not Found
// (scripts/smoke/workspace-browser.ts). See issue #61.
export const PUBLIC_RESOURCES_ENABLED: boolean = false;

// While false, visitors see nothing of Services (#182): /whats-on and
// /ways-to-learn are Not Found and nothing links to them, and the profile
// keeps its Session rate row, its About (Bio, University, Qualification,
// Support, Availability) and its "Learning with <name>" teaching points.
// Tutors still enter Services in the Workspace, and the API serves them.
//
// Turning it on also means inverting the one test that asserts the hidden
// state: that /whats-on and /ways-to-learn are Not Found, in
// frontend/src/app/route-map.test.ts. No smoke check covers Services yet. The
// rest of launch (the backfill re-run, dropping the Session rate, Bio and
// Support) is step 5 of issue #182.
export const PUBLIC_SERVICES_ENABLED: boolean = false;
