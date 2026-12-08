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
        const { latitude, longitude, accuracy, heading, speed } = position.coords;
        const location = {
          lat: latitude,
          lng: longitude,
          accuracy: Number.isFinite(accuracy) ? accuracy : null,
          heading: Number.isFinite(heading) ? heading : null,
          speed: Number.isFinite(speed) ? speed : null,
          timestamp: Number.isFinite(position.timestamp) ? position.timestamp : Date.now(),
        };
        onLocation(location);
        setLocating(false);
        map?.flyTo([location.lat, location.lng], Math.max(map.getZoom(), 15));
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
