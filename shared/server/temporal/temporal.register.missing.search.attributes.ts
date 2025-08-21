import {
  Global,
  Inject,
  Injectable,
  Module,
  OnModuleInit,
} from '@nestjs/common';
import { TEMPORAL_CLIENT } from 'nestjs-temporal-core';
import { Client, Connection } from '@temporalio/client';
import { SearchAttributeType } from '@temporalio/common';

@Injectable()
export class TemporalRegisterMissingSearchAttributes implements OnModuleInit {
  constructor(@Inject(TEMPORAL_CLIENT) private _client: Client) {}

  async onModuleInit(): Promise<void> {
    const connection = this._client.connection as Connection;

    const { customAttributes } =
      await connection.operatorService.listSearchAttributes({
        namespace: process.env.TEMPORAL_NAMESPACE || 'default',
      });

    const neededAttribute = ['workflowId', 'nodeId', 'botId', 'organizationId'];
    const missingAttributes = neededAttribute.filter(
      (attr) => !customAttributes[attr],
    );

    if (missingAttributes.length > 0) {
      await connection.operatorService.addSearchAttributes({
        namespace: process.env.TEMPORAL_NAMESPACE || 'default',
        searchAttributes: missingAttributes.reduce((all, current) => {
          all[current] = 1;
          return all;
        }, {}),
      });
    }
  }
}

@Global()
@Module({
  imports: [],
  controllers: [],
  providers: [TemporalRegisterMissingSearchAttributes],
  get exports() {
    return this.providers;
  },
})
export class TemporalRegisterMissingSearchAttributesModule {}
