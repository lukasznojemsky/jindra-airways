// Předpověď počasí z Open-Meteo (zdarma, bez klíče).
export type Weather = {
  now: { temp: number; code: number };
  days: { day: string; max: number; min: number; code: number }[];
};

export function weatherUrl(lat: number, lon: number): string {
  return `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=5`;
}

export function parseWeather(json: any): Weather {
  return {
    now: { temp: Math.round(json.current.temperature_2m), code: json.current.weather_code },
    days: json.daily.time.map((day: string, i: number) => ({
      day,
      max: Math.round(json.daily.temperature_2m_max[i]),
      min: Math.round(json.daily.temperature_2m_min[i]),
      code: json.daily.weather_code[i],
    })),
  };
}

/** Kódy WMO přeložené do češtiny. */
export function weatherText(code: number): string {
  if (code === 0) return 'Jasno';
  if (code <= 2) return 'Polojasno';
  if (code === 3) return 'Zataženo';
  if (code <= 48) return 'Mlha';
  if (code <= 57) return 'Mrholení';
  if (code <= 67) return 'Déšť';
  if (code <= 77) return 'Sněžení';
  if (code <= 82) return 'Přeháňky';
  if (code <= 86) return 'Sněhové přeháňky';
  return 'Bouřky';
}

export function weatherIcon(code: number): string {
  if (code === 0) return '☀️';
  if (code <= 2) return '⛅';
  if (code === 3) return '☁️';
  if (code <= 48) return '🌫️';
  if (code <= 67 || (code >= 80 && code <= 82)) return '🌧️';
  if (code <= 77 || code <= 86) return '❄️';
  return '⛈️';
}
