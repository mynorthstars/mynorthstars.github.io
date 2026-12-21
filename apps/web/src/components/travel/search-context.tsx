'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react';

export interface TravelSearchQuery {
  dest: string;
  guests: string;
  type: string;
}

interface TravelState {
  query: TravelSearchQuery | null;
  /** Selected travel date (YYYY-MM-DD) – shared by search, listings and wizard. */
  date: string;
  selectedPackageId: string | null;
}

interface TravelSearchContextValue extends TravelState {
  setQuery: (query: TravelSearchQuery) => void;
  setDate: (date: string) => void;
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
          guests: params.get('guests') ?? '',
          type: params.get('type') ?? ''
        }
      : null,
    date: params.get('date') ?? '',
    selectedPackageId: params.get('package')
  };
}

export function serializeTravelState(state: TravelState): string {
  const params = new URLSearchParams();
  if (state.query) {
    params.set('dest', state.query.dest);
    if (state.query.guests) params.set('guests', state.query.guests);
    if (state.query.type) params.set('type', state.query.type);
  }
  if (state.date) params.set('date', state.date);
  if (state.selectedPackageId) params.set('package', state.selectedPackageId);
  return params.toString();
}

/**
 * Shared Travel state kept in the URL: search query, travel date and the
 * selected package. Personal customer data never belongs here.
 */
export function TravelSearchProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TravelState>({
    query: null,
    date: '',
    selectedPackageId: null
  });
  // Authoritative copy so consecutive updates never overwrite each other.
  const stateRef = useRef(state);

  useEffect(() => {
    const sync = () => {
      const next = readTravelState(window.location.search);
      stateRef.current = next;
      setState(next);
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const persist = useCallback((patch: Partial<TravelState>) => {
    const next = { ...stateRef.current, ...patch };
    stateRef.current = next;
    setState(next);
    const search = serializeTravelState(next);
    const url = window.location.pathname + (search ? '?' + search : '') + window.location.hash;
    window.history.replaceState(null, '', url);
  }, []);

  const value = useMemo<TravelSearchContextValue>(
    () => ({
      ...state,
      setQuery: (query) => persist({ query }),
      setDate: (date) => persist({ date }),
      clearQuery: () => persist({ query: null }),
      selectPackage: (id) => persist({ selectedPackageId: id })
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
