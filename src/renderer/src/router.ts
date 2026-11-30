import { useSyncExternalStore } from 'react';

export type Route =
  | { name: 'list' }
  | { name: 'setup' }
  | { name: 'session' }
  | { name: 'stats' }
  | { name: 'learn' }
  | { name: 'guide'; id: string }
  | { name: 'plan'; id: string }
  | { name: 'roadmap' }
  | { name: 'topic'; id: string }
  | { name: 'mock' }
  | { name: 'playground' }
  | { name: 'problem'; slug: string };

const SIMPLE = ['setup', 'session', 'stats', 'learn', 'mock', 'playground', 'roadmap'] as const;

function parse(hash: string): Route {
  const m = /^#\/problems\/([a-z0-9-]+)$/.exec(hash);
  if (m) return { name: 'problem', slug: m[1]! };
  const g = /^#\/learn\/(guide|plan)\/([a-z0-9-]+)$/.exec(hash);
  if (g) return g[1] === 'guide' ? { name: 'guide', id: g[2]! } : { name: 'plan', id: g[2]! };
  const t = /^#\/roadmap\/([a-z0-9-]+)$/.exec(hash);
  if (t) return { name: 'topic', id: t[1]! };
  for (const name of SIMPLE) if (hash === `#/${name}`) return { name };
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
  switch (route.name) {
    case 'problem':
      return `#/problems/${route.slug}`;
    case 'guide':
      return `#/learn/guide/${route.id}`;
    case 'plan':
      return `#/learn/plan/${route.id}`;
    case 'topic':
      return `#/roadmap/${route.id}`;
    case 'list':
      return '#/';
    default:
      return `#/${route.name}`;
  }
}

export function navigate(route: Route): void {
  const target = href(route);
  if (window.location.hash !== target) window.location.hash = target;
}
