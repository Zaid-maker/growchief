import { Module } from '@nestjs/common';
import { SharedServerModule } from '@growchief/shared-backend/shared-server.module';
import { getTemporalModule } from '@growchief/shared-backend/temporal/temporal.module';

@Module({
  imports: [SharedServerModule, getTemporalModule(false)],
  controllers: [],
  providers: [],
  get exports() {
    return [...this.providers, ...this.imports];
  },
})
export class AppModule {}
