'use server';

import { PrismaClient } from '@prisma/client';
import { revalidatePath } from 'next/cache';

const prisma = new PrismaClient();

export async function updateViolationStatus(violationId: string, decision: 'approved' | 'rejected') {
  await prisma.violation.update({
    where: { id: violationId },
    data: { status: decision },
  });

  await prisma.review.create({
    data: {
      violationId,
      decision,
    },
  });

  revalidatePath('/');
  revalidatePath('/cases');
  revalidatePath(`/case/${violationId}`);
  revalidatePath('/analytics');
}
