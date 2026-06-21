import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🗑️  Clearing old data...');
  await prisma.review.deleteMany();
  await prisma.violation.deleteMany();
  await prisma.detection.deleteMany();
  await prisma.image.deleteMany();
  await prisma.camera.deleteMany();

  console.log('📷 Creating cameras...');

  const cam1 = await prisma.camera.create({
    data: {
      name: 'Junction Alpha (MG Road)',
      location: 'MG Road & 100ft Road Intersection, Indiranagar',
      calibrationConfig: JSON.stringify({
        stop_line: [[410, 620], [920, 612]],
        no_parking_zones: [[[80, 300], [260, 300], [260, 720], [80, 720]]],
        lanes: [{ polygon: [[300, 200], [700, 200], [900, 720], [120, 720]], allowed_direction: 'north_to_south' }],
        traffic_light_roi: [1020, 80, 1080, 180],
      }),
    },
  });

  const cam2 = await prisma.camera.create({
    data: {
      name: 'Flyover Bravo (Silk Board)',
      location: 'Silk Board Flyover Approach, HSR Layout',
      calibrationConfig: JSON.stringify({
        stop_line: [[200, 590], [880, 595]],
        lanes: [
          { polygon: [[100, 200], [500, 200], [600, 720], [50, 720]], allowed_direction: 'east_to_west' },
          { polygon: [[500, 200], [900, 200], [950, 720], [600, 720]], allowed_direction: 'west_to_east' },
        ],
      }),
    },
  });

  console.log('🖼️  Seeding images and violations for all 7 types...\n');

  // ---------- 1. Helmet Non-Compliance ----------
  const img1 = await prisma.image.create({
    data: { cameraId: cam1.id, originalUrl: '/demo_assets/helmet_violation_1_annotated.jpg', processedUrl: '/demo_assets/helmet_violation_1_annotated.jpg', qualityScore: 0.92, timestamp: new Date() },
  });
  await prisma.detection.createMany({
    data: [
      { imageId: img1.id, className: 'motorcycle', confidence: 0.98, bboxXMin: 100, bboxYMin: 200, bboxXMax: 400, bboxYMax: 600 },
      { imageId: img1.id, className: 'rider', confidence: 0.95, bboxXMin: 150, bboxYMin: 100, bboxXMax: 350, bboxYMax: 500 },
      { imageId: img1.id, className: 'head', confidence: 0.91, bboxXMin: 200, bboxYMin: 100, bboxXMax: 280, bboxYMax: 180, attributesJson: JSON.stringify({ helmet: false }) },
      { imageId: img1.id, className: 'license_plate', confidence: 0.89, bboxXMin: 200, bboxYMin: 500, bboxXMax: 300, bboxYMax: 550, attributesJson: JSON.stringify({ text: 'KA01AB1234' }) },
    ],
  });
  await prisma.violation.create({
    data: {
      imageId: img1.id, cameraId: cam1.id, violationType: 'helmet_non_compliance', confidence: 0.94, status: 'pending',
      explanationJson: JSON.stringify(["Two-wheeler detected (98%)", "Rider associated with vehicle", "Head visible — helmet NOT detected (91%)", "License plate extracted via OCR"]),
      evidenceUrl: '/demo_assets/helmet_violation_1_annotated.jpg', plateText: 'KA01AB1234', ocrConfidence: 0.89,
    },
  });
  console.log('  ✓ Helmet Non-Compliance');

  // ---------- 2. Triple Riding ----------
  const img2 = await prisma.image.create({
    data: { cameraId: cam1.id, originalUrl: '/demo_assets/triple_riding_1_annotated.jpg', processedUrl: '/demo_assets/triple_riding_1_annotated.jpg', qualityScore: 0.88, timestamp: new Date(Date.now() - 1000 * 60 * 5) },
  });
  await prisma.detection.createMany({
    data: [
      { imageId: img2.id, className: 'motorcycle', confidence: 0.95, bboxXMin: 120, bboxYMin: 220, bboxXMax: 420, bboxYMax: 620 },
      { imageId: img2.id, className: 'rider', confidence: 0.92, bboxXMin: 140, bboxYMin: 130, bboxXMax: 300, bboxYMax: 480 },
      { imageId: img2.id, className: 'rider', confidence: 0.89, bboxXMin: 200, bboxYMin: 150, bboxXMax: 350, bboxYMax: 500 },
      { imageId: img2.id, className: 'rider', confidence: 0.85, bboxXMin: 260, bboxYMin: 170, bboxXMax: 400, bboxYMax: 520 },
    ],
  });
  await prisma.violation.create({
    data: {
      imageId: img2.id, cameraId: cam1.id, violationType: 'triple_riding', confidence: 0.97, status: 'pending',
      explanationJson: JSON.stringify(["Two-wheeler detected (95%)", "3 riders spatially associated with vehicle", "Rider count exceeds legal limit of 2", "Pose estimation confirms 3 distinct persons"]),
      evidenceUrl: '/demo_assets/triple_riding_1_annotated.jpg', plateText: 'MH12CD5678', ocrConfidence: 0.85,
    },
  });
  console.log('  ✓ Triple Riding');

  // ---------- 3. Wrong Side Driving ----------
  const img3 = await prisma.image.create({
    data: { cameraId: cam2.id, originalUrl: '/demo_assets/wrong_side_1_annotated.jpg', processedUrl: '/demo_assets/wrong_side_1_annotated.jpg', qualityScore: 0.95, timestamp: new Date(Date.now() - 1000 * 60 * 15) },
  });
  await prisma.detection.createMany({
    data: [
      { imageId: img3.id, className: 'car', confidence: 0.97, bboxXMin: 300, bboxYMin: 180, bboxXMax: 650, bboxYMax: 550 },
      { imageId: img3.id, className: 'license_plate', confidence: 0.96, bboxXMin: 420, bboxYMin: 460, bboxXMax: 540, bboxYMax: 500, attributesJson: JSON.stringify({ text: 'DL04ER9999' }) },
    ],
  });
  await prisma.violation.create({
    data: {
      imageId: img3.id, cameraId: cam2.id, violationType: 'wrong_side_driving', confidence: 0.92, status: 'pending',
      explanationJson: JSON.stringify(["Car detected in Lane 1 (97%)", "Temporal tracking: south-to-north movement", "Lane calibrated for north-to-south only", "Alignment vector < 0 for 5 consecutive frames"]),
      evidenceUrl: '/demo_assets/wrong_side_1_annotated.jpg', plateText: 'DL04ER9999', ocrConfidence: 0.96,
    },
  });
  console.log('  ✓ Wrong Side Driving');

  // ---------- 4. Seatbelt Non-Compliance ----------
  const img4 = await prisma.image.create({
    data: { cameraId: cam1.id, originalUrl: '/demo_assets/seatbelt_violation_1_annotated.jpg', processedUrl: '/demo_assets/seatbelt_violation_1_annotated.jpg', qualityScore: 0.78, timestamp: new Date(Date.now() - 1000 * 60 * 30) },
  });
  await prisma.detection.createMany({
    data: [
      { imageId: img4.id, className: 'car', confidence: 0.96, bboxXMin: 80, bboxYMin: 100, bboxXMax: 520, bboxYMax: 580 },
      { imageId: img4.id, className: 'driver', confidence: 0.82, bboxXMin: 200, bboxYMin: 150, bboxXMax: 380, bboxYMax: 400, attributesJson: JSON.stringify({ seatbelt: false, visibility: 'medium' }) },
    ],
  });
  await prisma.violation.create({
    data: {
      imageId: img4.id, cameraId: cam1.id, violationType: 'seatbelt_non_compliance', confidence: 0.74, status: 'pending',
      explanationJson: JSON.stringify(["Car detected (96%)", "Driver ROI isolated from windshield", "Seatbelt NOT detected on driver torso (82%)", "Cabin visibility: MEDIUM — confidence lowered"]),
      evidenceUrl: '/demo_assets/seatbelt_violation_1_annotated.jpg', plateText: 'KA05MN3456', ocrConfidence: 0.91,
    },
  });
  console.log('  ✓ Seatbelt Non-Compliance');

  // ---------- 5. Red Light Violation ----------
  const img5 = await prisma.image.create({
    data: { cameraId: cam2.id, originalUrl: '/demo_assets/redlight_violation_1_annotated.jpg', processedUrl: '/demo_assets/redlight_violation_1_annotated.jpg', qualityScore: 0.90, timestamp: new Date(Date.now() - 1000 * 60 * 45) },
  });
  await prisma.detection.createMany({
    data: [
      { imageId: img5.id, className: 'car', confidence: 0.94, bboxXMin: 250, bboxYMin: 300, bboxXMax: 600, bboxYMax: 650 },
      { imageId: img5.id, className: 'traffic_light', confidence: 0.99, bboxXMin: 1020, bboxYMin: 80, bboxXMax: 1080, bboxYMax: 180, attributesJson: JSON.stringify({ state: 'red' }) },
    ],
  });
  await prisma.violation.create({
    data: {
      imageId: img5.id, cameraId: cam2.id, violationType: 'red_light_violation', confidence: 0.93, status: 'approved',
      explanationJson: JSON.stringify(["Traffic light state: RED (99%)", "Car crossed stop line during red phase", "Vehicle front past calibrated stop_line polygon", "Signal source: traffic light ROI classifier"]),
      evidenceUrl: '/demo_assets/redlight_violation_1_annotated.jpg', plateText: 'TN07GH8901', ocrConfidence: 0.88,
    },
  });
  console.log('  ✓ Red Light Violation');

  // ---------- 6. Stop Line Violation ----------
  const img6 = await prisma.image.create({
    data: { cameraId: cam2.id, originalUrl: '/demo_assets/stopline_violation_1_annotated.jpg', processedUrl: '/demo_assets/stopline_violation_1_annotated.jpg', qualityScore: 0.87, timestamp: new Date(Date.now() - 1000 * 60 * 60) },
  });
  await prisma.detection.createMany({
    data: [
      { imageId: img6.id, className: 'motorcycle', confidence: 0.93, bboxXMin: 350, bboxYMin: 400, bboxXMax: 550, bboxYMax: 650 },
      { imageId: img6.id, className: 'license_plate', confidence: 0.87, bboxXMin: 400, bboxYMin: 580, bboxXMax: 500, bboxYMax: 620, attributesJson: JSON.stringify({ text: 'AP09JK2345' }) },
    ],
  });
  await prisma.violation.create({
    data: {
      imageId: img6.id, cameraId: cam2.id, violationType: 'stop_line_violation', confidence: 0.86, status: 'pending',
      explanationJson: JSON.stringify(["Motorcycle detected (93%)", "Vehicle front crosses calibrated stop_line", "Stop condition active (signal metadata)", "License plate extracted"]),
      evidenceUrl: '/demo_assets/stopline_violation_1_annotated.jpg', plateText: 'AP09JK2345', ocrConfidence: 0.87,
    },
  });
  console.log('  ✓ Stop Line Violation');

  // ---------- 7. Illegal Parking ----------
  const img7 = await prisma.image.create({
    data: { cameraId: cam1.id, originalUrl: '/demo_assets/illegal_parking_1_annotated.jpg', processedUrl: '/demo_assets/illegal_parking_1_annotated.jpg', qualityScore: 0.93, timestamp: new Date(Date.now() - 1000 * 60 * 90) },
  });
  await prisma.detection.createMany({
    data: [
      { imageId: img7.id, className: 'car', confidence: 0.97, bboxXMin: 90, bboxYMin: 310, bboxXMax: 260, bboxYMax: 700 },
    ],
  });
  await prisma.violation.create({
    data: {
      imageId: img7.id, cameraId: cam1.id, violationType: 'illegal_parking', confidence: 0.91, status: 'rejected',
      explanationJson: JSON.stringify(["Car detected inside no_parking_zone polygon (97%)", "Vehicle stationary for 12+ minutes (dwell time)", "No-parking zone calibration matched", "Note: reviewed and rejected — was loading zone"]),
      evidenceUrl: '/demo_assets/illegal_parking_1_annotated.jpg', plateText: 'KA03PQ7890', ocrConfidence: 0.93,
    },
  });
  console.log('  ✓ Illegal Parking');

  // Add reviews for the approved/rejected cases
  const approvedViolation = await prisma.violation.findFirst({ where: { status: 'approved' } });
  const rejectedViolation = await prisma.violation.findFirst({ where: { status: 'rejected' } });

  if (approvedViolation) {
    await prisma.review.create({
      data: { violationId: approvedViolation.id, decision: 'approved', notes: 'Clear violation. Evidence is conclusive.' },
    });
  }
  if (rejectedViolation) {
    await prisma.review.create({
      data: { violationId: rejectedViolation.id, decision: 'rejected', notes: 'Vehicle was in designated loading zone. False positive.' },
    });
  }

  console.log('\n✅ Seeding complete! 7 violation types · 2 cameras · 7 images · 2 reviews');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
