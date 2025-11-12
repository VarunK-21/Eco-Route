// API utility for making backend requests
// Uses environment variable for API base URL, falls back to localhost in development

const getApiBaseUrl = (): string => {
  // In production, use the environment variable
  if (process.env.REACT_APP_API_BASE_URL) {
    return process.env.REACT_APP_API_BASE_URL;
  }
  
  // In development, use localhost
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:5000';
  }
  
  // Fallback (shouldn't happen in production, but just in case)
  return '';
};

export const API_BASE_URL = getApiBaseUrl();

export const api = {
  // Health check
  health: () => `${API_BASE_URL}/api/health`,
  
  // Route options
  routesOptions: () => `${API_BASE_URL}/api/routes/options`,
  
  // Route details
  routesDetails: () => `${API_BASE_URL}/api/routes/details`,
  
  // Sort routes
  routesSort: () => `${API_BASE_URL}/api/routes/sort`,
  
  // Vehicle recognition
  vehicleRecognize: () => `${API_BASE_URL}/api/vehicle/recognize`,
};

