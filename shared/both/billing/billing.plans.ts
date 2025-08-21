import { Plans } from '@growchief/shared-both/billing/billing.interface';

export enum identifier {
  normal = 'normal',
  team = 'team',
  ultra = 'ultra',
}

export const billingPlans: Plans[] = [
  {
    identifier: identifier.normal,
    name: 'Normal',
    month: {
      price: 50,
      currency: 'usd',
    },
    year: {
      price: 500,
      currency: 'usd',
    },
  },
  {
    identifier: identifier.team,
    name: 'Team',
    month: {
      price: 100,
      currency: 'usd',
    },
    year: {
      price: 1000,
      currency: 'usd',
    },
  },
  {
    identifier: identifier.ultra,
    name: 'Ultra',
    month: {
      price: 200,
      currency: 'usd',
    },
    year: {
      price: 2000,
      currency: 'usd',
    },
  },
];
