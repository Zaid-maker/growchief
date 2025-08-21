import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SharedServerModule } from '@growchief/shared-backend/shared-server.module';
import { JobsCron } from '@growchief/cron/cron/fix.jobs.cron';
import { getTemporalModule } from '@growchief/shared-backend/temporal/temporal.module';

@Module({
  imports: [
    SharedServerModule,
    ScheduleModule.forRoot(),
    getTemporalModule(false),
  ],
  controllers: [],
  providers: [JobsCron],
  get exports() {
    return [...this.providers, ...this.imports];
  },
})
export class AppModule {}
