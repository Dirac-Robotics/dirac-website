# Local design history

The production signup flow and deployment instructions are now documented in [SUNFLOWER-LAUNCH.md](./SUNFLOWER-LAUNCH.md). The notes below record earlier local design iterations; local preview still intentionally sends no emails.

# Sunflower 0.1 local preview

This concept lives on `design/diracsim-prelaunch`, based on `origin/main` at `edea89e`. Nothing has been pushed or deployed. The original working copy is untouched.

## Open the preview

Run `npm run preview:local`, then open:

- Home: http://localhost:3100/
- Existing preview link (same homepage): http://localhost:3100/vision
- Research: http://localhost:3100/research
- Schedule a demo: http://localhost:3100/schedule-demo
- Local waitlist review: http://localhost:3100/preview/waitlist

The mission direction is selected. Both home URLs show one material-focused hero and a centered Sunflower 0.1 signup area, with no empty inter-section spacer. The product is surrounded by 13 unique, deliberately overlapping specimens: cloth, ribbon, spring, hinge, Ethernet cable, wheel/tire, braided cord, lattice, metal foil, bellows, flower, sponge and teddy bear. The rejected ball and apple are not used. Every object is present only once. Phones keep a smaller selection above and below the centered copy.

Scrolling scrubs one authored action per object from released to compressed. It uses absolute scroll position only, so reversing scroll exactly reverses the motion; stopping holds the current pose. There is no velocity impulse, spring rebound or repeating animation. Each illustration has a specific mechanism: cloth and foil curl around measured creases; a ribbon flexes at its bend; the spring and bellows compress axially; the hinge rotates about its pin; the rope bends at its marked crown; the tire's contact patch compresses without moving its rim; foam and lattice yield locally; the flower cups its petals; and the teddy's arm bends at its shoulder. Ethernet release tabs are extracted into separate layers in `public/media/material-rigs/`, leaving the housing and jacket stationary. The bear is shifted up and left, clear of the lattice and signup button.

This is decorative, authored 2.5D motion, not a physically validated simulation. The renderer loads near the product section and only renders after scroll/resize/visibility changes. It caps GPU resolution, reallocates textures when crossing the phone breakpoint, disposes resources and retains the static composition when WebGL is unavailable. Reduced-motion mode does not initialize WebGL.

The Dirac logo and name are larger. Research pages remain in the code, but Research links are hidden from the header and footer for now. The signup and confirmation states share a translucent glass dialog with softly rounded corners, frosted input rows, and only essential fields and copy. Buttons center the label and arrow as one group. Primary actions use a clear capsule lens with a sharp graphite label, restrained reflective rim, shallow shadow and a small orange arrow. A measured SVG displacement map refracts the backdrop at the edge in supporting browsers; a frosted CSS surface is the fallback. The label is outside the filtered surface. No looping shimmer or animated text is used. The footer restores the existing Entrepreneurs First and Transpose Platform backer logos, NVIDIA Inception program membership, and the previous team/advisor affiliations, now including OpenAI. No additional endorsements are implied.

The original material illustrations were generated through the approved Microsoft Foundry GPT Image 2 deployment. The hero is native 3840 × 2160; each specimen is native 1536 × 1536. Optimized WebP files are `public/media/dirac-material-hero-v2.webp`, `dirac-material-fold-v2.webp`, `dirac-material-compression-v2.webp`, and `dirac-material-articulation-v2.webp`. Raw generations are kept in ignored `output/imagegen/material-direction-v2/`. Exact prompts are in `docs/DIRACSIM-IMAGE-PROMPTS.md`. Material stress coloring is illustrative brand art, not a computed simulation or measured result. No imagery was copied from the reference sites.

Image-generation credentials stay in ignored `.env.imagegen.local` and are never loaded by client components. Research remains a plain editorial index, with all papers visibly labeled sample drafts.

## Current light theme

The site uses warm ivory (`#f6f5f1`), charcoal text (`#202326`), neutral secondary text, and the existing bright orange (`#ff7900`). Moonlake's light surfaces informed the palette. The hero has a pale studio background, a dark charcoal robot gripper, and the existing blue/orange materials. The hero is `public/media/dirac-material-hero-light-v4.webp`; specimen filenames end in `-light-v3.webp` or `-light-v4.webp`; the dark v2 assets remain available for comparison. Research, sample papers, the demo page, footer, and glass signup dialog share the light theme. The previous 70svh spacer is now removed, the product section is tighter, and the title and signup copy use Sunflower 0.1. Signup behavior is unchanged.

## Signup workflow in this preview

1. A visitor provides name, email, and company or research lab.
2. The local server validates and saves a pending request in `.local-preview/waitlist/`. This folder is ignored by Git, outside `public`, and local-only. Repeat emails do not create duplicate requests.
3. Open the local review page and approve a request. Up to 100 can be approved.
4. Approval creates an invitation email preview alongside the record. No email is sent and no platform account is provisioned.

The request and approval APIs are disabled in production. The review page is development-only and limited to a local host. The preview server binds to the loopback address. This is deliberately not a public admin system.

## Before a live launch

Replace the filesystem store with durable database tables; use authenticated admin review, rate limiting, and an email delivery queue. Wire the approved invitation to the real platform onboarding URL and provision access. Add a waitlist privacy notice and retention policy. Remove sample research, preview-only messaging, and no-index metadata after choosing the final design.

The local launcher supplies dummy credentials for legacy modules. It does not load credentials from the original working copy. Do not copy the production `.env` here.

## Checks

- `npm run typecheck`
- `npm run lint`
- `npm run build:preview` (uses nonproduction placeholder settings)

The existing assets and account backend remains in the repository for later migration. Old marketing and asset links redirect to the new home or demo page; they are not exposed by the new navigation.

## OpenAI footer mark

Official black wordmark from `https://cdn.openai.com/brand/openai-logos.zip`, linked by `https://openai.com/brand/`. Stored unchanged at `public/brands/openai.svg`. It sits in the existing team/advisor affiliations group.

The current mission headline is “A world where robots learn”, with no final punctuation. The product is Sunflower 0.1 in the page, metadata, signup dialog, and local invitation preview.

The current specimen prompts and saved paths are recorded in `docs/DIRACSIM-IMAGE-PROMPTS.md`. Previous unused versions are preserved for comparison. The approved Foundry credentials remain local and ignored.

## Responsive and motion verification, December 6, 2026

Browser viewport checks: 320×700, 390×844, 430×932, 768×1024, 844×390, 1366×768, 1440×900, 1920×1080 and 2560×1440. Reviewed hero and product screenshots, CTA readability, clipping and horizontal overflow. Corrected the narrow-phone footer grid. Checked the signup dialog on portrait and landscape phones; the short landscape dialog scrolls internally. These are browser viewport checks, not physical-device certification.

Verified animated rendering at phone, laptop and large-desktop widths, live reduced-motion switching and static fallback. The revised motion review confirms pixel-identical artwork at rest and identical screenshots on returning to the same scroll position. The glass edge has a one-row, two-channel-value rasterization variation, which does not affect the artwork. The Ethernet latches were inspected enlarged in released and pressed poses. Resizing both directions between phone and desktop no longer leaves stale texture fragments. The current screenshots and contact sheet are in ignored `output/validation/material-motion-v2/`.

The clear lens treatment was informed by [UIGlass Clear Lens Button](https://uiglass.com/presets/clear-lens-button/), [Readable on Light](https://uiglass.com/presets/readable-on-light/), [Kube's browser lens explanation](https://kube.io/blog/liquid-glass-css-svg/) and [Apple's material guidance](https://developer.apple.com/design/human-interface-guidelines/materials). No external button library or remote runtime asset is required.

Production preview build and typecheck passed. Lint has no errors and one pre-existing unused-variable warning in `lib/auth/entitlements.ts`. No public deployment or Git push was performed.
