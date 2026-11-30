import { useSyncExternalStore } from 'react';

export type Route = { name: 'list' } | { name: 'setup' } | { name: 'session' } | { name: 'stats' } | { name: 'problem'; slug: string };

function parse(hash: string): Route {
  const m = /^#\/problems\/([a-z0-9-]+)$/.exec(hash);
  if (m) return { name: 'problem', slug: m[1]! };
  if (hash === '#/setup') return { name: 'setup' };
  if (hash === '#/session') return { name: 'session' };
  if (hash === '#/stats') return { name: 'stats' };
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

export function currentRoute(): Route {
  return parse(window.location.hash);
}

export function href(route: Route): string {
  if (route.name === 'problem') return `#/problems/${route.slug}`;
  if (route.name === 'session') return '#/session';
  if (route.name === 'stats') return '#/stats';
  return route.name === 'setup' ? '#/setup' : '#/';
}

export function navigate(route: Route): void {
  const target = href(route);
  if (window.location.hash !== target) window.location.hash = target;
}
