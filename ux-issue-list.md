UX Issue List + Suggested Fix

TAKT product prototype — onboarding / setup / TAKT usability improvements

Use Spec.md as the source of truth, but update the product implementation based on the UX issues below.

Do not only respond with analysis.
Please implement the fixes directly in the workspace files.

After each issue group is fixed, summarize:

1. which files changed
2. what behavior changed
3. whether any follow-up work is still needed

⸻

A. Onboarding / setup flow issues

Issue A1 — Step 4 “Set up teams” layout was previously broken

The team setup step previously overflowed and did not handle many trades well.

Required fix

* Make the team setup UI responsive and stable across desktop and narrower widths.
* Do not force all trades into one non-wrapping row.
* Use one of these patterns:
    * horizontally scrollable trade tabs
    * dropdown trade selector
    * split view with trade selector + team list
* Make the form layout resilient:
    * on narrower widths, inputs should stack vertically
    * CTA buttons should not collapse or overflow

Suggested implementation direction

* Keep desktop optimized
* On tablet/smaller widths, switch to stacked form layout
* Show existing teams grouped by selected trade
* Use + Add Team to reveal the form instead of always showing an exposed input row

⸻

Issue A2 — Step 5 TAKT periods CTA is confusing

The CTA “Skip for now” appeared as the main action, which makes the step feel optional even though TAKT periods are core to the product.

Required fix

* The primary CTA on this step must reflect the main expected action.
* “Skip for now” should only be a secondary action.
* Improve CTA logic based on state:
    * before generation: primary CTA = Generate periods
    * after preview/generated data exists: primary CTA = Next
    * optional secondary CTA = Skip for now

Suggested implementation direction

* If the preview table is already populated, show a stronger completion path
* Do not visually emphasize “Skip for now” over the main progression action

⸻

Issue A3 — Final onboarding step should allow going back

The final “ready to schedule” step currently feels like a dead end / lock point and does not allow a normal step-back action.

Required fix

* Add a Back action on the final step
* Keep:
    * Start Scheduling
    * Continue in Setup
* Users should be able to go back to the previous wizard step without leaving the flow

Suggested implementation direction

* Final step should support:
    * Back = previous onboarding step
    * Continue in Setup = open full settings/setup area
    * Start Scheduling = go to calendar

⸻

B. Team model clarity issues

Issue B1 — Team setup may be misunderstood as user-account assignment

The current Team UI could be interpreted as assigning system users into a team, but in this product Team should represent a crew / subcontractor team used for scheduling.

Required fix

* Clarify in UI copy that Teams are work crews / subcontractor groups, not user-account groups
* Do not require linked user accounts in team creation
* Keep Team as an operational scheduling object

Suggested UI copy direction

Use copy closer to:

* “Create site crews or subcontractor teams for each trade.”
* “Teams are used for scheduling and TAKT planning.”
* “Teams are work crews, not user accounts.”

Suggested implementation direction

* Update section description and helper text
* Keep Team schema unchanged unless linked members are explicitly added later as an optional enhancement

⸻

C. TAKT navigation and control issues

Issue C1 — Top navigation in TAKT view previously had no effect

The top navigator (previous / Today / next / visible range label) was not functioning properly in TAKT view.

Required fix

* Ensure previous / next actually update the visible TAKT range
* Ensure Today jumps to the current relevant TAKT range
* Disable left arrow if there is no previous range
* Disable right arrow if there is no next range
* Update the visible range label correctly when navigation changes

Suggested implementation direction

* Use visible TAKT window state
* If all periods are already fully visible, disable both arrows
* If the view shows a subset window, arrows should move that window

⸻

Issue C2 — TAKT needs both “By Location” and “By Team” modes

The product should support two scheduling perspectives.

Required fix

Add TAKT mode toggle:

* By Location
* By Team

Expected behavior

* By Location:
    * rows = location hierarchy
* By Team:
    * rows = teams, grouped in a useful way if needed
* columns = TAKT periods in both modes
* Switching mode must update rendering and empty states correctly

Suggested implementation direction

* Add a segmented control or tabs inside TAKT controls
* Preserve filters and visible period window when switching modes if possible

⸻

Issue C3 — Adjustable TAKT column width is required

Users need better readability control.

Required fix

Provide at least one usable column width control.

Preferred implementation

Start with width presets rather than complex drag-resize:

* Compact
* Default
* Comfortable

Expected behavior

* Affects TAKT columns in both By Location and By Team modes
* Wider widths reveal more event text
* Board remains scrollable and stable

⸻

D. Project-level navigation issues

Issue D1 — Need project switching at the top level

The product needs a clear project switcher so users can move between projects and immediately see different data.

Required fix

Add a project switcher in the top area.
It can be:

* dropdown
* tabs (only if the number of projects stays very small)

Expected behavior

* switching project updates all data below
* selected project persists reasonably
* sample projects should show clearly different setups/data

Suggested implementation direction

* Prefer dropdown for scalability
* Include current project name and maybe quick access to Setup

⸻

E. Location setup usability issues

Issue E1 — “Add child location” does not show which parent is being added under

When adding a child location, the UI does not clearly indicate which parent the new child belongs to.

Required fix

When in “Add child location” mode, clearly show the parent target.

Expected behavior

Show a visible parent context, for example:

* Adding child under: Floor 1
* breadcrumb / tag / info row showing:
    * parent name
    * parent type
    * full path if available

Suggested implementation direction

Add a non-editable parent context block above the input row, such as:

* Parent: Floor 1
* Path: Tower A / Floor 1

If useful, also make the panel title dynamic:

* Add child location under Floor 1

⸻

Issue E2 — Location setup still lacks common presets

The current location setup still relies too much on manual naming and typing.

Required fix

Add more common location type presets.

Suggested preset list

* Building
* Tower
* Floor
* Zone
* Wing
* Unit
* Room
* Area
* Block
* Section

Suggested implementation direction

* type dropdown should include richer construction-friendly presets
* allow free text only if needed, but presets should be the default path

⸻

Issue E3 — Need quick floor generation

Users should not need to type Floor 1, Floor 2, Floor 3 manually one by one.

Required fix

Add a quick-generation tool for common repeating location structures, especially floors.

Expected behavior

Allow user to generate multiple floors at once, for example:

* prefix: Floor
* start: 1
* end: 10
* output:
    * Floor 1
    * Floor 2
    * Floor 3
    * …

Suggested implementation direction

Possible UI:

* Quick add floors
* Fields:
    * Prefix
    * Start number
    * End number
* Optional preview before creation

This should save typing and speed up setup.

⸻

Issue E4 — Need “copy locations from another project”

Reusable setup is important, especially for similar project structures.

Required fix

Add the ability to copy locations from another project.

Expected behavior

* user can choose another project
* import location hierarchy into the current project
* hierarchy should preserve order and parent-child structure
* ideally allow replacing or appending

Suggested implementation direction

Start with a simple version:

* Copy from another project
* choose source project
* copy the full location hierarchy

Optional later:

* choose partial levels
* append vs replace
* include only active locations

⸻

F. Setup page structure issues

Issue F1 — Setup should feel like a real product system, not isolated forms

Currently setup pages still feel somewhat separate and form-like rather than part of a coherent project-configuration flow.

Required fix

Improve setup discoverability and coherence across:

* Project Settings
* Locations
* Trades
* Teams
* Takt Periods

Suggested implementation direction

* Show clearer progress / completion state
* Add helpful empty states per tab
* Add cross-links where useful:
    * “Need teams first? Set up trades”
    * “Need TAKT periods before scheduling”
* Make the overall setup feel guided, not fragmented

⸻

G. Onboarding / empty-state quality issues

Issue G1 — Empty states should guide the next action clearly

Blank or near-blank setup/calendar states should actively guide the user.

Required fix

Improve empty states for:

* no project yet
* no locations yet
* no trades yet
* no teams yet
* no TAKT periods yet
* no events yet

Expected behavior

Each empty state should:

* explain what is missing
* explain why it matters
* offer a clear CTA
* optionally offer sample/demo entry points

⸻

Issue G2 — Sample project should remain available as a learning path

A realistic sample project helps users understand the product faster.

Required fix

Make sure sample project(s) remain easy to access from:

* onboarding
* project switcher
* empty states when relevant

Suggested implementation direction

Include at least one strong sample project and make it obvious that users can explore it without setting everything up manually.

⸻

H. Responsive design issues

Issue H1 — Product should have intentional responsive behavior

The product should support desktop first, but narrower screens must not break layouts.

Required fix

Improve responsive behavior across:

* onboarding wizard
* setup tabs
* team creation
* TAKT board controls
* side panels
* filter areas

Expected behavior

* desktop remains primary
* tablet remains usable
* smaller screens do not visually break
* components wrap/stack intentionally

Suggested implementation direction

* top controls may wrap
* side panel may become overlay/drawer on smaller screens
* filter panel may become drawer-based
* TAKT board should scroll horizontally
* avoid squeezing too many controls into a single row

⸻

I. Implementation request

Please update the actual product in code, not just documentation.

Implementation priorities

1. Fix onboarding flow logic and CTA clarity
2. Fix team setup responsiveness and copy clarity
3. Improve location setup with parent context
4. Add location presets / floor quick generation / copy from project
5. Improve TAKT controls:
    * navigation
    * disabled arrows
    * view mode by Location / by Team
    * column width control
6. Improve project switching and responsive layout
7. Polish empty states and sample project access

Important rules

* Work directly in workspace files
* Do not only update Spec.md
* Reuse the current implementation rather than rebuilding from scratch
* Keep behavior pragmatic and product-oriented
* If some improvements are too large for one pass, implement the smallest useful version first

Required reporting format

After implementation, summarize:

1. files changed
2. UX issues fixed
3. any issues only partially addressed
4. what still needs follow-up

⸻

J. Calendar navigation and project entry UX issues

Issue J1 — Project cards should be clickable entry points

On the project selection page, entering a project should feel more direct. Requiring the user to click a small “Open Calendar” text link is not the most intuitive primary interaction.

Required fix

* Make the project card itself clickable as the primary action to enter the project calendar.
* Keep secondary actions such as `Setup` visible, but do not force the user to rely on a small link for the main path.

Expected behavior

* Clicking anywhere on the main body of a project card opens that project in Calendar.
* `Setup` remains a separate explicit action.
* The clickable affordance should be visually clear.

Suggested implementation direction

* Make the full card surface clickable except for nested action buttons.
* Add hover / focus states so the card clearly behaves like an entry point.
* Keep keyboard accessibility intact.

⸻

Issue J2 — Unassigned event warning lacks enough context

The warning banner above the demo project schedule says that one event is not shown because it is missing a location or TAKT period assignment, but it does not help the user identify which event is affected.

Required fix

* Improve the warning so the user can identify the affected event quickly.

Expected behavior

* The warning should tell the user which event is missing required assignment data.
* If there are multiple events, show a count plus a compact list or an expandable detail.
* Ideally provide a direct action to review or fix the affected item.

Suggested implementation direction

* Show the event title in the warning message, for example:
  * `1 event not shown — “Crane #2 out of service” is missing a location or TAKT period assignment.`
* If multiple events exist, support a `View details` or `Review unassigned events` action.
* Link the warning to the relevant event side panel or filtered list where practical.

⸻

Issue J3 — Day / Week / Month view left time column should be 72px

The left-side time gutter in the Day / Week / Month views should use a more consistent and compact width.

Required fix

* Set the left-side time column width in Day / Week / Month views to 72px.

Expected behavior

* The time gutter width should be visually consistent across these views.
* The rest of the calendar layout should adjust cleanly without breaking alignment.

Suggested implementation direction

* Apply a shared layout token or constant for the time gutter width.
* Use the same width value across Day / Week / Month views unless a strong view-specific reason exists.

⸻

Issue J4 — Calendar Month view date/time text alignment feels visually messy

In Calendar Month view, the date/time-related text does not appear consistently aligned, which makes the layout feel untidy.

Required fix

* Improve the text alignment and spacing in Month view so the header/date information feels cleaner and more consistent.

Expected behavior

* Date-related text should align consistently across columns/cells.
* Typography, spacing, and baseline alignment should feel deliberate and orderly.

Suggested implementation direction

* Review Month view header and cell text alignment.
* Standardize text placement, spacing, and vertical rhythm.
* Ensure the improvements still hold under different content lengths and responsive widths.

⸻


Issue J5 — All calendar views need a quick way to jump to a specific date

Navigating only by previous / next / today is not sufficient. Users should be able to quickly jump to a specific date from any calendar view.

Required fix

* Add a quick date picker / date jump control that works across all views.

Expected behavior

* Day / Week / Month / TAKT views should all support jumping to a chosen date.
* The selected date should update the view correctly:
  * Day → chosen day
  * Week → containing week
  * Month → containing month
  * TAKT → containing or nearest relevant TAKT period window

Suggested implementation direction

* Add a compact date picker control in the top calendar navigation area.
* Keep `Today` and previous / next actions, but complement them with direct date selection.
* For TAKT view, map the selected date to the relevant period window in a predictable way.

⸻

K. Calendar behavior regression issues

Issue K1 — Date picker is not visibly available in the calendar header

The product was expected to support a quick way to jump to a chosen date across all views, but there is currently no clearly visible date picker in the top calendar area.

Required fix

* Add a clearly visible date picker / date jump control in the calendar header.
* Do not hide this behind an invisible input or unclear interaction.

Expected behavior

* Users can immediately see where to click to jump to a specific date.
* The date picker should be available in Day / Week / Month / TAKT views.
* The interaction should be explicit and discoverable.

Suggested implementation direction

* Add a visible date input or date picker trigger in the top navigation area.
* Use a compact but obvious control pattern.
* Keep `Today`, previous, and next controls, but make direct date jumping first-class.

⸻

Issue K2 — Filters currently do not affect the displayed schedule

The Filters UI is present, but changing filter values does not appear to affect the rendered results.

Required fix

* Make filters actually control the displayed data.
* Verify filters work consistently across all calendar views.

Expected behavior

* Changing filters should immediately update the visible schedule.
* The filtered result should be reflected in Day / Week / Month / TAKT views.
* Filter state should remain coherent with the current project and view.

Suggested implementation direction

* Inspect whether filters are only updating UI state but not being applied to the rendered event dataset.
* Ensure the same filtered dataset is passed to all calendar views.
* Confirm project switching and view switching do not silently reset or ignore filter state unless intentionally designed.

⸻

Issue K3 — Multi-day events only render on the start day

When creating a task that spans multiple days, the event currently appears only on the start date instead of visually continuing across the full duration.

Required fix

* Make multi-day events render across all covered days in relevant calendar views.

Expected behavior

* In Day / Week / Month views, a multi-day event should visually appear across the full span of its duration.
* The rendering should communicate that the event continues beyond the start day.
* The event should not look like a single-day item when it actually spans multiple dates.

Suggested implementation direction

* Review the event range mapping logic for Day / Week / Month views.
* Ensure the event is expanded into all overlapping days when building the view model.
* Use a continuation styling pattern where helpful so the start, middle, and end of a multi-day event are understandable.

⸻

L. Implementation request for current regression pass

Please treat the above K-section issues as active bugs, not optional enhancements.

Implementation priorities

1. Add a visible and usable date picker in the calendar header
2. Make filters actually affect rendered data
3. Fix multi-day event rendering across Day / Week / Month views

Important rules

* Verify actual behavior in the running product, not just TypeScript correctness
* Do not mark issues as fixed unless the interaction is visibly working in the UI
* Reuse the existing implementation, but correct the broken behavior end-to-end

Required reporting format

After implementation, summarize:

1. files changed
2. root cause found
3. behavior fixed
4. any remaining known issues