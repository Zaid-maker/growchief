import { Controller } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';

@Controller()
export class JobsCron {
  constructor() {}

  @Interval(120000)
  async fixJobs() {}
}
