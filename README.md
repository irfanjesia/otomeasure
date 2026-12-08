# OtoMeasure

A browser-based tool for measuring tympanic membrane perforation percentages through interactive image annotation.

[Launch OtoMeasure](https://irfanjesia.github.io/otomeasure/)

## Overview

OtoMeasure provides an interactive workspace for annotating otoscopic images, outlining tympanic membrane boundaries, and calculating perforation percentages based on annotated image areas.

All examination image processing and measurements are performed locally in the browser without requiring a backend server.

## Features

### Examination setup

- Left and right ear selection (AS and AD).
- JPG, JPEG, and PNG image support.
- Drag-and-drop image upload.
- Image preview and validation.

### Annotation workspace

- Freehand, polygon, and ellipse drawing tools.
- Pan, zoom, and fit-to-view controls.
- Annotation selection, movement, and resizing.
- Polygon vertex editing.
- Annotation visibility management.
- Undo and redo support.
- Keyboard shortcuts.
- Responsive desktop, tablet, and mobile layout.

### Measurement

- Automatic calculation of annotated areas.
- Support for multiple perforations.
- Perforation and remaining membrane percentages.
- Individual perforation breakdown.
- Boundary containment and intersection validation.
- Real-time measurement updates after annotation changes.

### Export

- Annotated PNG images.
- CSV measurement data.
- PDF examination reports.

## Measurement methodology

The perforation percentage is calculated using the following formula:

**Perforation (%) = (Total perforated area / Total membrane area) × 100**

The total membrane boundary should include the perforated area.

Polygon and freehand areas are calculated using the shoelace formula, while ellipse areas are calculated using π × radiusX × radiusY.

Measurements are based on projected two-dimensional image areas expressed in square pixels.

Hidden annotations remain included in the calculation.

## Technology stack

| Technology     | Purpose                               |
| -------------- | ------------------------------------- |
| React          | User interface                        |
| TypeScript     | Type-safe development                 |
| Vite           | Development server and build tooling  |
| Tailwind CSS   | Styling and responsive layout         |
| shadcn/ui      | UI components                         |
| Base UI        | Accessible UI primitives              |
| Konva          | Interactive canvas rendering          |
| React Konva    | React integration for Konva           |
| Lucide         | Icons                                 |
| jsPDF          | PDF report generation                 |
| Vitest         | Automated testing                     |
| ESLint         | Static code analysis                  |
| Prettier       | Code formatting                       |
| GitHub Actions | Continuous integration and deployment |
| GitHub Pages   | Application hosting                   |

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

| Command             | Description                      |
| ------------------- | -------------------------------- |
| `pnpm dev`          | Start the development server     |
| `pnpm build`        | Build the production application |
| `pnpm preview`      | Preview the production build     |
| `pnpm lint`         | Run ESLint                       |
| `pnpm format`       | Format source files              |
| `pnpm format:check` | Check code formatting            |
| `pnpm test`         | Run automated tests              |

## Project structure

```text
src/
├── assets/
├── components/
│   ├── layout/
│   └── ui/
├── features/
│   ├── examination/
│   ├── annotation/
│   └── export/
├── lib/
├── App.tsx
├── index.css
└── main.tsx
```

The application follows a feature-based architecture, separating examination setup, annotation interactions, measurement calculations, and export functionality.

## Keyboard shortcuts

| Action                      | Shortcut             |
| --------------------------- | -------------------- |
| Select                      | V                    |
| Pan                         | H                    |
| Freehand                    | F                    |
| Polygon                     | P                    |
| Ellipse                     | E                    |
| Finish polygon              | Enter                |
| Remove polygon point        | Backspace            |
| Cancel or exit editing      | Esc                  |
| Delete selected annotation  | Delete               |
| Undo                        | Ctrl/Cmd + Z         |
| Redo                        | Ctrl/Cmd + Shift + Z |
| Alternative redo            | Ctrl/Cmd + Y         |
| Constrain ellipse or resize | Shift + drag         |

Drawing tool shortcuts are available when the image canvas is focused.

## Testing

Automated tests cover:

- Annotation history management.
- Geometry and area calculations.
- Boundary validation.
- Annotation containment and overlap detection.
- Measurement calculations.
- Viewport transformations.
- Keyboard shortcut handling.
- Export data and formatting.

Run the test suite:

```bash
pnpm test
```

## Privacy

OtoMeasure processes examination images locally in the browser.

- Examination images are not uploaded to a server.
- No account or authentication is required.
- Examination data is not persistently stored by the application.
- Exported examination files are downloaded directly to the user's device.

## Deployment

OtoMeasure is deployed to GitHub Pages through GitHub Actions.

The automated workflow validates formatting, linting, tests, and production builds before deploying changes from the main branch.

## Author

**Irfan Jesia Abyakta**

[GitHub](https://github.com/irfanjesia)

---

Copyright © 2026 Irfan Jesia Abyakta.
