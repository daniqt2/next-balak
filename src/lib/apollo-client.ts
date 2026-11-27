import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  createHttpLink,
} from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { fixAllCaps } from './text-case';

// Use NEXT_PUBLIC_* so both server and client work; optionally set CONTENTFUL_* (no NEXT_PUBLIC_) on server for token security
const spaceId =
  process.env.NEXT_PUBLIC_CONTENTFUL_SPACE_ID ||
  process.env.CONTENTFUL_SPACE_ID ||
  process.env.NUXT_PUBLIC_SPACE_ID;
const accessToken =
  process.env.NEXT_PUBLIC_CONTENTFUL_ACCESS_TOKEN ||
  process.env.CONTENTFUL_ACCESS_TOKEN ||
  process.env.NUXT_ACCESS_TOKEN;

export const isContentfulPreview =
  process.env.NEXT_PUBLIC_CONTENTFUL_PREVIEW === 'true' ||
  process.env.CONTENTFUL_PREVIEW === 'true';

if (!spaceId || !accessToken) {
  throw new Error(
    'Missing Contentful env: set NEXT_PUBLIC_CONTENTFUL_SPACE_ID and NEXT_PUBLIC_CONTENTFUL_ACCESS_TOKEN'
  );
}

const httpLink = createHttpLink({
  uri: `https://graphql.contentful.com/content/v1/spaces/${spaceId}`,
});

const authLink = setContext((_, { headers }) => {
  return {
    headers: {
      ...headers,
      authorization: `Bearer ${accessToken}`,
    },
  };
});

const previewVariableLink = new ApolloLink((operation, forward) => {
  if (isContentfulPreview) {
    operation.variables = { ...operation.variables, preview: true };
  }
  return forward(operation);
});

export const apolloClient = new ApolloClient({
  link: previewVariableLink.concat(authLink).concat(httpLink),
  cache: new InMemoryCache({
    /**
     * Some names are typed in ALL CAPS in Contentful; show them in title case
     * everywhere (cards, maps, page titles, JSON-LD) from this one place.
     */
    typePolicies: {
      Coll: { fields: { name: { read: fixAllCaps } } },
      InterestSpot: { fields: { title: { read: fixAllCaps } } },
      Route: { fields: { title: { read: fixAllCaps } } },
      RouteGroup: { fields: { title: { read: fixAllCaps } } },
    },
  }),
  defaultOptions: {
    watchQuery: {
      errorPolicy: 'all',
    },
    query: {
      errorPolicy: 'all',
    },
  },
});

export const getApolloClient = () => apolloClient;
