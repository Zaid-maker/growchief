import 'source-map-support/register';
import { NestFactory } from '@nestjs/core';

import { MicroserviceOptions } from '@nestjs/microservices';
import { BullMqServer } from '@growchief/shared-backend/bull-mq-transport-new/strategy';
import { AppModule } from '@growchief/workers/app/app.module';

async function bootstrap() {
  // some comment again
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      strategy: new BullMqServer(),
    },
  );

  await app.listen();
}

bootstrap();
