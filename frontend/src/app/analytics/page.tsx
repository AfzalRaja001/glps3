import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const violationLabels: Record<string, string> = {
  helmet_non_compliance: 'Helmet',
  triple_riding: 'Triple Riding',
  wrong_side_driving: 'Wrong Side',
  seatbelt_non_compliance: 'Seatbelt',
  red_light_violation: 'Red Light',
  stop_line_violation: 'Stop Line',
  illegal_parking: 'Illegal Parking',
};

const barColors = [
  'bg-danger', 'bg-orange-500', 'bg-purple-600', 'bg-amber-600',
  'bg-red-700', 'bg-pink-600', 'bg-yellow-600',
];

export default async function AnalyticsPage() {
  const violations = await prisma.violation.findMany({ include: { camera: true } });
  const reviews = await prisma.review.findMany();

  const total = violations.length;
  const pending = violations.filter(v => v.status === 'pending').length;
  const approved = violations.filter(v => v.status === 'approved').length;
  const rejected = violations.filter(v => v.status === 'rejected').length;
  const avgConf = total ? violations.reduce((s, v) => s + v.confidence, 0) / total : 0;

  // Violation type breakdown
  const typeCounts: Record<string, number> = {};
  violations.forEach(v => { typeCounts[v.violationType] = (typeCounts[v.violationType] || 0) + 1; });
  const typeEntries = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]);
  const maxTypeCount = Math.max(...typeEntries.map(e => e[1]), 1);

  // Camera breakdown
  const cameraCounts: Record<string, number> = {};
  violations.forEach(v => { cameraCounts[v.camera.name] = (cameraCounts[v.camera.name] || 0) + 1; });
  const cameraEntries = Object.entries(cameraCounts).sort((a, b) => b[1] - a[1]);
  const maxCameraCount = Math.max(...cameraEntries.map(e => e[1]), 1);

  // Confidence distribution
  const confBands = [
    { label: 'High (≥85%)', min: 0.85, max: 1.01, color: 'bg-success' },
    { label: 'Medium (60-84%)', min: 0.60, max: 0.85, color: 'bg-warning' },
    { label: 'Low (<60%)', min: 0, max: 0.60, color: 'bg-danger' },
  ].map(band => ({
    ...band,
    count: violations.filter(v => v.confidence >= band.min && v.confidence < band.max).length,
  }));

  const kpis = [
    { label: 'Total Cases', value: total, icon: '📋', color: 'text-primary' },
    { label: 'Pending', value: pending, icon: '⏳', color: 'text-warning' },
    { label: 'Approved', value: approved, icon: '✅', color: 'text-success' },
    { label: 'Rejected', value: rejected, icon: '❌', color: 'text-danger' },
    { label: 'Avg Confidence', value: `${(avgConf * 100).toFixed(1)}%`, icon: '🎯', color: 'text-accent' },
    { label: 'Reviews Done', value: reviews.length, icon: '📝', color: 'text-primary' },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary">Analytics</h1>
        <p className="text-muted mt-1">System performance metrics and violation trends</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4 mb-10">
        {kpis.map((kpi, i) => (
          <div key={kpi.label} className={`bg-card border border-border rounded-xl p-4 shadow-sm animate-fade-in-up stagger-${i + 1}`}>
            <div className="text-xl mb-1">{kpi.icon}</div>
            <div className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</div>
            <div className="text-xs text-muted font-medium mt-0.5">{kpi.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Violations by Type */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm animate-fade-in-up stagger-3">
          <h2 className="text-sm font-semibold text-primary uppercase tracking-wider mb-6">Violations by Type</h2>
          <div className="space-y-4">
            {typeEntries.map(([type, count], i) => (
              <div key={type}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-foreground">{violationLabels[type] || type}</span>
                  <span className="font-mono text-muted">{count}</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${barColors[i % barColors.length]} animate-bar-grow`}
                    style={{ width: `${(count / maxTypeCount) * 100}%`, animationDelay: `${i * 0.1}s` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Camera Hotspots */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm animate-fade-in-up stagger-4">
          <h2 className="text-sm font-semibold text-primary uppercase tracking-wider mb-6">Camera Hotspots</h2>
          <div className="space-y-4">
            {cameraEntries.map(([cam, count], i) => (
              <div key={cam}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-foreground">{cam}</span>
                  <span className="font-mono text-muted">{count}</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent animate-bar-grow"
                    style={{ width: `${(count / maxCameraCount) * 100}%`, animationDelay: `${i * 0.1}s` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Confidence Distribution */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm animate-fade-in-up stagger-5">
          <h2 className="text-sm font-semibold text-primary uppercase tracking-wider mb-6">Confidence Distribution</h2>
          <div className="space-y-5">
            {confBands.map((band) => (
              <div key={band.label}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-foreground">{band.label}</span>
                  <span className="font-mono text-muted">{band.count} cases</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${band.color} animate-bar-grow`}
                    style={{ width: total ? `${(band.count / total) * 100}%` : '0%' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Approval Rate */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm animate-fade-in-up stagger-6">
          <h2 className="text-sm font-semibold text-primary uppercase tracking-wider mb-6">Review Outcomes</h2>
          <div className="flex items-center justify-center gap-6 py-4">
            {[
              { label: 'Approved', count: approved, color: 'border-success text-success' },
              { label: 'Rejected', count: rejected, color: 'border-danger text-danger' },
              { label: 'Pending', count: pending, color: 'border-warning text-warning' },
            ].map((item) => (
              <div key={item.label} className={`w-28 h-28 rounded-full border-4 ${item.color} flex flex-col items-center justify-center`}>
                <span className="text-2xl font-bold">{item.count}</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider mt-0.5">{item.label}</span>
              </div>
            ))}
          </div>
          <div className="text-center mt-4">
            <p className="text-xs text-muted">
              Approval Rate: <span className="font-bold text-success">{approved + rejected > 0 ? `${((approved / (approved + rejected)) * 100).toFixed(0)}%` : 'N/A'}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
