# Design System Specification: The Quiet Curator

## 1. Overview & Creative North Star
The Creative North Star for this design system is **"The Digital Sanctuary."** 

In a world of high-velocity feeds and aggressive UI, this system prioritizes the "Sanctuary" over the "Storefront." We are moving beyond standard Material or Human Interface patterns to create a bespoke, high-end editorial experience. This is achieved through **Organic Asymmetry** and **Intentional Breathing Room**. 

Unlike rigid, grid-locked apps, this system utilizes generous whitespace and overlapping tonal layers to guide the eye. We treat the interface not as a screen of buttons, but as a digital desk—a calm, physical-feeling space where knowledge is curated, not just consumed.

---

## 2. Colors & Tonal Depth
The palette is rooted in a sophisticated interplay of deep navy (`primary`: #091426) and airy neutrals. The goal is to create a sense of vastness and calm.

### The "No-Line" Rule
To achieve a premium, seamless aesthetic, **1px solid borders are strictly prohibited for sectioning.** Traditional dividers clutter the mind. Instead, define boundaries through:
*   **Background Shifts:** Transitioning from `surface` (#f9f9f9) to `surface-container-low` (#f3f3f3).
*   **Tonal Transitions:** Using the `surface-container` tiers to denote change in context.

### Surface Hierarchy & Nesting
Treat the UI as a series of nested layers.
*   **Level 0 (The Desk):** `surface` (#f9f9f9).
*   **Level 1 (The Folder):** `surface-container-low` (#f3f3f3) for grouping related modules.
*   **Level 2 (The Note):** `surface-container-lowest` (#ffffff) for individual interactive cards.

### The "Glass & Gradient" Rule
Floating elements (like a navigation bar or a "Quick Note" fab) should utilize **Glassmorphism**. Use a semi-transparent `surface-container-lowest` with a `backdrop-blur` of 20px. 
*   **Signature Textures:** For high-impact CTAs, use a subtle linear gradient from `primary` (#091426) to `primary_container` (#1e293b) at a 135-degree angle. This adds a "soul" to the component that flat color cannot replicate.

---

## 3. Typography: Editorial Authority
We utilize a dual-type system to balance utility with the beauty of literature.

*   **Display & Headline (Newsreader):** Use the Serif family for all content-heavy moments. `display-lg` (3.5rem) should be used for chapter titles or deep-focus headings. The serif typeface provides an authoritative, "bookish" feel that encourages slower, more thoughtful reading.
*   **UI & Utility (Inter):** Use the Sans-serif family for "the machine"—labels, buttons, and navigation. Inter is used for `title-sm` through `label-sm` to ensure maximum legibility at small scales.

**The Hierarchy Rule:** Headlines should never be "just bold." Use `headline-lg` with a tighter `letter-spacing` (-0.02em) to create a high-end, masthead feel.

---

## 4. Elevation & Depth
In this system, depth is a function of light and layering, not artificial drop shadows.

### The Layering Principle
Depth is achieved by "stacking" the surface-container tiers. Place a `surface-container-lowest` card on a `surface-container-low` section. This creates a soft, natural "lift" without visual noise.

### Ambient Shadows
Where floating depth is required (e.g., a primary action button or an active modal), use **Ambient Shadows**:
*   **Color:** 8% opacity of `on_surface` (#1a1c1c).
*   **Blur:** 24px - 40px (extra-diffused).
*   **Offset:** y: 8px.
*   *Note: Never use pure black (#000) for shadows; they must be tinted by the surface color.*

### The "Ghost Border" Fallback
If accessibility requires a container boundary, use a **Ghost Border**:
*   Token: `outline-variant` (#c5c6cd) at 15% opacity. It should be felt, not seen.

---

## 5. Components

### Cards & Knowledge Containers
*   **Structure:** No borders. Use `roundedness.xl` (1.5rem) for main content cards.
*   **Spacing:** Content within cards must use `spacing.4` (1.4rem) as a minimum internal padding.
*   **Separation:** Forbid the use of divider lines. Separate list items using `spacing.2` (0.7rem) of vertical white space or a subtle background shift to `surface-container-high` on hover/press.

### Buttons (The "Soft-Touch" Action)
*   **Primary:** Fill with `primary` (#091426), text in `on_primary` (#ffffff). Shape: `roundedness.full`.
*   **Secondary:** Fill with `secondary_container` (#d3e2ed), text in `on_secondary_container` (#56656e).
*   **Tertiary:** Text-only in `primary`. No background unless hovered. Use for low-emphasis actions like "Cancel" or "Skip."

### Input Fields
*   **Style:** Abandon the "box" look. Use a `surface-container-low` fill with a `roundedness.md` (0.75rem).
*   **Active State:** Transition the background to `surface-container-lowest` and apply a 1px "Ghost Border" using `surface_tint`.

### Navigation Bar (The Floating Dock)
The bottom navigation should not be pinned to the bottom of the screen. It should be a floating dock using **Glassmorphism** (semi-transparent `surface` with backdrop blur) and `roundedness.full`. This makes the app feel like a modern OS rather than a legacy mobile site.

---

## 6. Do's and Don'ts

### Do:
*   **Use Asymmetric Margins:** Give more space to the top of a heading than the bottom (`spacing.8` top / `spacing.3` bottom) to create an editorial flow.
*   **Leverage E-paper Mode:** For long-form reading, switch to `beige` (#F4ECD8) background and `sepia` (#704214) text. This reduces eye strain and signals a "deep work" mode.
*   **Embrace Negative Space:** If a screen feels "empty," it is likely working. Avoid the urge to fill white space with decorative elements.

### Don't:
*   **Don't use 100% Black:** Even in Dark Mode, use `deep_greys` (#121212) to maintain a soft, premium feel.
*   **Don't use 1px Dividers:** They fragment the user’s focus. Use the `spacing.px` scale only for the most critical architectural separations.
*   **Don't over-animate:** Transitions should be "slow and heavy," using a standard cubic-bezier (0.4, 0, 0.2, 1) to mimic the turning of a high-quality paper page.

```sh
npm install -g serve
serve -l 3001
```