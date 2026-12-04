import { useCallback, useEffect, useState } from 'react';

export function useGeolocation(onLocation) {
  const [notice, setNotice] = useState('');
  const [locating, setLocating] = useState(false);
  const [map, setMap] = useState(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = setTimeout(() => setNotice(''), 7000);
    return () => clearTimeout(timeout);
  }, [notice]);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setNotice("La géolocalisation n'est pas prise en charge par cet appareil.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = { lat: position.coords.latitude, lng: position.coords.longitude };
        onLocation(location);
        setLocating(false);
        map?.flyTo([location.lat, location.lng], 11);
      },
      (error) => {
        setLocating(false);
        setNotice(error.code === 1
          ? 'Localisation refusée. Autorisez-la dans les réglages du navigateur pour voir les bornes proches de vous.'
          : 'Impossible de récupérer votre position. Réessayez dans un instant.');
      },
      { timeout: 10000 }
    );
  }, [map, onLocation]);

  return { locate, locating, notice, map, setMap };
}
