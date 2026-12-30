# OtoMeasure

A browser-based tool for measuring tympanic membrane perforation percentages through interactive image annotation.

[Launch OtoMeasure](https://otomeasure.web.app/)

## Overview

OtoMeasure provides an interactive workspace for annotating otoscopic images, outlining tympanic membrane boundaries, and calculating perforation percentages based on annotated image areas.

The application supports a structured unilateral and bilateral examination workflow that combines otoscopic measurements, optional patient information, examiner-recorded audiometry findings, and examination review.

All examination image processing and measurements are performed locally in the browser without requiring a backend server.

## Features

### Examination setup

- Left ear (AS), right ear (AD), and bilateral (AU) examination selection.
- Independent image upload and validation for each examined ear.
- JPG, JPEG, and PNG image support.
- Drag-and-drop image upload.
- Responsive image preview and validation.
- Structured multi-step examination workflow.
- Minimum supported layout width of 320px.
- Consistent responsive layouts and persistent examination navigation.
- Direct image pasting from the clipboard using Ctrl/Cmd + V.
- Clipboard-based image replacement with the same validation as file uploads.
- Explicit clipboard destination selection for bilateral examinations.

### Patient information

- Optional patient initials.
- Patient age in years or months.
- Patient sex.
- Examination date.
- Examination notes.
- Input validation.

### Annotation workspace

- Freehand, polygon, and ellipse drawing tools.
- Pan, zoom, and fit-to-view controls.
- Annotation selection, movement, and resizing.
- Polygon vertex movement, insertion, and removal.
- Localized freehand boundary refinement with zoom-aware precision.
- Circle drawing and proportion-preserving resizing controls.
- Live measurement previews during annotation transformations.
- Annotation visibility management.
- Undo and redo support.
- Keyboard shortcuts.
- Responsive desktop, tablet, and mobile layout.
- Independent ear annotations, undo/redo history, and measurements in bilateral examinations.
- Ear switching with measurement readiness indicators.

### Image preparation

- Non-destructive image cropping and crop reset before annotation.
- Image quality assessment to support manual image review.
- Independent image preparation for each examined ear.

Cropping changes the image region used for annotation and measurement.
Image quality assessment provides guidance only and does not establish
clinical suitability or diagnostic accuracy.

### Image enhancement

- Adjustable brightness, contrast, and saturation.
- Optional grayscale viewing mode.
- Instant comparison between original and enhanced images.
- One-click reset to default enhancement settings.
- Collapsible enhancement controls.
- Independent enhancement settings for each ear, preserved throughout the examination session.

Image enhancements are non-destructive viewing adjustments. They do not
modify the original examination image, annotation coordinates, or measurement
calculations.

Examination summary previews, PDF reports, and annotated PNG exports use
the prepared examination image with completed annotation boundaries,
regardless of the active enhancement settings.

### Workspace productivity

- Native fullscreen examination mode on supported browsers.
- Expanded annotation workspace with surrounding application elements hidden.
- Interactive magnifier with 2×, 3×, and 4× magnification levels.
- Pointer-following magnifier for mouse and supported pen input.
- Magnifier rendering that reflects the current image enhancement settings and visible annotations.
- Independent magnification without changing the canvas zoom or viewport position.
- Keyboard shortcut support for toggling the magnifier.
- Automatic fullscreen exit when navigating away from the annotation workspace.

Fullscreen mode and magnification are viewing aids that do not modify
the original examination image, annotation coordinates, measurement
calculations, or exported results.

### Stylus and touch support

- Standard and pen-only annotation input modes.
- Mouse, stylus, and single-finger annotation in standard mode.
- Stylus-exclusive annotation input in pen-only mode.
- Single-finger canvas navigation in pen-only mode without changing the selected drawing tool.
- Two-finger pinch-to-zoom and canvas panning.
- Cancellation of unfinished touch annotations when transitioning to supported multi-touch gestures.
- Automatic transition from two-finger navigation to single-finger panning.
- Pointer ownership tracking to prevent unrelated input from interrupting active interactions.
- Accidental touch filtering during active pen interactions.
- Input mode settings preserved throughout the examination session.
- Input mode switching restricted during active annotation and viewport interactions.
- Multi-touch gesture initiation from empty canvas space in standard mode.
- Additional touch pointer tracking to prevent premature navigation termination.

Viewport navigation does not modify annotation coordinates, completed
annotation history, measurement calculations, or exported results.

### Measurement

- Automatic calculation of annotated areas.
- Support for multiple perforations.
- Perforation and remaining membrane percentages.
- Individual perforation breakdown.
- Boundary containment and intersection validation.
- Real-time measurement updates after annotation changes.

### Audiometry

- Optional audiometry examination for either or both examined ears.
- Independent hearing classification and optional degree of hearing loss per ear.
- Partial bilateral assessment: at least one ear must be assessed when audiometry is performed; the other may remain not assessed.
- Audiometry status and additional notes.
- Validation of findings for the selected examination mode.
- Confirmation before clearing recorded findings.
- Examiner-controlled findings without automatic audiogram interpretation.

### Examination summary

- Patient information review and editing.
- Annotated otoscopic image previews for each examined ear.
- Perforation percentage visualization.
- Individual perforation measurement breakdown.
- Independent audiometry findings review for each examined ear.
- Navigation to previous examination steps.
- Validation feedback before exporting.
- Responsive examination summary layout.
- Start a new examination with confirmation and complete session reset.

### Export

- Unified PDF reports with dedicated pages for each examined ear, per-ear audiometry findings, and separate shared notes pages.
- Content-aware PDF pagination for multiple perforations and long notes.
- Structured CSV examination data using a shared 22-column schema.
- Annotated PNG images at the prepared image resolution, one per examined ear.
- Standardized filenames containing the examination side and local export timestamp.
- Automatic inclusion of patient initials in filenames when provided.
- Dynamic filename preview before exporting.
- Local file generation without server-side processing.

CSV exports contain one row per perforation, with `examination_side` identifying the
examination mode and `ear_side` identifying the measured ear. Ear-level totals and
shared examination information repeat across rows; do not sum repeated ear totals.
Numerical values retain full precision, and areas are expressed in square pixels.
For performed audiometry, an unassessed ear is represented by `not-assessed`.

The v1.2.0 CSV schema replaces the previous 29-column format with 22 columns.
Existing spreadsheet templates and import scripts may require updates.

All completed annotations are included in exported measurements and annotated images, regardless of their visibility in the workspace.

## Examination workflow

1. **Setup** — Select the examination side and upload an otoscopic image for each examined ear.
2. **Otoscopy** — Annotate the tympanic membrane and perforations independently for each ear.
3. **Audiometry** — Optionally record examiner-determined hearing findings for the examined ears.
4. **Summary** — Review patient information, measurements, and audiometry findings before exporting. Start a new examination when ready.

## Measurement methodology

The perforation percentage is calculated using the following formula:

**Perforation (%) = (Total perforated area / Total membrane area) × 100**

The total membrane boundary should include the perforated area.

Polygon and freehand areas are calculated using the shoelace formula, while ellipse areas are calculated using π × radiusX × radiusY.

Measurements are based on projected two-dimensional image areas expressed in square pixels.

Hidden annotations remain included in the calculation.

### Measurement limitations

- Measurements depend on image quality and the accuracy of manual annotations.
- Projected image areas do not represent calibrated physical surface areas.
- Image perspective and distortion may affect measurement results.
- Audiometry findings are manually recorded by the examiner.
- Bilateral examinations calculate measurements independently for each ear; percentages are not combined across ears.
- Clinical validation is required before clinical reliance.

OtoMeasure is intended to assist examination and documentation, not to provide automated medical diagnoses or replace clinical judgment.

Image enhancement controls are intended to assist manual visual inspection.
Adjustments may alter the appearance of anatomical features and should not
be interpreted as improving diagnostic or measurement accuracy. Examiners
should compare enhanced views with the original image when identifying
annotation boundaries.

Magnification enlarges the existing rendered image and does not recover
anatomical detail beyond the available source image resolution.

Fullscreen availability and clipboard image support depend on the browser
and operating system. Clipboard images may be re-encoded before reaching
the application. Direct file upload is recommended when preserving the
original image file is important.

The magnifier currently supports mouse and supported pen pointer input.
Touch-based magnifier interaction is not supported.

Stylus and multi-touch support depend on browser, operating system, and
device compatibility. Stylus-specific input requires the browser to
recognize the device as a pen pointer.

Application-level touch filtering helps prevent accidental interactions
during active pen strokes but does not guarantee hardware-level palm
rejection.

In standard mode, two-finger navigation can begin from an active annotation
interaction or from unused space within the image canvas. Unfinished
annotation interactions are cancelled when transitioning to multi-touch
navigation, while completed annotations remain unchanged.

Pressure-sensitive drawing and stylus-specific hardware shortcuts are not
supported.

## Technology stack

| Technology       | Purpose                                    |
| ---------------- | ------------------------------------------ |
| React            | User interface                             |
| TypeScript       | Type-safe development                      |
| Vite             | Development server and build tooling       |
| Tailwind CSS     | Styling and responsive layout              |
| shadcn/ui        | UI components                              |
| Base UI          | Accessible UI primitives                   |
| Konva            | Interactive canvas rendering               |
| React Konva      | React integration for Konva                |
| Zustand          | Examination session state management       |
| Lucide           | Icons                                      |
| jsPDF            | PDF report generation                      |
| Vitest           | Automated testing                          |
| ESLint           | Static analysis and convention enforcement |
| Prettier         | Code formatting                            |
| GitHub Actions   | Continuous integration and deployment      |
| Firebase Hosting | Static application hosting                 |

## Getting started

### Prerequisites

- Node.js — version specified in `.nvmrc`.
- pnpm — version specified in `package.json`.

### Installation

Clone the repository:

```bash
git clone https://github.com/irfanjesia/otomeasure.git
cd otomeasure
```

Install dependencies:

```bash
pnpm install --frozen-lockfile
```

Start the development server:

```bash
pnpm dev
```

Open the local URL displayed in the terminal.

## Development commands

| Command                         | Description                      |
| ------------------------------- | -------------------------------- |
| `pnpm dev`                      | Start the development server     |
| `pnpm build`                    | Build the production application |
| `pnpm preview`                  | Preview the production build     |
| `pnpm lint`                     | Run ESLint                       |
| `pnpm format`                   | Format project files             |
| `pnpm format:check`             | Check code formatting            |
| `pnpm group:declarations`       | Apply hook declaration grouping  |
| `pnpm group:declarations:check` | Check hook declaration grouping  |
| `pnpm test`                     | Run automated tests              |

## Project structure

```text
otomeasure/
├── .github/
│   └── workflows/
├── public/
├── scripts/
│   └── group-declarations.mjs
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── layout/
│   │   └── ui/
│   ├── features/
│   │   ├── annotation/
│   │   ├── audiometry/
│   │   ├── examination/
│   │   └── export/
│   ├── hooks/
│   ├── lib/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .firebaserc
├── CHANGELOG.md
├── CONTRIBUTING.md
├── firebase.json
└── README.md
```

The application follows a feature-based architecture, separating examination management, annotation interactions, measurement calculations, audiometry findings, and export functionality. Examination sessions use an isolated Zustand store for shared information and independent ear state. Measurements are derived from annotations rather than persisted separately.

## Keyboard shortcuts

| Action                      | Shortcut             |
| --------------------------- | -------------------- |
| Select                      | V                    |
| Pan                         | H                    |
| Freehand                    | F                    |
| Polygon                     | P                    |
| Ellipse                     | E                    |
| Toggle magnifier            | M                    |
| Finish polygon              | Enter                |
| Remove polygon point        | Backspace            |
| Cancel or exit editing      | Esc                  |
| Delete selected annotation  | Delete               |
| Undo                        | Ctrl/Cmd + Z         |
| Redo                        | Ctrl/Cmd + Shift + Z |
| Alternative redo            | Ctrl/Cmd + Y         |
| Constrain ellipse or resize | Shift + drag         |

Tool selection, magnifier, and annotation deletion shortcuts require focus
on the image canvas.

## Input modes and gestures

| Interaction               | Standard mode        | Pen-only mode |
| ------------------------- | -------------------- | ------------- |
| Mouse annotation          | Supported            | Disabled      |
| Stylus annotation         | Supported            | Supported     |
| Single-finger annotation  | Supported            | Disabled      |
| Mouse panning             | Pan tool             | Pan tool      |
| Single-finger panning     | Pan tool             | Any tool      |
| Two-finger pinch-to-zoom  | Supported transition | Supported     |
| Two-finger panning        | Supported transition | Supported     |
| Touch during a pen stroke | Ignored              | Ignored       |

Standard mode is selected by default. Pen-only mode is intended for
examiners who prefer using a compatible stylus for annotation while
navigating the image with touch gestures.

The first two registered touch pointers control pinch-to-zoom and panning.
Additional touch pointers are tracked without directly affecting viewport
transformations. When a controlling pointer is released, the next available
pointer takes its place.

When only one tracked touch pointer remains, it continues navigating the
viewport. Normal annotation input resumes after all tracked touch pointers
are released.

## Testing

Automated tests cover:

- Annotation history management.
- Geometry and area calculations.
- Polygon vertex insertion and removal, and localized freehand refinement.
- Annotation transformation previews, history, and measurement consistency.
- Boundary validation.
- Annotation containment and overlap detection.
- Measurement calculations.
- Viewport and pointer coordinate transformations.
- Keyboard shortcut handling.
- Patient information validation and normalization.
- Audiometry validation, normalization, and state transitions.
- Examination-side-specific audiometry validation, including partial bilateral findings.
- Independent bilateral ear state, annotation history, and examination reset.
- Cross-mode PDF and CSV export consistency.
- Temporary image and download resource cleanup.
- Exclusion of unexamined ear findings from export data.
- Examination export snapshot creation and validation.
- Export data normalization and snapshot independence.
- CSV formatting and numerical precision.
- CSV spreadsheet formula injection mitigation.
- PDF report generation and pagination.
- Export filename generation and sanitization.
- Image enhancement defaults and independent settings initialization.
- Image enhancement adjustment normalization and range validation.
- Image enhancement filter generation.
- Active enhancement detection.
- Magnifier settings initialization and supported magnification validation.
- Magnifier coordinate conversion and effective scale calculations.
- Magnifier viewport placement and image boundary detection.
- Clipboard image extraction, fallback handling, and non-image filtering.
- Annotation input settings and independent settings initialization.
- Pointer type normalization and input mode routing.
- Pointer routing during active pen interactions.
- Touch gesture midpoint, distance, and translation calculations.
- Pinch scale factor calculations and invalid distance handling.
- Annotation UUID generation and insecure-context fallback compatibility.

Run the test suite:

```bash
pnpm test
```

## Privacy

OtoMeasure processes examination images and examination information locally in the browser.

- Examination images and examination information are not uploaded to a server.
- No account or authentication is required.
- Patient information and audiometry findings are retained in memory during the examination session.
- Examination data is not persistently stored by the application.
- Starting a new examination clears the current session after confirmation; previously downloaded files are unaffected.
- Reloading or closing the application may discard unexported examination data.
- Exported examination files are downloaded directly to the user's device.
- PDF and CSV exports include recorded patient information and audiometry findings.
- Patient initials are automatically included in export filenames when provided.
- PNG exports do not add patient information to the image itself, but the original image may contain identifying information.

Exported files may contain confidential examination information. Omitting patient initials does not guarantee that an exported file is anonymous.

Users are responsible for the appropriate handling, sharing, and storage of examination data and exported files.

Clipboard image handling is limited to user-initiated paste events during
examination setup. Pasted images are processed locally using the same
validation pipeline as uploaded images.

## Deployment

OtoMeasure is hosted on Firebase Hosting using the Spark plan and deployed
through GitHub Actions.

The production application is available at
[otomeasure.web.app](https://otomeasure.web.app/).

The automated workflow validates:

- Code formatting.
- Declaration grouping.
- ESLint rules.
- Unit tests.
- Production builds.

Pull requests targeting the main branch or release branches undergo
validation. Production deployment is restricted to the main branch
outside pull request events.

The validated production build is deployed as static files from the
`dist/` directory.

Firebase is used exclusively for static application hosting. No Firebase
SDK, authentication, database, or backend service is required.
All examination data processing remains local to the browser.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release notes and notable changes
across application versions.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines, coding conventions, project organization, validation requirements, and the Git workflow.

## Author

**Irfan Jesia Abyakta**

[GitHub](https://github.com/irfanjesia)

---

Copyright © 2026 Irfan Jesia Abyakta.
