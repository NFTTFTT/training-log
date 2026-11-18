import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'train'; sessionId: string }
  | { name: 'history'; exercise: string | null }
  | { name: 'plans' }
  | { name: 'equipment' }
  | { name: 'backup' };

function safeDecode(s: string): string {
  try { return decodeURIComponent(s); } catch { return s; }
}

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '');
  const parts = path.split('/').filter(Boolean);
  const [head, arg] = parts;
  switch (head) {
    case 'train':
      return arg ? { name: 'train', sessionId: safeDecode(arg) } : { name: 'home' };
    case 'history':
      return { name: 'history', exercise: arg ? safeDecode(arg) : null };
    case 'plans':
    case 'equipment':
    case 'backup':
      return parts.length === 1 ? { name: head } : { name: 'home' };
    default:
      return { name: 'home' };
  }
}

export function toHash(route: Route): string {
  switch (route.name) {
    case 'home': return '#/';
    case 'train': return '#/train/' + encodeURIComponent(route.sessionId);
    case 'history': return route.exercise === null ? '#/history' : '#/history/' + encodeURIComponent(route.exercise);
    default: return '#/' + route.name;
  }
}

export function navigate(route: Route): void {
  location.hash = toHash(route);
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', onChange);
    onChange();
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
