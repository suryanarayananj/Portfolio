# Portfolio context

Living brief for this site. Update it when a decision is made. Do not invent biography, employers, or project claims that are not written here.

## Purpose

A personal portfolio for a software engineer who specializes in **AI** and **backend engineering**.

The site should make it easy for a hiring manager, recruiter, or collaborator to understand:

- what this person builds
- where AI and backend work meet in that work
- proof (projects, writing, systems) rather than a generic skill list
- how to get in touch

## Owner

| Field | Status |
| --- | --- |
| Role | Software engineer |
| Focus | AI and backend engineering |
| Name | Not captured yet |
| Location / timezone | Not captured yet |
| Years of experience | Not captured yet |
| Current or recent work | Not captured yet |
| Public links (GitHub, LinkedIn, email, writing) | Not captured yet |

## Audience

Primary: people deciding whether to hire or collaborate (recruiters, engineering managers, founders, other engineers).

Secondary: anyone landing from a resume, LinkedIn, or a talk who wants a deeper look at the work.

## What the site should feel like

- Technical and specific. Name systems, constraints, and outcomes.
- Calm and confident. A working engineer's site, not a template demo.
- AI and backend as one practice: models, data, APIs, reliability, and the product around them.
- Easy to scan on a phone and comfortable to read on a desktop.

## Likely sections

These are a starting map, not a locked information architecture.

1. **Intro** — name, role, one or two sentences on AI + backend, primary call to action.
2. **Selected work** — a few projects with problem, approach, and result.
3. **How I work** — the kind of systems built (APIs, data pipelines, model integration, infra).
4. **Background** — experience in short form, not a full CV dump.
5. **Contact** — email and the public profiles that matter.

## Content we still need

- Full name and how it should appear
- Short bio (2–4 sentences) in the owner's voice
- 3–5 projects worth showing, each with: problem, what was built, stack, outcome
- Experience highlights (companies or independent work, rough dates, scope)
- Links: GitHub, LinkedIn, email, résumé, writing, talks
- Anything that must stay private (employers, metrics, unreleased work)

## Technical direction

The site is an Astro project. Pages live in `src/pages`. The theme control lives in the shared layout and moves between pages without a full reload.

Constraints that already matter:

- This is a personal site. It should be fast, simple to host, and easy to edit.
- Content will change more often than the layout. Writing a new project should not require a redesign.
- No sample-template copy. The earlier Alexa HTML portfolio was only a visual reference and is not the product.

Open choices:

- **Stack** — Astro. Content pages can be added as files in `src/pages`.
- **Content source** — files in the repo (Markdown) or a CMS
- **Hosting** — where it will live and on what domain
- **Interactivity** — how much motion, theme toggle, and project filtering is worth having
- **Contact** — mailto, a form, or a link out

## Decisions log

| Date | Decision | Notes |
| --- | --- | --- |
| 2026-10-23 | Project intent | Personal portfolio for an AI and backend engineer. Stack and content still open. |
| 2026-10-23 | First slice | Blank page. Black and white only, no text. Theme button fixed at the top right: moon in light mode, sun in dark mode. |
| 2026-10-23 | Theme motion | One sun/moon icon. A mask, radius, rays, and rotation animate with the spring from the jfelix dark-mode toggle. |
| 2026-10-24 | Theme spread | Pressing the moon grows a black circle from the icon until the page is dark. Pressing the sun grows a white circle back out. |
| 2026-10-24 | Stack | Astro, with client-side page changes. The sun/moon morph and the circle spread stay as they are. |
| 2026-10-24 | Opening view | First screen follows the preview: nav and intro. The portrait is a circle. Logo, social icons, contact button, and scroll cue are removed. |
| 2026-10-24 | Visual direction | Dark, sparse, monospace paths, inspired by the feel of refact0r.dev. Copy and mark stay original. |
| 2026-10-24 | Theme control | Light and dark switch immediately. The stepped sweep is gone. |
| 2026-10-24 | Music | Top-left music control. Dark mode background is a flat color. |
| 2026-10-24 | Navigation | Path links sit at the top right, just left of the theme word. |
| 2026-10-24 | Music control | Volume slides between the first bar and the last. Music turns off only from the music label. |
| 2026-10-24 | Text | Text on the site cannot be selected. |

## Next conversation

1. Technology: how the site is built and hosted.
2. Content: name, bio, projects, links.
3. Look: references the owner actually likes.
