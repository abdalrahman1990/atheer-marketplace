export type BookingStatus =
  | 'requested'
  | 'countered'
  | 'awaiting_payment'
  | 'confirmed'
  | 'draft_submitted'
  | 'revision_requested'
  | 'approved'
  | 'published'
  | 'completed'
  | 'disputed'
  | 'declined'
  | 'expired'
  | 'cancelled';

export interface TransitionContext {
  requiresDraft: boolean;
  revisionsUsed: number;
  revisionsAllowed: number;
}

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  requested: ['countered', 'awaiting_payment', 'declined', 'expired', 'cancelled'],
  countered: ['awaiting_payment', 'declined', 'expired', 'cancelled'],
  awaiting_payment: ['confirmed', 'expired', 'cancelled'],
  confirmed: ['draft_submitted', 'published', 'cancelled', 'disputed'],
  draft_submitted: ['revision_requested', 'approved', 'cancelled', 'disputed'],
  revision_requested: ['draft_submitted', 'cancelled', 'disputed'],
  approved: ['published', 'cancelled', 'disputed'],
  published: ['completed', 'disputed'], // Strictly NO cancellation after publish
  completed: [],
  disputed: ['completed', 'cancelled', 'approved'], // Resolved via dispute outcome
  declined: [],
  expired: [],
  cancelled: [],
};

export function canTransitionBooking(
  from: BookingStatus,
  to: BookingStatus,
  ctx: TransitionContext,
): { allowed: boolean; reason?: string } {
  const candidates = ALLOWED_TRANSITIONS[from] ?? [];
  if (!candidates.includes(to)) {
    return { allowed: false, reason: `Transition from ${from} to ${to} is not permitted.` };
  }

  if (from === 'confirmed' && to === 'published' && ctx.requiresDraft) {
    return { allowed: false, reason: 'Service requires draft approval before publishing.' };
  }

  if (from === 'confirmed' && to === 'draft_submitted' && !ctx.requiresDraft) {
    return { allowed: false, reason: 'Service does not require a draft; publish directly.' };
  }

  if (to === 'revision_requested' && ctx.revisionsUsed >= ctx.revisionsAllowed) {
    return { allowed: false, reason: 'Maximum allowed revisions reached.' };
  }

  return { allowed: true };
}
