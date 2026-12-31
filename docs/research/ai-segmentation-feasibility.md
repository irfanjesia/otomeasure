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

## Hosting and Model Distribution

OtoMeasure must remain compatible with the Firebase Spark plan
without requiring paid infrastructure or external inference services.

AI-assisted segmentation must not compromise the availability
of the existing manual examination workflow.

### Firebase Hosting Constraints

- Retain the Firebase Spark plan.
- Maintain zero recurring infrastructure costs.
- Exclude AI model weights from the Firebase deployment.
- Minimize additional application and runtime bundle sizes.
- Monitor hosting storage and data transfer before each release.
- Review production bundle sizes during CI/CD.

### Model Distribution

AI model assets must be distributed independently of the primary
Firebase Hosting deployment.

Candidate distribution providers include GitHub Releases
and Hugging Face.

The final provider must satisfy the following requirements:

- Free model distribution.
- Compatible model redistribution licenses.
- Browser-compatible cross-origin requests.
- Versioned and reproducible model assets.
- Model integrity verification.
- No required user authentication.
- No transmission of patient images.
- Acceptable availability and download performance.

### Distribution Provider Evaluation

GitHub Releases and Hugging Face Hub are the initial candidates
for independent model asset distribution.

| Criterion             | GitHub Releases                       | Hugging Face Hub             |
| --------------------- | ------------------------------------- | ---------------------------- |
| Public distribution   | Free                                  | Free                         |
| Storage               | No total release size limit           | Best-effort public storage   |
| Individual file size  | Under 2 GiB                           | Up to 500 GB                 |
| Bandwidth             | No documented release bandwidth quota | Subject to provider policies |
| Request limits        | General platform restrictions         | Explicit Hub rate limits     |
| Versioning            | Release tags                          | Repository revisions         |
| Browser compatibility | Requires validation                   | Requires validation          |

Hugging Face Hub is the primary candidate for browser-based
model download evaluation.

GitHub Releases remains an alternative candidate.

Provider selection is provisional until direct browser downloads,
cross-origin compatibility, licensing, and download reliability
have been validated.

Model asset requests must:

- Use HTTPS.
- Reference a fixed model version or repository revision.
- Require no user authentication or embedded credentials.
- Verify expected file sizes and SHA-256 checksums.
- Support cancellation and bounded retry behavior.
- Handle provider rate limits and outages gracefully.
- Avoid proxying model downloads through Firebase.
- Avoid transmitting patient or examination information.

Heavy inference runtime assets should also be evaluated for
independent distribution to minimize Firebase data transfer.

No paid provider subscription or external inference service
may be required.

### Model Loading and Caching

- Download model assets only after explicit examiner interaction.
- Lazy-load the inference runtime.
- Cache model assets locally where supported.
- Reuse cached assets across examination sessions.
- Invalidate outdated or incompatible cached models.
- Handle unavailable storage and interrupted downloads gracefully.
- Allow manual examinations without downloading AI assets.

### Hosting Usage Thresholds

The following thresholds are internal monitoring guidelines
based on the 10 GB monthly Firebase Hosting transfer allowance.

| Monthly transfer     | Status                       |
| -------------------- | ---------------------------- |
| Below 5 GB           | Normal                       |
| 5 GB to below 7.5 GB | Monitor closely              |
| 7.5 GB to below 9 GB | Investigate and reduce usage |
| 9 GB or above        | Critical                     |

These thresholds do not replace the provider's actual quotas
or guarantee uninterrupted hosting availability.

### Failure Isolation

Model download, caching, initialization, and inference failures
must remain isolated from the manual examination workflow.

External model provider outages or rate limits must not prevent
image preparation, manual annotation, measurement, or export.

If no suitable free distribution provider is available,
production AI integration must be deferred.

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
- Evaluate independent model distribution providers.
- Verify cross-origin model asset loading.
- Verify model caching and integrity validation.
- Measure additional Firebase-hosted runtime asset sizes.
- Verify manual examination availability during AI failures.

Clinical acceptance criteria must be established with qualified
examiners before production release.

## References

- https://github.com/ChaoningZhang/MobileSAM
- https://github.com/yformer/EfficientSAM
- https://github.com/facebookresearch/segment-anything
- https://onnxruntime.ai/docs/tutorials/web/
- https://firebase.google.com/docs/hosting/usage-quotas-pricing
- https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases
- https://huggingface.co/docs/hub/storage-limits
- https://huggingface.co/docs/hub/rate-limits
- https://huggingface.co/docs/hub/models-downloading

## Feasibility Decision

Status: Pending proof of concept.

Production integration must not proceed until model suitability,
browser performance, licensing, privacy, and measurement
validation requirements have been evaluated.
