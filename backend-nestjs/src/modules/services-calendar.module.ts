import { Body, Controller, Injectable, Module, Param, Post } from '@nestjs/common';

export interface CapacitySlot {
  id: string;
  influencerId: string;
  startAtUtc: string;
  endAtUtc: string;
  capacity: number;
  bookedCount: number;
}

@Injectable()
export class ServicesCalendarService {
  private readonly slots = new Map<string, CapacitySlot>();

  openSlot(input: {
    influencerId: string;
    startAtUtc: string;
    endAtUtc: string;
    capacity: number;
  }): CapacitySlot {
    if (input.capacity <= 0) {
      throw new Error('Slot capacity must be positive');
    }
    const slot: CapacitySlot = {
      id: `slot_${Date.now()}`,
      influencerId: input.influencerId,
      startAtUtc: input.startAtUtc,
      endAtUtc: input.endAtUtc,
      capacity: input.capacity,
      bookedCount: 0,
    };
    this.slots.set(slot.id, slot);
    return slot;
  }

  // Mirrors PostgreSQL SELECT ... FOR UPDATE atomic capacity guard
  reserveCapacityAtomic(slotId: string): CapacitySlot {
    const slot = this.slots.get(slotId);
    if (!slot) throw new Error('Slot not found');
    if (slot.bookedCount >= slot.capacity) {
      throw new Error('Slot capacity exhausted');
    }
    const next = { ...slot, bookedCount: slot.bookedCount + 1 };
    this.slots.set(slotId, next);
    return next;
  }
}

@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendarService: ServicesCalendarService) {}

  @Post('slots')
  openSlot(
    @Body()
    body: {
      influencerId: string;
      startAtUtc: string;
      endAtUtc: string;
      capacity: number;
    },
  ) {
    return this.calendarService.openSlot(body);
  }

  @Post('slots/:slotId/reserve')
  reserveSlot(@Param('slotId') slotId: string) {
    return this.calendarService.reserveCapacityAtomic(slotId);
  }
}

@Module({
  controllers: [CalendarController],
  providers: [ServicesCalendarService],
  exports: [ServicesCalendarService],
})
export class ServicesCalendarModule {}
