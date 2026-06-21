import { PrismaClient } from '@prisma/client';
import Link from 'next/link';
import ActionButtons from '@/components/ActionButtons';

const prisma = new PrismaClient();

const statusBadge: Record<string, string> = {
  pending: 'bg-warning/10 text-warning border-warning/30',
  approved: 'bg-success/10 text-success border-success/30',
  rejected: 'bg-danger/10 text-danger border-danger/30',
};

export default async function CasesPage() {
  const violations = await prisma.violation.findMany({
    include: { image: true, camera: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary">Case Queue</h1>
        <p className="text-muted mt-1">
          {violations.length} total cases · {violations.filter(v => v.status === 'pending').length} pending review
        </p>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background">
              <th className="text-left px-5 py-3 text-[11px] font-semibold text-muted uppercase tracking-wider">Evidence</th>
              <th className="text-left px-5 py-3 text-[11px] font-semibold text-muted uppercase tracking-wider">Violation</th>
              <th className="text-left px-5 py-3 text-[11px] font-semibold text-muted uppercase tracking-wider">Camera</th>
              <th className="text-left px-5 py-3 text-[11px] font-semibold text-muted uppercase tracking-wider">Plate</th>
              <th className="text-left px-5 py-3 text-[11px] font-semibold text-muted uppercase tracking-wider">Confidence</th>
              <th className="text-left px-5 py-3 text-[11px] font-semibold text-muted uppercase tracking-wider">Status</th>
              <th className="text-left px-5 py-3 text-[11px] font-semibold text-muted uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody>
            {violations.map((v) => (
              <tr key={v.id} className="border-b border-border/50 hover:bg-background/50 transition-colors">
                <td className="px-5 py-3">
                  <Link href={`/case/${v.id}`} className="block">
                    <div className="w-16 h-12 rounded-lg overflow-hidden bg-gray-100">
                      {v.evidenceUrl ? (
                        <img src={v.evidenceUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted text-[10px]">N/A</div>
                      )}
                    </div>
                  </Link>
                </td>
                <td className="px-5 py-3">
                  <Link href={`/case/${v.id}`} className="font-medium text-foreground hover:text-accent transition-colors capitalize">
                    {v.violationType.replace(/_/g, ' ')}
                  </Link>
                  <div className="text-xs text-muted mt-0.5">{new Date(v.createdAt).toLocaleDateString()}</div>
                </td>
                <td className="px-5 py-3 text-foreground/70">{v.camera.name}</td>
                <td className="px-5 py-3">
                  {v.plateText ? (
                    <span className="font-mono font-semibold text-foreground bg-warning/10 px-2 py-0.5 rounded text-xs">
                      {v.plateText}
                    </span>
                  ) : (
                    <span className="text-muted text-xs">—</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent animate-bar-grow"
                        style={{ width: `${v.confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono text-foreground/70">{(v.confidence * 100).toFixed(0)}%</span>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-[11px] font-semibold uppercase tracking-wider px-2 py-1 rounded border ${statusBadge[v.status] || ''}`}>
                    {v.status}
                  </span>
                </td>
                <td className="px-5 py-3 w-56">
                  <ActionButtons violationId={v.id} currentStatus={v.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
