'use client';

import { updateViolationStatus } from '@/app/actions';
import { useTransition } from 'react';

interface ActionButtonsProps {
  violationId: string;
  currentStatus: string;
}

export default function ActionButtons({ violationId, currentStatus }: ActionButtonsProps) {
  const [isPending, startTransition] = useTransition();

  if (currentStatus !== 'pending') {
    return (
      <div className={`text-center py-2 rounded-lg text-sm font-semibold uppercase tracking-wide ${
        currentStatus === 'approved'
          ? 'bg-success/10 text-success border border-success/20'
          : 'bg-danger/10 text-danger border border-danger/20'
      }`}>
        {currentStatus === 'approved' ? '✓ Approved' : '✕ Rejected'}
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <button
        disabled={isPending}
        onClick={() => startTransition(() => updateViolationStatus(violationId, 'approved'))}
        className="flex-1 bg-success/10 text-success border border-success/30 hover:bg-success hover:text-white py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
      >
        {isPending ? '...' : 'Approve'}
      </button>
      <button
        disabled={isPending}
        onClick={() => startTransition(() => updateViolationStatus(violationId, 'rejected'))}
        className="flex-1 bg-danger/10 text-danger border border-danger/30 hover:bg-danger hover:text-white py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
      >
        {isPending ? '...' : 'Reject'}
      </button>
    </div>
  );
}
