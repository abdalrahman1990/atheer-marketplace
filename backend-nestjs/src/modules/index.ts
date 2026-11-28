import { Module } from '@nestjs/common';

// Phase 3 & Phase 4 module boundaries (Phase 2 modules live in dedicated files)
@Module({})
export class BookingsModule {}

@Module({})
export class ChatModule {}

@Module({})
export class PaymentsLedgerModule {}

@Module({})
export class DisputesModule {}

@Module({})
export class AdminModule {}
