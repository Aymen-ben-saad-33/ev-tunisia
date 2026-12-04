import { useContext } from 'react';
import { StationsContext } from '../context/StationsContext.js';

export function useStations() {
  const ctx = useContext(StationsContext);
  if (!ctx) throw new Error('useStations doit être utilisé dans <StationsProvider>');
  return ctx;
}
