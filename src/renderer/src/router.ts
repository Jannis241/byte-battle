import { useSyncExternalStore } from 'react';

export type Route = { name: 'list' } | { name: 'problem'; slug: string };

function parse(hash: string): Route {
  const m = /^#\/problems\/([a-z0-9-]+)$/.exec(hash);
  if (m) return { name: 'problem', slug: m[1]! };
  return { name: 'list' };
}

function subscribe(cb: () => void): () => void {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return parse(hash);
}

export function href(route: Route): string {
  return route.name === 'problem' ? `#/problems/${route.slug}` : '#/';
}

export function navigate(route: Route): void {
  window.location.hash = href(route);
}
