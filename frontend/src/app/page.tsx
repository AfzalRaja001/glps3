import { PrismaClient } from '@prisma/client';
import Link from 'next/link';
import ActionButtons from '@/components/ActionButtons';

const prisma = new PrismaClient();

const violationColors: Record<string, string> = {
  helmet_non_compliance: 'bg-danger',
  triple_riding: 'bg-orange-500',
  wrong_side_driving: 'bg-purple-600',
  seatbelt_non_compliance: 'bg-amber-600',
  red_light_violation: 'bg-red-700',
  stop_line_violation: 'bg-pink-600',
  illegal_parking: 'bg-yellow-600',
};

export default async function DashboardPage() {
  const [violations, totalCount, pendingCount, approvedCount] = await Promise.all([
    prisma.violation.findMany({
      include: { image: true, camera: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.violation.count(),
    prisma.violation.count({ where: { status: 'pending' } }),
    prisma.violation.count({ where: { status: 'approved' } }),
  ]);

  const avgConfidence = violations.length
    ? (violations.reduce((sum, v) => sum + v.confidence, 0) / violations.length)
    : 0;

  const stats = [
    { label: 'Total Cases', value: totalCount, icon: '📋', color: 'text-primary' },
    { label: 'Pending Review', value: pendingCount, icon: '⏳', color: 'text-warning' },
    { label: 'Approved', value: approvedCount, icon: '✅', color: 'text-success' },
    { label: 'Avg Confidence', value: `${(avgConfidence * 100).toFixed(1)}%`, icon: '🎯', color: 'text-accent' },
  ];

  return (
    <div className="p-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary">Dashboard</h1>
        <p className="text-muted mt-1">Active Learning Review Queue · Demo Mode</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-10">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className={`bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow animate-fade-in-up stagger-${i + 1}`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{stat.icon}</span>
            </div>
            <div className={`text-3xl font-bold ${stat.color} animate-count-up`}>
              {stat.value}
            </div>
            <div className="text-sm text-muted mt-1 font-medium">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Section Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-foreground">Recent Violations</h2>
        <Link href="/cases" className="text-sm text-accent hover:text-accent-light font-medium transition-colors">
          View All Cases →
        </Link>
      </div>

      {/* Violation Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {violations.map((v, i) => {
          const explanation = JSON.parse(v.explanationJson);
          const badgeColor = violationColors[v.violationType] || 'bg-danger';
          return (
            <div
              key={v.id}
              className={`bg-card border border-border rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 shadow-sm group flex flex-col animate-fade-in-up stagger-${i + 1}`}
            >
              <Link href={`/case/${v.id}`} className="block">
                <div className="h-52 bg-gray-100 relative overflow-hidden flex items-center justify-center">
                  {v.evidenceUrl ? (
                    <img
                      src={v.evidenceUrl}
                      alt={v.violationType}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="text-muted font-mono text-sm">[No Image]</div>
                  )}
                  <div className={`absolute top-3 left-3 ${badgeColor} text-white text-[11px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider shadow-sm`}>
                    {v.violationType.replace(/_/g, ' ')}
                  </div>
                  <div className="absolute top-3 right-3 bg-black/70 text-white text-xs font-mono px-2 py-1 rounded-md shadow-sm">
                    {(v.confidence * 100).toFixed(1)}%
                  </div>
                </div>
              </Link>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="text-sm text-foreground/80 font-medium">{v.camera.name}</div>
                    <div className="text-xs text-muted mt-0.5">
                      {new Date(v.image.timestamp).toLocaleString()}
                    </div>
                  </div>
                  {v.plateText && (
                    <div className="bg-warning/10 text-warning border border-warning/30 font-mono font-bold px-2.5 py-1 rounded-md text-xs">
                      {v.plateText}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 mb-5 flex-1">
                  <h4 className="text-[11px] font-semibold text-primary uppercase tracking-wider">
                    Rule Engine
                  </h4>
                  <ul className="text-[13px] text-foreground/70 space-y-1">
                    {explanation.slice(0, 3).map((exp: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-accent mt-0.5 font-bold text-xs">↳</span>
                        <span>{exp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <ActionButtons violationId={v.id} currentStatus={v.status} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
