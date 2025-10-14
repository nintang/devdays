/**
 * React hooks for fetching ClimateTRACE API data
 * 
 * These hooks provide a convenient way to use the API in React components
 * with built-in loading and error states.
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import * as api from './index';
import type { Country, Sector } from './types.gen';

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Hook to fetch sectors
 */
export function useSectors(): UseApiState<Record<string, number>> {
  const [state, setState] = useState<UseApiState<Record<string, number>>>({
    data: null,
    loading: true,
    error: null,
    refetch: async () => {},
  });

  const fetchData = async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const { data, error } = await api.getSectors();
      if (error) throw new Error('Failed to fetch sectors');
      setState(prev => ({ ...prev, data: data || null, loading: false }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        error: err instanceof Error ? err : new Error('Unknown error'),
        loading: false,
      }));
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return {
    ...state,
    refetch: fetchData,
  };
}

/**
 * Hook to fetch subsectors
 */
export function useSubsectors(): UseApiState<string[]> {
  const [state, setState] = useState<UseApiState<string[]>>({
    data: null,
    loading: true,
    error: null,
    refetch: async () => {},
  });

  const fetchData = async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const { data, error } = await api.getSubsectors();
      if (error) throw new Error('Failed to fetch subsectors');
      setState(prev => ({ ...prev, data: data || null, loading: false }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        error: err instanceof Error ? err : new Error('Unknown error'),
        loading: false,
      }));
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return {
    ...state,
    refetch: fetchData,
  };
}

/**
 * Hook to fetch countries
 */
export function useCountries(): UseApiState<any> {
  const [state, setState] = useState<UseApiState<any>>({
    data: null,
    loading: true,
    error: null,
    refetch: async () => {},
  });

  const fetchData = async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const { data, error } = await api.getCountries();
      if (error) throw new Error('Failed to fetch countries');
      setState(prev => ({ ...prev, data: data || null, loading: false }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        error: err instanceof Error ? err : new Error('Unknown error'),
        loading: false,
      }));
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return {
    ...state,
    refetch: fetchData,
  };
}

/**
 * Hook to fetch emissions data with custom parameters
 */
export function useEmissions(params: {
  since?: number;
  to?: number;
  sector?: Sector[];
  countries?: Country[];
}) {
  const [state, setState] = useState<UseApiState<any>>({
    data: null,
    loading: true,
    error: null,
    refetch: async () => {},
  });

  const paramsKey = JSON.stringify(params);
  
  const fetchData = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const { data, error } = await api.getEmissions({
        query: params,
      });
      if (error) throw new Error('Failed to fetch emissions');
      setState(prev => ({ ...prev, data: data || null, loading: false }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        error: err instanceof Error ? err : new Error('Unknown error'),
        loading: false,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    ...state,
    refetch: fetchData,
  };
}

/**
 * Hook to fetch emission sources (assets)
 */
export function useAssets(params?: {
  year?: number;
  countries?: Country[];
  sectors?: Sector[];
  limit?: number;
  offset?: number;
}) {
  const [state, setState] = useState<UseApiState<any>>({
    data: null,
    loading: true,
    error: null,
    refetch: async () => {},
  });

  const paramsKey = JSON.stringify(params);
  
  const fetchData = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const { data, error } = await api.getAssets({
        query: params,
      });
      if (error) throw new Error('Failed to fetch assets');
      setState(prev => ({ ...prev, data: data || null, loading: false }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        error: err instanceof Error ? err : new Error('Unknown error'),
        loading: false,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    ...state,
    refetch: fetchData,
  };
}

/**
 * Hook to fetch a single asset by ID
 */
export function useAsset(sourceId: number | null) {
  const [state, setState] = useState<UseApiState<any>>({
    data: null,
    loading: true,
    error: null,
    refetch: async () => {},
  });

  const fetchData = useCallback(async () => {
    if (sourceId === null) {
      setState({ data: null, loading: false, error: null, refetch: async () => {} });
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const { data, error } = await api.getAssetById({
        path: { sourceId },
      });
      if (error) throw new Error('Failed to fetch asset');
      setState(prev => ({ ...prev, data: data || null, loading: false }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        error: err instanceof Error ? err : new Error('Unknown error'),
        loading: false,
      }));
    }
  }, [sourceId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    ...state,
    refetch: fetchData,
  };
}

