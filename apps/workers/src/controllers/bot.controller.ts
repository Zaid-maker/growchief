import { EventPattern, Transport } from '@nestjs/microservices';
import { Controller } from '@nestjs/common';

@Controller()
export class BotController {
  constructor() {}
  @EventPattern('deactivate', Transport.REDIS)
  deactivate(data: { orgId: string }) {
    return true;
  }
}
