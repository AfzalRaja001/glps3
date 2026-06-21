# Implementation Plan: Automated Photo Identification and Classification for Traffic Violations

## 1. Purpose

This document is the source-of-truth implementation plan for the project. Any prototype, code, dataset work, model selection, dashboard feature, or deployment decision should be checked against this plan first.

The goal is to build a scalable, production-grade, computer vision based traffic image analysis system that can:

- Process photographic traffic evidence.
- Detect vehicles, riders, drivers, pedestrians, number plates, traffic lights, and road zones.
- Identify and classify violations.
- Extract license plate details.
- Generate annotated, auditable evidence.
- Support analytics, reporting, and human review.
- Improve over time through reviewer feedback and active learning.

The strongest submission positioning is:

> The system is not only an object detector. It is a highly-scalable, law-aware traffic violation engine that converts raw traffic images into explainable, reviewable evidence. Powered by Triton/TensorRT inference for real-time processing, a modern Next.js dashboard for human-in-the-loop validation, and an Active Learning loop to continuously self-improve, it provides an end-to-end, auditable solution.

## 2. Problem Understanding

Traffic enforcement images are difficult because they vary heavily by camera angle, lighting, traffic density, road layout, weather, and image quality. A purely black-box classifier is risky because it cannot reliably explain why a violation was detected.

The system should therefore use a hybrid approach:

1. Detect objects and scene elements using computer vision models.
2. Associate related objects, such as riders with two-wheelers and plates with vehicles.
3. Use camera-specific road-zone calibration for stop lines, no-parking zones, and lane direction.
4. Apply explicit violation rules.
5. Produce confidence-scored evidence for review.

This makes the solution more practical, auditable, and deployable.

## 3. Core Product Scope

### Required Features

The first complete prototype must support:

- Image preprocessing.
- Vehicle and road user detection.
- Vehicle category classification.
- Violation detection for:
  - Helmet non-compliance.
  - Seatbelt non-compliance.
  - Triple riding.
  - Wrong-side driving.
  - Stop-line violation.
  - Red-light violation.
  - Illegal parking.
- Violation classification with confidence scores.
- License plate detection and OCR.
- Annotated evidence image generation.
- Metadata storage with timestamp, camera ID, violation type, and confidence.
- Searchable records.
- Basic analytics and summary reports.
- Model and system evaluation using accuracy, precision, recall, F1-score, mAP, OCR accuracy, and latency.

### Production-Grade Expectations

The project should be designed for eventual deployment, not just notebook output. Production concerns include:

- Modular services.
- Clear APIs.
- Versioned models.
- Configurable camera calibration.
- Human review for uncertain cases.
- Original image preservation.
- Evidence hashing and audit trails.
- Monitoring and logging.
- Scalable batch and near-real-time processing.
- Secure access control.
- Data privacy and retention policies.

## 4. High-Level Architecture

Recommended architecture:

```text
Traffic Image / Camera Feed
        |
        v
Ingestion Service
        |
        v
Image Quality + Preprocessing Pipeline
        |
        v
Computer Vision Inference Pipeline
        |
        +--> Object Detection
        +--> Plate Detection
        +--> OCR
        +--> Helmet / Seatbelt Classifiers
        +--> Pose / Rider Association
        |
        v
Scene Understanding Layer
        |
        +--> Camera Calibration
        +--> Road Zone Mapping
        +--> Object Association
        +--> Vehicle Direction Estimation
        |
        v
ViolationGraph Rule Engine
        |
        v
Evidence Generation Service
        |
        +--> Annotated Image
        +--> Crops
        +--> JSON Metadata
        +--> Confidence Explanation
        +--> Evidence Hash
        |
        v
Review Dashboard + Analytics
        |
        v
Human Review Feedback
        |
        v
Active Learning Dataset Queue
```

## 5. Recommended Tech Stack

### Backend

- Python and Node.js.
- **FastAPI / Express.js**: Lightweight API producer framework for endpoint management.
- **Prisma ORM**: Used to systematically manage PostgreSQL schema migrations, provide a fully-typed auto-generated database client, and streamline database seeding via robust `seed.ts` capabilities.
- **Distributed Execution Queue**: Redis-backed producer/worker architecture for asynchronous, parallel task handling.
- **PostgreSQL**: Relational database for metadata, tracking sessions, and audit trails.
- **Object Storage**: Local/cloud storage (S3-compatible) for original/annotated images and evidence crops.
- **Redis**: Queue broker, task tracking, and low-latency cache for short-lived tracking states.

### Computer Vision & High-Performance Inference

- **Inference Engine**: Distributed architecture utilizing high-performance C++ worker nodes (utilizing Triton Inference Server or C++ runtime bindings with LibTorch/TensorRT/ONNX Runtime). This design avoids Python's GIL bottlenecks and delivers maximum GPU/hardware acceleration.
- **YOLO11**: For real-time vehicle, rider, helmet, license plate, and traffic light detection.
- **YOLO Segmentation**: Or polygon masks for stop lines, lanes, and no-parking zones.
- **YOLO Pose**: Lightweight pose estimation for rider counting.
- **PaddleOCR / TensorRT OCR**: For accelerated number plate character recognition.
- **OpenCV C++ / Python**: For spatial analysis, camera calibration transforms, and image quality scoring.

Official references to recheck before final implementation:

- Ultralytics YOLO docs: https://docs.ultralytics.com/
- PaddleOCR docs: https://www.paddleocr.ai/latest/en/index.html
- Open Images dataset: https://storage.googleapis.com/openimages/web/index.html
- BDD100K paper: https://arxiv.org/abs/1805.04687
- W3C PROV overview for provenance ideas: https://www.w3.org/TR/prov-overview/

### Frontend

- **Next.js**: React-based frontend dashboard using modern TailwindCSS and Outfit/Inter fonts.
- **Dashboard UI**: Visualizer for temporal tracking, review queue, interactive camera calibration editor, analytics cards, and feedback interface.

### Deployment & IDE Integration

- **Docker / Docker Compose**: Multi-container stack optimized for local development and hot-reloading within the Antigravity IDE.
- **NVIDIA Container Toolkit**: Confirmed GPU passthrough configuration for hardware-accelerated model serving.
- **Kubernetes**: Scalable orchestrator for production worker replicas.

## 6. Data Strategy

The problem statement does not provide a dataset, so the submission must include a realistic data plan.

### Stage 1: Bootstrap With Public Data & ORM Seeding

Use public datasets for pretraining, testing, and synthetic scenario construction:

- **COCO and Open Images**: For vehicles, persons, bicycles, and motorcycles.
- **BDD100K**: For traffic scenes, day/night variation, weather, and road context.
- **Public License Plate Datasets**: For OCR bootstrapping.
- **Systematic ORM Migration Plan**: Use **Prisma** migrations to initialize and manage the PostgreSQL database schema programmatically. This ensures deterministic database state and fully-typed data access across both development and production environments.
- **Relational Data Seeding Script**: Implement a dedicated seeder script (`db:seed`) that parses public datasets (such as COCO or Open Images annotations) and populates the relational tables (`cameras`, `images`, `detections`, `violations`, `reviews`) with mock violations, annotations, and camera calibration details. This enables immediate testing and integration of the Next.js frontend dashboard without waiting for the inference workers to be fully online.

### Stage 2: Create A Hackathon Validation Set

Build a small, curated dataset manually:

- 30 to 50 images per violation class.
- 20 to 40 non-violation images.
- 20 difficult images covering night, rain, blur, glare, shadows, occlusion, and dense traffic.
- Include Indian road contexts where possible.

Recommended annotation tools:

- CVAT.
- Label Studio.
- Roboflow.

Label types:

- Bounding boxes: vehicle, rider, helmet, head, plate, traffic light, pedestrian.
- Vehicle category.
- Violation class.
- Road zones for calibrated demo images.
- OCR ground truth for plates.

### Stage 3: Synthetic And Augmented Data

Use augmentation to improve robustness:

- Brightness and contrast variation.
- Motion blur.
- Rain/fog overlays.
- JPEG compression artifacts.
- Random occlusion.
- Shadow simulation.
- Perspective transforms.
- Plate crop degradation and super-resolution experiments.

Synthetic data should be used mainly for robustness testing and rare-case augmentation, not as the only validation source.

### Stage 4: Active Learning Loop & Retraining pipeline

After the dashboard exists:

- **Review-Driven Corrections**: Save every human reviewer decision. Corrected coordinates, classes, and license plates are logged directly into the `reviews` table.
- **Automated Dataset Exporter Service**: Integrate an automated background exporter service that periodically queries the `reviews` table for corrected entries (where `decision = 'corrected'`), matches them with their original images, and formats them into the standard YOLO PyTorch dataset directory structure:
  - Automatically translates bounding boxes to normalized float coordinates: `<class_id> <x_center> <y_center> <width> <height>`.
  - Creates the standard Ultralytics directory tree (`images/train`, `labels/train`, `images/val`, `labels/val`) and outputs a `dataset.yaml` file.
- **Retraining Trigger**: Provide an API endpoint or cron job to upload the exported dataset packages directly to the active learning queue, bridging the gap between manual corrections and automated fine-tuning loops.
- **Selection Prioritization**: Focus active learning exports on cases where prediction confidence is low (e.g., $0.60$ to $0.84$) or where rules disagree.

## 7. Image Preprocessing Plan

Preprocessing should be adaptive. Do not apply every enhancement to every image because excessive enhancement can reduce model accuracy.

### Image Quality Assessment

For each image, compute:

- Brightness score.
- Contrast score.
- Blur score using Laplacian variance.
- Noise estimate.
- Plate visibility score.
- Resolution and compression quality.

Output:

```json
{
  "quality_score": 0.82,
  "low_light": false,
  "motion_blur": true,
  "ocr_quality": "medium"
}
```

### Enhancement Modules

- Low light: CLAHE, gamma correction, Retinex-style enhancement.
- Rain/fog: dehazing and contrast restoration.
- Shadows: illumination normalization.
- Motion blur: deblurring experiments or route to manual review.
- Plate crops: sharpening, denoising, super-resolution, contrast normalization.

### Production Rule

Preserve the original image exactly as received. Any enhanced image must be stored separately with transformation metadata.

## 8. Detection And Classification Models

### Object Detection

Start with a YOLO model because it is fast, widely supported, and practical for real-time or batch deployment.

Recommended first models:

- `yolo11s` for fast prototype and CPU-friendly testing.
- `yolo11m` for better accuracy if GPU is available.
- Larger variants only if latency budget allows.

Classes to detect:

- Car.
- Bus.
- Truck.
- Motorcycle.
- Scooter.
- Auto-rickshaw.
- Bicycle.
- Person.
- Rider.
- Helmet.
- Head.
- License plate.
- Traffic light.
- Stop sign or relevant road signs where useful.

### Vehicle Classification

Vehicle category can be handled by:

1. Object detector class labels for common categories.
2. Secondary crop classifier for local categories such as scooter, motorcycle, auto-rickshaw, bus, goods vehicle, and emergency vehicle.

### Helmet Detection

Recommended approach:

1. Detect two-wheeler.
2. Detect associated rider/person.
3. Estimate head region using head detector or pose keypoints.
4. Run helmet/no-helmet classifier on the head crop.
5. Assign violation only if rider association and head visibility are strong enough.

Important fallback:

- If the head is not visible, output `manual_review_required`, not `no_helmet`.

### Seatbelt Detection

Seatbelt detection is harder from exterior traffic images because cabin visibility depends on windshield glare, camera angle, and resolution.

Recommended approach:

1. Detect car.
2. Estimate driver/passenger cabin region.
3. Crop driver ROI.
4. Run seatbelt/no-seatbelt classifier.
5. Include visibility classification.

Output classes:

- `seatbelt_worn`
- `seatbelt_not_worn`
- `not_visible`
- `manual_review_required`

Production rule:

- Never issue high-confidence seatbelt violation if the cabin visibility score is poor.

### Triple Riding

Recommended approach:

1. Detect two-wheeler.
2. Detect all people overlapping or spatially associated with the two-wheeler.
3. Use pose or body keypoints to reduce false counts.
4. If associated rider count is 3 or more, classify as triple riding.

Confidence factors:

- Vehicle detection confidence.
- Person detection confidence.
- Number of associated persons.
- Occlusion level.

### License Plate Detection And OCR

Pipeline:

1. Detect plate bounding box.
2. Correct perspective if plate is angled.
3. Enhance crop.
4. Run OCR.
5. Validate against regional number plate patterns.
6. Return text, OCR confidence, and cropped evidence.

Example:

```json
{
  "plate_text": "KA05AB1234",
  "ocr_confidence": 0.91,
  "plate_bbox": [812, 481, 943, 526],
  "format_valid": true
}
```

Validation rules should be configurable by region.

## 9. Camera Calibration And Scene Understanding

Many violations cannot be reliably detected from object boxes alone. Camera calibration is the key to making the prototype feel real.

### Calibration UI

For each camera, an admin should be able to draw:

- Stop line polygon.
- Zebra crossing polygon.
- No-parking polygon.
- Road/lane polygons.
- Allowed lane direction.
- Signal light ROI.

Store this as camera configuration:

```json
{
  "camera_id": "junction_001",
  "stop_line": [[410, 620], [920, 612]],
  "no_parking_zones": [
    [[80, 300], [260, 300], [260, 720], [80, 720]]
  ],
  "lanes": [
    {
      "polygon": [[300, 200], [700, 200], [900, 720], [120, 720]],
      "allowed_direction": "north_to_south"
    }
  ],
  "traffic_light_roi": [1020, 80, 1080, 180]
}
```

### Object Association

Associate detections using:

- Bounding box overlap.
- Distance between centers.
- Relative position.
- Keypoints if available.
- Plate-to-vehicle containment.
- Rider-to-two-wheeler spatial relation.

Output a relation graph:

```json
{
  "vehicle_12": {
    "type": "motorcycle",
    "riders": ["person_3", "person_4", "person_7"],
    "plate": "plate_9",
    "zone": "lane_1"
  }
}
```

## 10. ViolationGraph Rule Engine

The rule engine should convert detections and scene context into explainable violation decisions.

### Why A Rule Engine

This improves score because:

- It is explainable.
- It supports camera-specific deployment.
- It avoids relying on one black-box classifier.
- It allows different traffic rules by region.
- It can produce review-ready evidence.

### Violation Rules

#### Helmet Non-Compliance

Condition:

- Vehicle is two-wheeler.
- Rider is associated with vehicle.
- Rider head is visible.
- Helmet classifier predicts no helmet above threshold.

Output:

- `helmet_non_compliance`
- Confidence from vehicle, rider, head visibility, and helmet classifier.

#### Seatbelt Non-Compliance

Condition:

- Vehicle is car or similar four-wheeler.
- Driver/passenger ROI is visible.
- Seatbelt classifier predicts no seatbelt above threshold.

Output:

- `seatbelt_non_compliance`
- If ROI visibility is poor, output `manual_review_required`.

#### Triple Riding

Condition:

- Vehicle is two-wheeler.
- Associated rider count is greater than or equal to 3.

Output:

- `triple_riding`
- Include count and rider bounding boxes in evidence.

#### Wrong-Side Driving (Stateful Temporal Calculation)

Condition:

- Vehicle is detected inside a calibrated lane polygon.
- The vehicle's calculated travel direction opposes the allowed lane direction vector.

Stateful Sequence Analysis (Best Version):

- **Frame Sequence Processing**: The ingestion layer handles short video chunks (split into sequential frames) or burst uploads, assigning a unified `session_id` and sequential `sequence_number` to each frame.
- **Stable Object Tracking**: A multi-object tracking algorithm (e.g., ByteTrack or BoT-SORT) runs on the sequential frames to assign and maintain a stable `track_id` for each vehicle.
- **Positional Delta Vector**: The `ViolationGraph` Rule Engine maintains state for each `track_id`. For each frame $t$, it calculates the centroid displacement vector:
  $$\vec{d} = (x_t - x_{t-1}, y_t - y_{t-1})$$
- **Direction Comparison**: The rule engine computes the dot product of the displacement vector $\vec{d}$ and the calibrated allowed lane direction vector $\vec{v}_{lane}$:
  $$\text{alignment} = \vec{d} \cdot \vec{v}_{lane}$$
  If $\text{alignment} < 0$ continuously for more than $N$ consecutive frames (e.g., 5 frames), a wrong-side driving violation is flagged with high confidence.

Image-Only Fallback:

- If only a single image is uploaded, estimate vehicle orientation using a secondary classification model (detecting vehicle front vs. vehicle back) or oriented bounding boxes (OBB).
- Keep violation confidence low and flag the case as `needs_manual_review` due to the lack of temporal confirmation.

#### Stop-Line Violation

Condition:

- Vehicle front crosses stop line.
- Signal is red or stop condition is active, if available.

Image-only fallback:

- Detect vehicle position relative to calibrated stop line.

#### Red-Light Violation

Condition:

- Traffic light state is red.
- Vehicle crosses stop line or enters restricted intersection zone after red state.

Signal source priority:

1. Signal controller metadata if available.
2. Traffic light ROI classifier.
3. Manual demo input for signal state.

#### Illegal Parking

Condition:

- Vehicle is inside no-parking polygon.
- If using video or repeated images, vehicle remains for minimum dwell time.

Image-only fallback:

- Mark as `possible_illegal_parking` unless dwell time is known.

## 11. Confidence Scoring

Use violation-specific confidence instead of one global model confidence.

Example formula:

```text
violation_confidence =
  0.30 * object_detection_confidence +
  0.25 * association_confidence +
  0.20 * rule_confidence +
  0.15 * image_quality_score +
  0.10 * OCR_or_supporting_signal_confidence
```

Each violation can adjust weights. For example, license-plate OCR confidence matters more when generating challan-ready evidence.

Confidence bands:

- `>= 0.85`: high confidence, generate evidence for review.
- `0.60 to 0.84`: medium confidence, route to manual review.
- `< 0.60`: low confidence, do not flag as confirmed violation.

Production rule:

- The system should assist enforcement, not automatically punish. Human approval should remain part of the workflow for real deployment.

## 12. Evidence Generation

For each candidate violation, generate:

- Original image reference.
- Annotated image with bounding boxes, labels, zones, and violation highlights.
- Vehicle crop.
- License plate crop.
- Driver/rider crop where relevant.
- OCR result.
- Violation type.
- Confidence score.
- Rule explanation.
- Camera ID.
- Timestamp.
- Location.
- Model version.
- Preprocessing metadata.
- Reviewer status.
- Evidence hash.

Example evidence JSON:

```json
{
  "case_id": "CASE-2026-000001",
  "camera_id": "junction_001",
  "timestamp": "2026-06-16T14:31:22+05:30",
  "violation_type": "triple_riding",
  "confidence": 0.91,
  "vehicle_type": "motorcycle",
  "plate_text": "KA05AB1234",
  "ocr_confidence": 0.89,
  "explanation": [
    "Two-wheeler detected with confidence 0.96",
    "Three associated riders detected",
    "Rider association confidence 0.88",
    "Plate detected and OCR format validated"
  ],
  "model_versions": {
    "detector": "traffic-yolo11m-v1",
    "ocr": "paddleocr-plate-v1",
    "rule_engine": "violationgraph-v1"
  },
  "review_status": "pending",
  "evidence_hash": "sha256:<hash>"
}
```

## 13. Dashboard Requirements

The dashboard should be practical and review-focused, not a marketing page.

### Core Screens

1. Upload and process image.
2. Case review queue.
3. Annotated evidence viewer.
4. Violation records table.
5. Analytics page.
6. Camera calibration page.
7. Model feedback queue.

### Evidence Viewer

Must show:

- Original image.
- Annotated image.
- Violation label.
- Confidence.
- Plate text and crop.
- Rule explanation.
- Accept/reject buttons.
- Manual correction form.

### Analytics

Show:

- Violations by type.
- Violations by camera.
- Violations by hour/day.
- Top hotspot cameras.
- Review approval rate.
- False-positive rate by violation type.
- OCR success rate.
- Average inference latency.

## 14. Backend API Plan

Recommended API endpoints:

```text
# Image & Temporal Sequence Ingestion Layer
POST   /api/v1/images                   # Upload a single image
POST   /api/v1/bursts                   # Upload a sequence of images for temporal processing
POST   /api/v1/videos/chunks            # Ingest short video chunks for server-side extraction & tracking
GET    /api/v1/sessions/{session_id}     # Retrieve tracking metadata and trajectories for a temporal session
GET    /api/v1/images/{image_id}
POST   /api/v1/images/{image_id}/process
GET    /api/v1/jobs/{job_id}

# Violations & Case Reviews
GET    /api/v1/violations
GET    /api/v1/violations/{case_id}
PATCH  /api/v1/violations/{case_id}/review

# Camera Calibration Settings
GET    /api/v1/cameras
POST   /api/v1/cameras
GET    /api/v1/cameras/{camera_id}/calibration
PUT    /api/v1/cameras/{camera_id}/calibration

# Analytics & Operations Dashboard
GET    /api/v1/analytics/summary
GET    /api/v1/analytics/trends

# Active Learning & Exporter Service
GET    /api/v1/models
POST   /api/v1/feedback
POST   /api/v1/active-learning/export   # Trigger the automated dataset exporter for Ultralytics
```

## 15. Database Design

Recommended core tables:

### cameras

- id.
- name.
- location.
- calibration_config_json.
- active.
- created_at.
- updated_at.

### images

- id.
- camera_id.
- session_id.                # UUID/string, nullable, groups sequential burst/video frames together
- sequence_number.           # integer, order of the frame within the temporal tracking session
- original_path.
- processed_path.
- image_hash.
- timestamp.
- quality_score.
- metadata_json.
- created_at.

### detections

- id.
- image_id.
- track_id.                  # integer/string, nullable, tracks the same object across multiple frames
- class_name.
- bbox.                      # array/JSON of bounding box coordinates [x_min, y_min, x_max, y_max]
- confidence.
- model_version.
- attributes_json.

### violations

- id.
- image_id.
- camera_id.
- violation_type.
- confidence.
- status.
- explanation_json.
- evidence_path.
- annotated_image_path.
- plate_text.
- ocr_confidence.
- created_at.

### reviews

- id.
- violation_id.
- reviewer_id.
- decision.                  # enum: 'approved', 'rejected', 'corrected'
- corrected_label.           # JSON, updated bounding boxes, correct class name, or corrected plate text
- notes.
- reviewed_at.

### model_versions

- id.
- model_name.
- version.
- task_type.
- metrics_json.
- artifact_path.
- active.
- created_at.

## 16. Deployment Plan

### Local Demo & Development Deployment (Docker Compose)

Configure the local environment using Docker Compose with optimized developer configs:

- **frontend**: Next.js service configured for local hot-reloading. Mounts `./frontend:/app` to enable fast UI iteration.
  - *Dev Integration*: Set environment variable `WATCHPACK_POLLING=true` to enable robust file watching inside WSL2/Docker Windows environments.
- **backend**: FastAPI/Node.js lightweight producer service. Mounts `./backend:/app` for hot-reloading. Configured with DB connection variables pointing to the Postgres container.
- **worker**: High-performance C++ inference container running YOLO and TensorRT OCR.
  - *GPU Passthrough Configuration*: Explicitly configures GPU access using the NVIDIA Container Toolkit integration:
    ```yaml
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: all
              capabilities: [gpu]
    ```
- **postgres**: PostgreSQL database container. Mounts a local volume `./data/db` to persist schema state and seed records.
- **redis**: Task queue broker and temporal tracking state cache.
- **object-storage**: Local volume or MinIO container mimicking cloud storage for images, crops, and evidence.
- **Network Bridge**: Confirmed custom network bridging (`nexus-net`) so that containers resolve each other via docker-internal DNS.

### Production Deployment

Use containerized services:

- **API producer service**: Scale API instances horizontally behind a load balancer.
- **C++ Worker service**: Scale workers based on Redis queue length to process high-frequency streams.
- **GPU Inference Server**: Run standalone instances (e.g., Triton Inference Server) using GPU hardware acceleration.
- **Database**: Managed high-availability PostgreSQL.
- **Redis queue**: Multi-node cluster for robust ingestion queuing.
- **Object storage**: Production-grade cloud storage (S3/GCS) with lifecycle policies for evidence.
- **Monitoring stack**: Prometheus, Grafana, and ELK stack to observe queue latency and GPU utilization.

### Edge-Cloud Option

For deployment at traffic junctions:

- Edge device performs lightweight detection and frame filtering.
- Cloud performs full OCR, rule engine, evidence storage, and analytics.
- Upload only suspected violation crops and evidence packets to reduce bandwidth.

## 17. Security, Privacy, And Compliance

Production-grade enforcement systems need strict controls.

Required practices:

- Store original evidence read-only.
- Hash original image and evidence JSON.
- Keep model version and rule version with every case.
- Role-based access for reviewers/admins.
- Audit log every review decision.
- Mask faces in analytics views if not needed.
- Encrypt data at rest and in transit.
- Define evidence retention policy.
- Avoid automatic challan generation without human review.

## 18. Observability And Reliability

Track:

- Images processed per minute.
- Queue length.
- Average inference latency.
- OCR latency.
- Failure rate by pipeline stage.
- GPU utilization.
- Memory usage.
- Manual review rate.
- Approval/rejection rate.
- False positives by violation type.

Log every pipeline stage:

- Ingestion complete.
- Preprocessing complete.
- Detection complete.
- OCR complete.
- Rule engine complete.
- Evidence generated.
- Review completed.

Failure handling:

- Retry transient OCR/model failures.
- Store failed jobs with error reason.
- Allow reprocessing with newer model version.
- Never lose original images.

## 19. Evaluation Plan

### Detection Metrics

- mAP@0.5.
- mAP@0.5:0.95.
- Per-class precision and recall.

### Classification Metrics

- Accuracy.
- Precision.
- Recall.
- F1-score.
- Confusion matrix by violation class.

### OCR Metrics

- Character-level accuracy.
- Full-plate accuracy.
- Format-valid plate accuracy.

### System Metrics

- Violation-level precision.
- Violation-level recall.
- False-positive rate.
- Manual review reduction.
- Average processing time per image.
- Throughput in images per minute.

### Robustness Metrics

Evaluate separately for:

- Day.
- Night.
- Rain.
- Low light.
- Motion blur.
- Dense traffic.
- Occlusion.
- Low resolution.

## 20. Model Improvement Plan

### Baseline

Use pretrained detector and OCR without fine-tuning.

Goal:

- Quickly prove end-to-end workflow.
- Identify most common failure modes.

### Fine-Tuning Round 1

Fine-tune detector on custom annotated traffic data:

- Helmets.
- Plates.
- Riders.
- Local vehicle classes.

### Fine-Tuning Round 2

Train specialized crop classifiers:

- Helmet/no-helmet.
- Seatbelt/no-seatbelt/not-visible.
- Traffic light state.
- Vehicle front/back orientation.

### Fine-Tuning Round 3 (Active Learning retrains)

Use feedback from reviewer decisions automated by the Exporter Service:

- **Automated RETRAIN Pipeline**: Feed the Ultralytics-formatted directory exported by the Dataset Exporter Service directly back to the YOLO and OCR training loops.
- **Hard-Example Retraining**: Retrain models specifically on the human-corrected annotations (`decision = 'corrected'`), which represent the model's actual failure boundaries.
- **Environmental Augmentations**: Merge corrected low-light/night/rain images with heavy augmentations to boost robustness.
- **Confidence Calibration**: Readjust classification thresholds based on reviewer approval logs to minimize false-positive notifications.

### Model Optimization

For deployment:

- Export to ONNX.
- Benchmark TensorRT where GPU deployment is available.
- Quantize smaller models for edge devices.
- Use batching for server-side inference.
- Use frame/image filtering to avoid processing duplicate scenes.

## 21. Roadmap

### Phase 0: Project Setup

- Create repository structure.
- Define API schemas.
- Add Docker Compose.
- Add sample images.
- Decide model artifact storage path.

### Phase 1: End-To-End MVP

- Image upload.
- Object detection.
- License plate detection and OCR.
- Basic violation rules for helmet, triple riding, stop-line, and illegal parking.
- Annotated image output.
- Store metadata in database.
- Basic dashboard.

### Phase 2: Full Required Feature Coverage

- Add seatbelt classifier.
- Add red-light detection.
- Add wrong-side driving using camera calibration.
- Add camera calibration UI.
- Add searchable records.
- Add analytics.
- Add confidence scoring.

### Phase 3: Production Hardening

- Add async processing queue.
- Add model versioning.
- Add evidence hashing.
- Add audit logs.
- Add monitoring.
- Add role-based access.
- Add reprocessing support.

### Phase 4: Advanced Differentiators

- Active learning queue.
- Edge-cloud deployment mode.
- Synthetic data generation.
- Drift monitoring.
- Multi-camera hotspot analytics.
- Tamper-evident evidence bundles.

## 22. Extra Impressive Features

These should be added after the required features are working.

### Scene Setup Wizard

An admin uploads a reference frame and draws stop lines, no-parking zones, lanes, and signal ROI. This makes the system adaptable to different junctions.

### Human-In-The-Loop Learning

Reviewer corrections are saved as training examples. The system can recommend the most valuable samples for annotation.

### Explainable Violation Cards

Each violation card should say exactly why it was flagged:

- What was detected.
- Which rule fired.
- What confidence values contributed.
- What evidence crops support the decision.

### Legal-Safe Mode

Cases are categorized as:

- `confirmed_for_review`
- `needs_manual_review`
- `insufficient_evidence`

This reduces false enforcement risk and makes the system more realistic.

### Tamper-Evident Evidence Bundle

Package original image hash, annotated image hash, evidence JSON hash, model version, and reviewer decision into one record.

### Edge Filtering

Run a small model near the camera to filter obviously empty or irrelevant images before sending data to the cloud.

### Drift Monitoring

Track performance by camera and time. If a camera becomes misaligned or dirty, confidence drops and the system alerts admins.

### Counterfactual Review Aid

Show reviewers what would change the decision:

- "Plate OCR confidence is low because crop resolution is poor."
- "Helmet violation is uncertain because rider head is occluded."
- "Wrong-side violation requires movement direction from multiple frames."

## 23. Key Risks And Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| No provided dataset | Hard to prove accuracy | Use public data, small manual validation set, synthetic augmentation, and active learning plan |
| Seatbelt visibility is poor | False positives | Add visibility classifier and manual review fallback |
| Image-only wrong-side detection is weak | Incorrect direction inference | Prefer two frames/video; use image-only mode as low-confidence fallback |
| OCR errors | Wrong vehicle identity | Use plate format validation, crop enhancement, and confidence thresholds |
| Different camera angles | Rules fail | Use per-camera calibration |
| Weather/night conditions | Lower accuracy | Adaptive preprocessing and robustness evaluation |
| Legal risk | Bad enforcement decisions | Keep human review and evidence audit trail |
| Model drift | Accuracy degrades over time | Monitor by camera and route low-confidence cases to review |

## 24. Demo Strategy For Hackathon Submission

The demo should show:

1. Upload an image.
2. System detects vehicles, riders, helmets, plates, and road zones.
3. System flags one or more violations.
4. Annotated evidence image is generated.
5. OCR extracts plate text.
6. Evidence card explains the violation.
7. Reviewer approves or rejects.
8. Analytics page updates.
9. Camera calibration page shows how the same system adapts to another junction.

Recommended demo cases:

- Helmet violation.
- Triple riding.
- Stop-line or red-light violation.
- Illegal parking with no-parking zone.
- One uncertain case routed to manual review.

The uncertain case is important because it proves responsible deployment thinking.

## 25. Success Criteria

The prototype is considered successful when it can:

- Process an uploaded traffic image end to end.
- Detect relevant objects.
- Identify at least four required violation types.
- Generate annotated evidence.
- Extract a license plate when visible.
- Store and search violation records.
- Show dashboard analytics.
- Explain every violation decision.
- Route uncertain cases to review.
- Report model metrics and latency.

The production-grade design is considered strong when it includes:

- Camera calibration.
- Model versioning.
- Evidence hashing.
- Human review.
- Active learning.
- Scalable async processing.
- Clear deployment plan.
- Monitoring and reliability strategy.

## 26. Development Rule For The Rest Of The Project

When building the project, follow this order:

1. Build the simplest end-to-end pipeline first.
2. Add required violation coverage.
3. Add evidence quality and explainability.
4. Add dashboard and analytics.
5. Add production hardening.
6. Add impressive differentiators.

Avoid spending too much time on isolated model experiments before the full workflow exists. A complete, explainable, reviewable pipeline will score better than a single high-accuracy detector without product thinking.

