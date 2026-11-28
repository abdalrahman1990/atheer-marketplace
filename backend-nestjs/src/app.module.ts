import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth.module';
import { ProfilesModule } from './modules/profiles.module';
import { SearchModule } from './modules/search.module';
import { ServicesCalendarModule } from './modules/services-calendar.module';
import {
  AdminModule,
  BookingsModule,
  ChatModule,
  DisputesModule,
  PaymentsLedgerModule,
} from './modules';

@Module({
  imports: [
    AuthModule,
    ProfilesModule,
    ServicesCalendarModule,
    SearchModule,
    BookingsModule,
    ChatModule,
    PaymentsLedgerModule,
    DisputesModule,
    AdminModule,
  ],
})
export class AppModule {}
