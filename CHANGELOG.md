# Changelog

All notable changes to OtoMeasure are documented in this file.

This project follows Semantic Versioning.

## [1.3.0] - 2026-12-31

This release focuses on image preparation, annotation refinement, and
measurement consistency across unilateral and bilateral examinations.

### Added

- Image preparation with non-destructive cropping and image quality assessment.
- Circle geometry constraints and touch-friendly proportional resizing controls.
- Live measurement previews during annotation transformations.
- Interactive polygon vertex insertion, selection, and removal.
- Localized freehand boundary refinement with geometry validation.
- Regression coverage for annotation transformations, boundary correction, and measurement consistency.

### Changed

- Improved responsive image preparation and annotation workspace layouts.
- Refined canvas controls, clipboard guidance, and mobile scrolling behavior.
- Preserved independent ear annotations and history during boundary correction.
- Migrated production hosting from GitHub Pages to Firebase Hosting.

### Export compatibility

- PDF report layout, PNG presentation, CSV schema, and clipboard content remain unchanged.
- Measurements and annotated image exports reflect the prepared image and completed annotations.
- Image enhancement remains a viewing adjustment and does not alter exported measurements.

## [1.2.0] - 2026-12-16

This release introduces bilateral examinations, independent ear findings,
unified examination exports, and improvements to responsive usability and
session management.

### Added

- Bilateral examination setup with independent image upload, replacement, and clipboard destination for each ear.
- Independent annotation history, visibility, image enhancement, and measurements for each examined ear.
- Ear navigation and measurement readiness indicators in the otoscopy workspace.
- Bilateral audiometry with independent hearing classifications and optional hearing loss degrees, including partial assessments.
- Combined examination summary with independent left and right ear findings.
- New examination action with confirmation and complete session reset.
- Combined bilateral PDF and CSV exports, with an annotated PNG image for each examined ear.
- Regression coverage for bilateral workflows, export pagination, session isolation, and temporary resource cleanup.

### Changed

- Introduced a Zustand-based examination session store with isolated ear state and shared patient information.
- Unified unilateral and bilateral summary and export workflows.
- Redesigned PDF reports with dedicated ear pages, per-ear audiometry, separate notes pages, and content-aware pagination.
- Improved PDF typography, image alignment, annotation legends, and section spacing.
- Standardized CSV exports with a shared 22-column schema and independent ear-specific audiometry fields.
- Improved desktop, tablet, and mobile workspace layouts, navigation, touch targets, and confirmation dialogs.
- Established a minimum supported layout width of 320px.
- Updated examination instructions to reflect bilateral workflows and partial audiometry.

### Fixed

- Blurry annotation canvas rendering when the device pixel ratio changes.
- Unused layout space and inconsistent panel alignment on smaller screens.
- Annotated image preview flickering when editing patient information.
- Temporary canvas and download resource cleanup on failure.

### Export compatibility

- The CSV schema replaces the previous 29-column format with 22 columns. Existing spreadsheet templates and import scripts may require updates.
- The `examination_side` and `ear_side` fields distinguish examination scope from the ear associated with each row.
- Ear-specific `hearing_classification` and `hearing_loss_degree` fields replace separate left and right audiometry columns. An unassessed ear is represented by `not-assessed` when audiometry was performed.
- Internal annotation identifiers, image dimensions, and the repeated measurement basis text are no longer included in CSV exports.
- Each row represents an individual perforation. Ear-level totals are repeated across rows for the same ear and must not be summed directly.
- Numerical measurement precision is preserved. Area values remain in square pixels (px²), not calibrated physical units.

Examination data remains local to the browser session. Persistent storage,
examination file import and export, and offline application support are not
included in this release.

## [1.1.1] - 2026-12-11

This release focuses on branding and visual identity without changing
annotation behavior, measurement calculations, examination workflows,
or exported clinical data.

### Added

- ICO favicon for browser compatibility.
- Apple touch icon.
- Application icons for future PWA support.
- Branded social preview image.
- Open Graph image and Twitter card metadata.

### Changed

- Introduced a new tympanic membrane-inspired visual identity.
- Updated the application header logo and browser favicon.
- Integrated the new logo into PDF examination reports.
- Refined PDF header logo proportions and alignment.
- Improved social sharing metadata and link previews.

## [1.1.0] - 2026-12-11

### Added

#### Examination workflow

- Structured four-step examination workflow consisting of Setup, Otoscopy, Audiometry, and Summary.
- Optional patient information, including initials, age, sex, examination date, and examination notes.
- Examiner-recorded audiometry findings for the selected examination side.
- Audiometry status, hearing classification, optional degree of hearing loss, and additional notes.
- Examination summary with annotated image preview, measurement breakdown, and findings review.
- Navigation between examination steps while preserving examination data.

#### Image enhancement and workspace productivity

- Non-destructive brightness, contrast, and saturation adjustments.
- Grayscale viewing mode.
- Original image comparison and enhancement reset controls.
- Native fullscreen examination workspace on supported browsers.
- Interactive magnifier with 2×, 3×, and 4× magnification levels.
- Magnifier keyboard shortcut and input compatibility guidance.
- Clipboard-based image upload and replacement.

#### Stylus and touch support

- Standard and pen-only annotation input modes.
- Stylus-exclusive annotation in pen-only mode.
- Single-finger viewport navigation in pen-only mode.
- Two-finger pinch-to-zoom and canvas panning.
- Multi-touch gesture initiation from unused canvas space.
- Additional touch pointer tracking during navigation.
- Application-level accidental touch filtering during active pen interactions.

#### Examination export

- Comprehensive PDF examination reports containing patient information, otoscopic measurements, annotated images, and audiometry findings.
- Structured CSV exports containing examination information and individual perforation measurements.
- Standardized export filenames containing the examination side and local timestamp.
- Automatic inclusion of patient initials in export filenames when provided.
- Dynamic export filename previews and privacy guidance.

### Changed

- Unified examination step layouts and navigation components.
- Improved responsive layouts across desktop, tablet, and mobile devices.
- Improved sticky header, annotation toolbar, and examination navigation behavior.
- Restricted audiometry findings to the selected examination side.
- Preserved annotation history, visibility settings, image enhancements, and input mode throughout the examination session.
- Improved annotation control touch target sizes.
- Improved keyboard shortcut scope and screen reader announcements.
- Improved focus management when navigating between examination steps.
- Consolidated pointer coordinate transformations.
- Extracted canvas pointer routing and magnifier state management into dedicated hooks.
- Standardized code organization, import ordering, and hook declaration grouping.

### Fixed

- Annotation ID generation in insecure browser contexts.
- Unrelated pointer capture loss interrupting active interactions.
- Pointer movement and completion being routed to an incorrect annotation tool.
- Pinch-to-zoom initiation from empty canvas space.
- Premature termination of navigation when additional touch pointers remain active.
- Stale magnifier and polygon previews during touch transitions.
- Confirmation and export dialog content flickering during closing transitions.
- Unexamined ear findings being retained in examination data.
- Inconsistent examination step header typography and progress indicator alignment.
- Potential annotation deletion through keyboard shortcuts outside the image canvas.

### Performance

- Introduced on-demand loading of the Otoscopy, Audiometry, and Summary steps.
- Added accessible loading indicators for lazy-loaded examination steps.
- Reduced the main production JavaScript chunk from 929.48 kB to 300.20 kB.
- Reduced the gzipped main JavaScript chunk from 291.79 kB to 98.21 kB.
- Resolved oversized production chunk warnings without increasing the build warning threshold.

Bundle size measurements refer to the main JavaScript chunk and do not represent the total initial page download.

### Development

- Added contributor guidelines and consistent source code conventions.
- Expanded automated tests for examination information, audiometry, export generation, viewport transformations, image enhancement, magnification, clipboard handling, pointer routing rules, and touch gesture calculations.
- Expanded continuous integration checks for formatting, declaration grouping, linting, unit tests, and production builds.
- Updated project documentation covering examination workflows, supported gestures, privacy considerations, and measurement limitations.

## [1.0.0]

### Added

- Initial release of OtoMeasure.
- Browser-based otoscopic image upload and annotation.
- Left and right ear examination selection.
- Freehand, polygon, and ellipse annotation tools.
- Tympanic membrane and multiple perforation annotations.
- Automatic perforation percentage and remaining membrane calculations.
- Annotation selection, movement, resizing, and polygon vertex editing.
- Annotation history with undo and redo.
- Boundary containment and overlap validation.
- Interactive viewport navigation.
- PDF, CSV, and annotated PNG exports.
- Local browser-based image processing and measurement calculations.

[1.3.0]: https://github.com/irfanjesia/otomeasure/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/irfanjesia/otomeasure/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/irfanjesia/otomeasure/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/irfanjesia/otomeasure/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/irfanjesia/otomeasure/releases/tag/v1.0.0
