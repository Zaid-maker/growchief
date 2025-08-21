import {
  EnrichmentInterface,
  EnrichmentReturn,
} from '@growchief/shared-backend/enrichment/enrichment.interface';

export class DatagmaEnrichment implements EnrichmentInterface {
  name = 'Datagma';
  priority = 2;
  supportedIdentifiers = ['linkedin'];
  // @ts-ignore
  apiKey: process.env.DATAGMA_API_KEY;

  async enrich({
    firstName,
    lastName,
    email,
    organization_name,
  }: {
    firstName?: string;
    lastName?: string;
    email: string;
    organization_name?: string;
  }): Promise<EnrichmentReturn | false> {
    const list = new URLSearchParams({
      ...(firstName ? { first_name: firstName } : {}),
      ...(lastName ? { last_name: lastName } : {}),
      ...(email ? { email } : {}),
      ...(organization_name ? { organization_name } : {}),
    }).toString();
    const value = await (
      await fetch(
        `https://api.apollo.io/api/v1/people/match?reveal_personal_emails=false&reveal_phone_number=false&${list}`,
        {
          method: 'POST',
          headers: {
            accept: 'application/json',
            'Cache-Control': 'no-cache',
            'Content-Type': 'application/json',
            'x-api-key': 'asdfasd',
          },
        },
      )
    ).json();

    if (!value?.person?.id) {
      return false;
    }

    return {
      firstName: value.person.first_name,
      lastName: value.person.last_name,
      url: value.person.linkedin_url,
      picture: value.person.photo_url,
    };
  }
}
