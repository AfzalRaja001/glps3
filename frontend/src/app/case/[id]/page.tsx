import { PrismaClient } from '@prisma/client';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import ActionButtons from '@/components/ActionButtons';

const prisma = new PrismaClient();

export default async function CaseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const violation = await prisma.violation.findUnique({
    where: { id },
    include: {
      image: { include: { detections: true } },
      camera: true,
      reviews: true,
    },
  });
  if (!violation) return notFound();

  const explanation = JSON.parse(violation.explanationJson);
  const calibration = JSON.parse(violation.camera.calibrationConfig);

  return (
    <div className="p-8">
      <nav className="mb-6 text-sm">
        <Link href="/" className="text-muted hover:text-accent transition-colors">Dashboard</Link>
        <span className="text-muted mx-2">/</span>
        <Link href="/cases" className="text-muted hover:text-accent transition-colors">Cases</Link>
        <span className="text-muted mx-2">/</span>
        <span className="text-foreground font-medium capitalize">{violation.violationType.replace(/_/g, ' ')}</span>
      </nav>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm animate-fade-in-up">
            <div className="px-5 py-3 border-b border-border flex items-center justify-between">
              <h2 className="font-semibold text-foreground">Evidence Image</h2>
              <span className="text-xs font-mono text-muted">ID: {violation.id.slice(0, 8)}...</span>
            </div>
            <div className="aspect-video bg-gray-100 relative">
              {violation.evidenceUrl ? (
                <img src={violation.evidenceUrl} alt={violation.violationType} className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted">No image</div>
              )}
            </div>
          </div>

          {violation.image.detections.length > 0 && (
            <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm animate-fade-in-up stagger-2">
              <div className="px-5 py-3 border-b border-border">
                <h2 className="font-semibold text-foreground">Detected Objects ({violation.image.detections.length})</h2>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-background">
                    <th className="text-left px-5 py-2.5 text-[11px] font-semibold text-muted uppercase tracking-wider">Class</th>
                    <th className="text-left px-5 py-2.5 text-[11px] font-semibold text-muted uppercase tracking-wider">Confidence</th>
                    <th className="text-left px-5 py-2.5 text-[11px] font-semibold text-muted uppercase tracking-wider">BBox</th>
                    <th className="text-left px-5 py-2.5 text-[11px] font-semibold text-muted uppercase tracking-wider">Attributes</th>
                  </tr>
                </thead>
                <tbody>
                  {violation.image.detections.map((det) => (
                    <tr key={det.id} className="border-b border-border/50">
                      <td className="px-5 py-2.5 font-medium capitalize">{det.className.replace(/_/g, ' ')}</td>
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                            <div className="h-full bg-accent rounded-full" style={{ width: `${det.confidence * 100}%` }} />
                          </div>
                          <span className="text-xs font-mono">{(det.confidence * 100).toFixed(1)}%</span>
                        </div>
                      </td>
                      <td className="px-5 py-2.5 font-mono text-xs text-muted">
                        [{det.bboxXMin.toFixed(0)}, {det.bboxYMin.toFixed(0)}, {det.bboxXMax.toFixed(0)}, {det.bboxYMax.toFixed(0)}]
                      </td>
                      <td className="px-5 py-2.5 text-xs text-muted">
                        {det.attributesJson ? <code className="bg-background px-2 py-0.5 rounded">{det.attributesJson}</code> : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-card border border-border rounded-xl p-5 shadow-sm animate-fade-in-up stagger-1">
            <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4">Case Actions</h3>
            <ActionButtons violationId={violation.id} currentStatus={violation.status} />
          </div>

          <div className="bg-card border border-border rounded-xl p-5 shadow-sm animate-fade-in-up stagger-2">
            <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4">Violation Details</h3>
            <dl className="space-y-3 text-sm">
              <div><dt className="text-xs text-muted">Type</dt><dd className="font-semibold text-danger capitalize">{violation.violationType.replace(/_/g, ' ')}</dd></div>
              <div><dt className="text-xs text-muted">Confidence</dt><dd className="font-bold text-accent">{(violation.confidence * 100).toFixed(1)}%</dd></div>
              <div><dt className="text-xs text-muted">Camera</dt><dd className="text-foreground">{violation.camera.name}</dd></div>
              <div><dt className="text-xs text-muted">Location</dt><dd className="text-foreground">{violation.camera.location}</dd></div>
              <div><dt className="text-xs text-muted">Timestamp</dt><dd className="text-foreground">{new Date(violation.image.timestamp).toLocaleString()}</dd></div>
              <div><dt className="text-xs text-muted">Quality</dt><dd>{violation.image.qualityScore ? `${(violation.image.qualityScore * 100).toFixed(0)}%` : 'N/A'}</dd></div>
            </dl>
          </div>

          {violation.plateText && (
            <div className="bg-card border border-border rounded-xl p-5 shadow-sm animate-fade-in-up stagger-3">
              <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4">License Plate OCR</h3>
              <div className="bg-foreground text-card text-center py-4 rounded-lg font-mono text-2xl font-bold tracking-widest mb-3">
                {violation.plateText}
              </div>
              <div className="flex justify-between text-xs text-muted">
                <span>OCR Confidence</span>
                <span className="font-mono font-semibold text-accent">{violation.ocrConfidence ? `${(violation.ocrConfidence * 100).toFixed(1)}%` : 'N/A'}</span>
              </div>
            </div>
          )}

          <div className="bg-card border border-border rounded-xl p-5 shadow-sm animate-fade-in-up stagger-4">
            <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4">Rule Engine Explanation</h3>
            <ul className="space-y-2">
              {explanation.map((exp: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-foreground/80">
                  <span className="w-5 h-5 rounded-full bg-accent/10 text-accent text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{idx + 1}</span>
                  {exp}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-card border border-border rounded-xl p-5 shadow-sm animate-fade-in-up stagger-5">
            <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4">Camera Calibration</h3>
            <pre className="bg-background border border-border rounded-lg p-3 text-xs font-mono text-foreground/60 overflow-x-auto max-h-40">
              {JSON.stringify(calibration, null, 2)}
            </pre>
          </div>

          {violation.reviews.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-5 shadow-sm animate-fade-in-up stagger-6">
              <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4">Review History</h3>
              <ul className="space-y-2">
                {violation.reviews.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 text-sm">
                    <span className={`w-2 h-2 rounded-full ${r.decision === 'approved' ? 'bg-success' : 'bg-danger'}`} />
                    <span className="capitalize font-medium">{r.decision}</span>
                    <span className="text-xs text-muted ml-auto">{new Date(r.reviewedAt).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
