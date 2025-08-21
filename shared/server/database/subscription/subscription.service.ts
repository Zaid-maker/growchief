import { Injectable } from '@nestjs/common';
import { SubscriptionRepository } from '@growchief/shared-backend/database/subscription/subscription.repository';
import { Plans } from '@growchief/shared-both/billing/billing.interface';

@Injectable()
export class SubscriptionService {
  constructor(private _subscriptionService: SubscriptionRepository) {}

  updateCustomerId(orgId: string, customerId: string) {
    return this._subscriptionService.updateCustomerId(orgId, customerId);
  }

  changeSubscription(
    orgId: string,
    plan: Plans,
    interval: 'year' | 'month',
    isTrial?: boolean,
  ) {
    return this._subscriptionService.changeSubscription(
      orgId,
      plan,
      interval,
      isTrial,
    );
  }

  deleteSubscription(orgId: string) {
    return this._subscriptionService.deleteSubscription(orgId);
  }

  updateSubscriptionStatus(orgId: string, date: Date | null) {
    return this._subscriptionService.updateSubscriptionStatus(orgId, date!);
  }
}
