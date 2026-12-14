// Centralized runtime environment variables (Vite import.meta.env)
export const ENV = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || "",
  WEATHER_API_URL:
    import.meta.env.VITE_WEATHER_API_URL || "https://api.open-meteo.com/v1/forecast",
  APP_NAME: import.meta.env.VITE_APP_NAME || "NestWise",
};
