import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

/**
 * Hook para buscar dados do Supabase com atualização em tempo real.
 * Substitui o useStorageData que usava localStorage + CustomEvent.
 *
 * @param {string} table - Nome da tabela no Supabase
 * @param {Function} fetcher - Função async que retorna os dados (ex: salesApi.getAll)
 * @param {Object} options - Opções adicionais
 * @param {Array} options.deps - Dependências extras para re-fetch
 * @returns {{ data: Array, loading: boolean, error: Error|null, refresh: Function }}
 */
export function useSupabaseData(table, fetcher, options = {}) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { deps = [] } = options;

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetcher();
      setData(result || []);
    } catch (err) {
      console.error(`Erro ao buscar ${table}:`, err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [table, fetcher, ...deps]);

  // Fetch inicial
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel(`realtime:${table}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => {
          // Re-fetch quando houver qualquer mudança
          refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [table, refresh]);

  return { data, loading, error, refresh };
}

/**
 * Hook simplificado para dados que não precisam de realtime.
 * Útil para fetches pontuais.
 */
export function useSupabaseFetch(fetcher, deps = []) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const result = await fetcher();
      setData(result || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, deps);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}
