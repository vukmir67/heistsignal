<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# HeistSignal project instructions

## Repository context

- This root is the canonical Next.js App Router, React, TypeScript and Tailwind application. Read `README.md` and relevant current notes in `docs/OPERATIONS.md` before changing behavior.
- `src/app/` contains pages, routes and APIs; `src/components/` contains shared UI; `src/lib/` contains domain logic and integrations; `supabase/migrations/` contains database changes; `tests/` contains automated checks; `scripts/` contains local tooling.
- Inspect active source files. Do not restore the outdated `.redesign/src` copy over the application.
- Preserve existing instructions, unrelated work and uncommitted user changes. Make the smallest change that fulfills the request.

## Visual direction

- For requested visual work, aim for a premium dark cinematic fintech design: strong hierarchy, confident typography, restrained depth and purposeful motion.
- This is a visual direction for HeistSignal, not a change to its creator-intelligence product purpose. The current frontend uses a graphite dark theme with restrained green signal accents; preserve this direction and do not perform a global redesign as a side effect of unrelated work.
- Keep the UI professional and text readable, with clear contrast, visible controls and usable data displays.
- Avoid excessive or game-like effects, distracting particles, aggressive glow, constant camera movement and animation that delays access to content.

## Animation stack and implementation

Use the following preferred stack where appropriate and already available in the project:

- GSAP + ScrollTrigger for coordinated timelines, scroll storytelling and justified pinned sections.
- Motion for component transitions, hover states and UI micro-interactions.
- Lenis for smooth scrolling when it improves the experience and preserves navigation and accessibility.
- React Three Fiber + Drei for justified interactive 3D scenes.
- Postprocessing only when its visual benefit justifies its performance cost; keep bloom, glow and distortion restrained.

At inspection on 2026-09-15, these packages are not declared in `package.json`; the current motion component uses browser APIs and the sculpture uses CSS. Do not assume the preferred stack is installed. Verify the manifest, lockfile and existing integrations before importing a library. Reuse the current implementation when sufficient. Dependency installation or replacement must be explicitly requested; do not add or change dependencies merely to satisfy these instructions. Avoid introducing another animation or 3D framework without a strong technical reason.

- Prefer reusable animation components and hooks over duplicated effects. Reuse established UI patterns.
- Prioritize responsiveness, loading speed and smooth interaction over visual effects. Avoid multiple libraries controlling the same property or duplicate animation/scroll loops.
- Lazy-load expensive 3D scenes and assets; provide a readable, usable static loading and unsupported-device fallback.
- Provide mobile/touch fallbacks that reduce expensive effects and do not require hover.
- Respect `prefers-reduced-motion`: remove or simplify nonessential motion, scroll smoothing and camera effects while keeping all content and controls available.
- Clean up timelines, observers, event listeners and rendering resources on unmount and route changes.

## Functional boundaries

- Preserve backend functionality, API contracts, authentication, authorization and existing routes unless explicitly requested otherwise.
- Keep current product workflows, data integrity and live/demo distinctions intact. Visual changes must not alter business logic, quotas, billing or access controls.
- Keep sensitive configuration server-side; never expose or commit secrets.

## Required workflow for application changes

1. Inspect before editing: read applicable instructions, repository status, relevant source, dependencies, scripts and tests. Understand existing behavior and identify affected screens and workflows. For larger changes, outline a short implementation plan.
2. Implement the requested change using established patterns and reusable components/hooks. Preserve unrelated changes and the functional boundaries above.
3. Run the app with the existing `npm run dev` workflow, or use a verified running instance of this checkout. Use an isolated demo/test configuration for checks that could otherwise mutate live data.
4. Perform browser/DevTools visual QA on affected screens. Inspect layout, typography, contrast, animation timing, scroll behavior and loading/fallback states in the running app.
5. Check the browser console, failed network requests and server errors. Fix errors introduced by the change and distinguish existing failures.
6. Check responsive behavior at desktop, tablet and mobile sizes, including touch interaction, overflow and `prefers-reduced-motion` behavior.
7. Verify affected functionality: navigation, forms, relevant authenticated/protected states and product actions. Confirm that APIs, auth and routes still behave as intended. Use suitable test accounts and avoid real purchases or destructive live actions during QA.
8. Run `npm run check` (typecheck, lint, unit/database tests and operations tests), `npm run build`, and `npm run test:http:auto` for application changes. Run additional relevant existing tests when the affected behavior requires them.
9. Review the final diff. Report changed files, behavior, checks performed and their results. If a required check is unavailable, state the blocker and what remains unverified; never claim success without running it.

For documentation-only changes, review the text and diff for accuracy; app startup, browser QA and build/tests are unnecessary unless executable behavior or configuration also changes.
