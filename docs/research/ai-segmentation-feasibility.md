# AI Segmentation Feasibility

## Overview

OtoMeasure v1.4.0 explores browser-based AI-assisted tympanic
membrane and perforation segmentation.

AI-generated boundaries are examiner-reviewed suggestions,
not automatic clinical findings.

## Objectives

- Reduce manual boundary annotation effort.
- Preserve examiner control over all measurements.
- Perform inference entirely on the user's device.
- Maintain compatibility with free static hosting.
- Preserve unilateral and bilateral examination workflows.
- Preserve existing export formats and content contracts.

## Candidate Models

| Model                    | Evaluation status              |
| ------------------------ | ------------------------------ |
| MobileSAM                | Primary candidate              |
| EfficientSAM             | Alternative candidate          |
| Original SAM             | Reference only                 |
| Otoscopy-specific models | Further investigation required |

MobileSAM is the initial candidate for interactive,
prompt-guided segmentation.

Final model selection depends on licensing, model size,
browser compatibility, performance, and segmentation quality.

## Proposed Runtime

- ONNX Runtime Web
- WebGPU acceleration where supported
- WebAssembly fallback
- Lazy-loaded model assets
- Background inference where supported
- No backend or external inference API

## Annotation Integration

Segmentation suggestions must remain separate from committed
annotations until explicitly accepted by the examiner.

Accepted suggestions must:

- Use the existing annotation coordinate space.
- Be represented as editable polygon annotations.
- Pass geometry and relationship validation.
- Participate in the existing annotation history.
- Remain independent for each examined ear.

Rejected or cancelled suggestions must not modify measurements,
annotation history, or exported findings.

## Privacy and Safety

- Patient images must not leave the user's device.
- AI output must not be treated as a diagnosis.
- AI suggestions must require explicit examiner acceptance.
- Manual annotation must remain available at all times.
- Model failures must not interrupt manual examinations.
- Model scores must not be presented as clinical confidence.
- Stale results must be discarded after image or ear changes.

## Preliminary Engineering Targets

| Metric                             | Target                |
| ---------------------------------- | --------------------- |
| Combined model download            | Ideally 30 MB or less |
| Initial application model download | None                  |
| Desktop image encoding             | 5 seconds or less     |
| Mobile image encoding              | 15 seconds or less    |
| Subsequent prompt inference        | 2 seconds or less     |
| Patient image transmission         | None                  |
| Unreviewed measurement changes     | None                  |
| Export contract changes            | None                  |

These targets are provisional and subject to prototype results.

## Evaluation Plan

- Verify model and weight redistribution licenses.
- Measure actual model and runtime download sizes.
- Verify browser execution provider compatibility.
- Benchmark inference latency and memory consumption.
- Evaluate membrane and perforation segmentation separately.
- Compare suggestions with examiner-annotated reference images.
- Measure Dice, IoU, and perforation percentage error.
- Evaluate boundary simplification and geometry preservation.
- Evaluate examiner correction effort and rejection frequency.
- Verify Firebase Hosting quota compatibility.

Clinical acceptance criteria must be established with qualified
examiners before production release.

## References

- https://github.com/ChaoningZhang/MobileSAM
- https://github.com/yformer/EfficientSAM
- https://github.com/facebookresearch/segment-anything
- https://onnxruntime.ai/docs/tutorials/web/
- https://firebase.google.com/docs/hosting/usage-quotas-pricing

## Feasibility Decision

Status: Pending proof of concept.

Production integration must not proceed until model suitability,
browser performance, licensing, privacy, and measurement
validation requirements have been evaluated.
