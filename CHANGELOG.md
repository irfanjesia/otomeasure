# Changelog

All notable changes to OtoMeasure are documented in this file.

This project follows Semantic Versioning.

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

[1.1.1]: https://github.com/irfanjesia/otomeasure/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/irfanjesia/otomeasure/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/irfanjesia/otomeasure/releases/tag/v1.0.0
