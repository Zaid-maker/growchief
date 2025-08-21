import { Global, Module } from '@nestjs/common';
import { BullMqClient } from '@growchief/shared-backend/bull-mq-transport-new/client';

@Global()
@Module({
  providers: [BullMqClient],
  exports: [BullMqClient],
})
export class BullMqModule {}
