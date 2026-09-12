# Portfolio scroll experience

The portfolio is a single Astro route with seven independently maintained section
components in `src/components/sections`. Existing React islands remain mounted as
the visitor scrolls, preserving avatar and form state.

`SectionPanel.astro` provides the shared section surface, numbering, spacing, and
accessible anchor. Keep the IDs `hero`, `about`, `skills`, `experience`, `stats`,
`projects`, and `contact` stable for existing links.

`ScrollOrchestrator.astro` renders section navigation and initializes
`src/scripts/scroll-experience.ts`. Native document scrolling drives GSAP
ScrollTrigger timelines; wheel and touch events are not intercepted. On desktop,
the Hero stage is pinned for 60% of a viewport without generated pin spacing.
About is pulled behind that stage and crossfades on the same scrubbed timeline,
so it fully covers the viewport when the pin releases. Later desktop sections are
sticky stacked scenes: each incoming opaque surface slides over the still-present
outgoing scene while their content animations share the same scroll range. Smaller screens use
natural document flow. Reduced motion disables GSAP choreography and
continuous avatar/particle animation. Without JavaScript the content remains in
ordinary document flow.

Use `data-reveal` on an outer wrapper for scroll reveals. Avoid animating the
same transform or opacity properties as the React text-disintegration spans or
interactive card content. Projects have separate perspective wrappers. The
scroll controller cleans up its media contexts and event listeners on reentry.

Explicit navigation updates the URL and focus. Passive scrolling updates the
section indicator and progress bar without adding browser history entries.
The existing contact form still needs a submission backend, and coding metrics
and project destinations retain their existing placeholder data.

## Local verification

- `npm run build`
- `npm run dev -- --background`
- `npm run astro -- dev status` / `npm run astro -- dev logs`
- `npm run astro -- dev stop`

Check the desktop Hero-to-About pin and crossfade, each of the seven anchors,
browser Back/Forward and reload on an anchor, avatar dragging and return behavior,
card hover/focus, and form values after leaving and returning. Check mobile and
short viewports for readable content and no horizontal overflow, and verify
reduced motion and JavaScript-disabled rendering separately.
