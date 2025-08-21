import { ApolloEnrichment } from '@growchief/shared-backend/enrichment/providers/apollo.enrichment';
import { DatagmaEnrichment } from '@growchief/shared-backend/enrichment/providers/datagma.enrichment';

export const providerList = [
  new ApolloEnrichment(),
  new DatagmaEnrichment(),
].sort((a, b) => a.priority - b.priority);
