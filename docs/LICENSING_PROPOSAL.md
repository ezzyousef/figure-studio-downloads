# Licensing proposal for this downloads repository (DRAFT, not in force)

Status: a draft for the owner. No `LICENSE` file has been added and no open-source licence is proposed. Figure Studio is proprietary. This repository today has no licence file, which in law means all rights reserved by default but gives visitors no stated terms.

## What the existing EULA says (read-only review of the app repo, `packaging/LICENSE.txt`)

- Copyright 2026 Ezzeldien Yousef, all rights reserved. Figure Studio is not free software and is not public.
- Licensed, not sold, to one named person at a time; personal, non-exclusive, non-transferable; one copy on the computer it is activated on (1.1, 1.2).
- No expiry unless the licence file states one; works offline (1.3).
- Tied to one computer; on replacing it, write to the author for a free replacement licence, no limit on how often (1.4).
- Forbidden uses in clause 2 (for example using the licence on another computer). Third-party parts keep their own licences (clause 3, with `THIRD-PARTY-NOTICES.txt`). Your work is yours (4). Privacy description (5). No warranty (8), limited liability (9), termination (10), governing law (11).
- Observations for the owner: the EULA names two personal email addresses (this page uses a placeholder instead); clause 13 says licences are issued free to colleagues and collaborators, which may not match every distribution case; and the installer is the place the EULA is shown, so the page says the terms are those shown by the installer. A lawyer should review governing law and liability wording. This is not legal advice.

## Proposed wording for this repository (to be approved)

> **Figure Studio downloads. Copyright 2026 Ezzeldien Yousef. All rights reserved.**
>
> This repository contains the download page, release manifest, test tooling and documentation for Figure Studio. The Figure Studio software itself is proprietary and is licensed under its End User Licence Agreement, shown by the installer; downloading an installer from this repository does not grant a licence to use it. The page text, manifest format, scripts and documentation here may be read and used to verify downloads, but may not be copied, redistributed or modified except as the owner permits in writing. Third-party material in this repository (fonts, listed below) remains under its own licence, which takes precedence for that material. This repository and its releases are provided without warranty.

Decision for the owner: keep "all rights reserved" as above, or publish the scripts (`tools/`, `tests/`) under a permissive licence while keeping the installers proprietary. Choosing is the owner's; none is applied.

## Third-party notices (proposed `THIRD-PARTY-NOTICES` text)

### Fonts shipped in `fonts/` (SIL Open Font License 1.1; full text in `fonts/LICENSE-*.txt`)

| Font | Source package | Copyright line (from the package licence file) |
|---|---|---|
| Newsreader (Regular, Italic, SemiBold, Latin subset) | `@fontsource/newsreader` 5.3.0 | Copyright 2020 The Newsreader Project Authors (http://github.com/productiontype/Newsreader) |
| IBM Plex Sans (Regular, SemiBold, Latin subset) | `@fontsource/ibm-plex-sans` 5.3.0 | Copyright 2019 IBM Corp. All rights reserved. |
| IBM Plex Mono (Regular, Latin subset) | `@fontsource/ibm-plex-mono` 5.3.0 | Copyright 2017 IBM Corp. All rights reserved. |

The OFL allows bundling and use with other software provided the copyright notice and licence are kept and the fonts are not sold on their own. The files are unmodified subsets as distributed by Fontsource. Check: Reserved Font Names, if any, are stated in each licence file; no font was renamed or altered by this repository.

### Development dependencies (used only to run tests locally; not shipped, not loaded by the page)

| Package | Version | Licence |
|---|---|---|
| axe-core | 4.10.2 | MPL-2.0 |
| html-validate | 9.5.5 | MIT |
| puppeteer-core | 24.4.0 | Apache-2.0 |
| (transitive packages) | see `package-lock.json` | each package carries its own licence; not individually reviewed |

The application's own third-party notices (Qt under LGPL-3.0 and others) belong to the application repository and installer, not to this one.
