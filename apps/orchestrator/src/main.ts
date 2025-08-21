import 'source-map-support/register';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '@growchief/orchestrator/app.module';

async function bootstrap() {
  // some comment again
  const app = await NestFactory.createApplicationContext(AppModule);
  app.enableShutdownHooks();
}

bootstrap();
