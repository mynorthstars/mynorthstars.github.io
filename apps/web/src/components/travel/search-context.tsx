'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';

export interface TravelSearchQuery {
  dest: string;
  date: string;
  guests: string;
  type: string;
}

interface TravelState {
  query: TravelSearchQuery | null;
  selectedPackageId: string | null;
}

interface TravelSearchContextValue extends TravelState {
  setQuery: (query: TravelSearchQuery) => void;
  clearQuery: () => void;
  selectPackage: (id: string) => void;
}

const TravelSearchContext = createContext<TravelSearchContextValue | null>(null);

export function readTravelState(search: string): TravelState {
  const params = new URLSearchParams(search);
  return {
    query: params.has('dest')
      ? {
          dest: params.get('dest') ?? '',
          date: params.get('date') ?? '',
          guests: params.get('guests') ?? '',
          type: params.get('type') ?? ''
        }
      : null,
    selectedPackageId: params.get('package')
  };
}

export function serializeTravelState(state: TravelState): string {
  const params = new URLSearchParams();
  if (state.query) {
    params.set('dest', state.query.dest);
    if (state.query.date) params.set('date', state.query.date);
    if (state.query.guests) params.set('guests', state.query.guests);
    if (state.query.type) params.set('type', state.query.type);
  }
  if (state.selectedPackageId) params.set('package', state.selectedPackageId);
  return params.toString();
}

/**
 * Shared Travel state (search query + selected package) kept in the URL.
 * The homepage search, the package listings and the booking notice consume
 * the same state, and reload/back-forward stay correct.
 */
export function TravelSearchProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TravelState>({ query: null, selectedPackageId: null });

  useEffect(() => {
    const sync = () => setState(readTravelState(window.location.search));
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const persist = useCallback((next: TravelState) => {
    setState(next);
    const search = serializeTravelState(next);
    const url = window.location.pathname + (search ? '?' + search : '') + window.location.hash;
    window.history.replaceState(null, '', url);
  }, []);

  const value = useMemo<TravelSearchContextValue>(
    () => ({
      ...state,
      setQuery: (query) => persist({ ...state, query }),
      clearQuery: () => persist({ ...state, query: null }),
      selectPackage: (id) => persist({ ...state, selectedPackageId: id })
    }),
    [state, persist]
  );

  return <TravelSearchContext.Provider value={value}>{children}</TravelSearchContext.Provider>;
}

export function useTravelSearch(): TravelSearchContextValue {
  const context = useContext(TravelSearchContext);
  if (!context) throw new Error('useTravelSearch must be used inside <TravelSearchProvider>');
  return context;
}
