# NexusCore: Autonomous Traffic Violation Intelligence Platform
> **Flipkart Gridlock Hackathon — Problem Statement 3**

<p align="center">
  <img src="frontend/public/demo_assets/architecture_diagram.png" alt="NexusCore Architecture" width="800" />
</p>

NexusCore is a highly-scalable, **law-aware traffic violation engine** that converts raw traffic images into explainable, reviewable evidence. Powered by **Triton/TensorRT inference** for real-time processing, a modern **Next.js dashboard** for human-in-the-loop validation, and an **Active Learning loop** to continuously self-improve.

Rather than relying on a naive black-box classifier, this prototype uses a **hybrid architecture** combining state-of-the-art YOLO11 object detection with a deterministic **ViolationGraph Rule Engine** to provide auditable, confidence-scored evidence for 7 violation types.

---

## 🎯 Supported Violation Types

| # | Violation | Detection Method |
|---|-----------|-----------------|
| 1 | Helmet Non-Compliance | Rider → Head ROI → Helmet Classifier |
| 2 | Triple Riding | Two-wheeler → Pose Estimation → Rider Count |
| 3 | Wrong-Side Driving | Temporal Tracking → Lane Vector Alignment |
| 4 | Seatbelt Non-Compliance | Car → Driver ROI → Seatbelt Classifier |
| 5 | Red Light Violation | Traffic Light State + Stop Line Crossing |
| 6 | Stop Line Violation | Vehicle Position vs. Calibrated Stop Line |
| 7 | Illegal Parking | No-Parking Zone Polygon + Dwell Time |

---

## 🚀 The 1-Minute Quickstart (Demo Mode)

We know judges don't have time to configure Postgres and compile C++ inference binaries.
We provide a **Demo Mode** that uses an embedded SQLite database and pre-seeded mock inference results to demonstrate the full end-to-end dashboard experience.

### Prerequisites
- Node.js (v18+)
- npm

### Run the Stack

```bash
# 1. Install Dependencies
cd frontend
npm install

# 2. Initialize Database & Seed All 7 Violation Types
npx prisma db push
npx prisma db seed

# 3. Start the Dashboard
npm run dev

# 4. Open http://localhost:3000
```

That's it. No Docker. No GPU. No API keys.

---

## 📸 Dashboard Pages

| Page | Description |
|------|-------------|
| **Dashboard** (`/`) | KPI overview cards + violation evidence grid with Approve/Reject actions |
| **Case Queue** (`/cases`) | Sortable table view of all cases with inline confidence bars and status badges |
| **Case Detail** (`/case/[id]`) | Full evidence viewer: image, detections table, OCR result, rule explanation, review history |
| **Analytics** (`/analytics`) | Violation breakdown charts, camera hotspots, confidence distribution, approval rates |

---

## 🧠 Architecture & Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Frontend** | Next.js 16 + TailwindCSS v4 | Server Components for zero-latency DB queries, instant page loads |
| **Database** | Prisma ORM + SQLite (demo) / PostgreSQL (prod) | Type-safe auto-generated client, `prisma db seed` for instant setup |
| **Inference** | Triton Inference Server + YOLO11 + TensorRT | C++ worker nodes bypass Python GIL, max GPU throughput |
| **OCR** | PaddleOCR + TensorRT | Accelerated license plate recognition |
| **Rule Engine** | ViolationGraph (Python) | Deterministic, explainable, camera-calibrated violation logic |
| **Tracking** | ByteTrack / BoT-SORT | Multi-object temporal tracking for wrong-side & dwell-time violations |

---

## 📁 Repository Structure

```
GLR2PS3/
├── implementation_plan.md          # Comprehensive 1100-line engineering blueprint
├── README.md                       # You are here
├── frontend/
│   ├── prisma/
│   │   ├── schema.prisma           # Database schema (6 models)
│   │   ├── seed.ts                 # Mock data generator (7 violation types)
│   │   └── dev.db                  # SQLite database (auto-generated)
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx            # Dashboard with KPI cards
│   │   │   ├── cases/page.tsx      # Table-view case queue
│   │   │   ├── case/[id]/page.tsx  # Evidence detail viewer
│   │   │   ├── analytics/page.tsx  # Charts and metrics
│   │   │   ├── actions.ts          # Server Actions (Approve/Reject)
│   │   │   ├── layout.tsx          # App shell with sidebar
│   │   │   └── globals.css         # Design system
│   │   └── components/
│   │       ├── Sidebar.tsx         # Navigation sidebar
│   │       └── ActionButtons.tsx   # Interactive review buttons
│   └── public/demo_assets/         # 7 evidence images + architecture diagram
└── video_script.md                 # 3-minute demo video script
```

---

## 🔄 The Active Learning Loop

Since no dataset was provided for PS3, our solution incorporates an **Active Learning Loop**:

1. The system processes images and flags violations with confidence scores.
2. Human reviewers **Approve** or **Reject** each case on the dashboard.
3. Every correction is saved in the `reviews` table with corrected bounding boxes.
4. An automated **Dataset Exporter** converts corrections into YOLO-format training data.
5. The YOLO model is retrained on corrected data, continuously improving accuracy.

This solves the cold-start data problem in a production environment.

---

## 📄 Documentation

- **[Implementation Plan](implementation_plan.md)** — Full 1100-line engineering blueprint covering architecture, data strategy, model selection, rule engine design, and deployment plan.

---

<p align="center">
  <sub>Built for the Flipkart Gridlock Hackathon · Problem Statement 3</sub>
</p>
