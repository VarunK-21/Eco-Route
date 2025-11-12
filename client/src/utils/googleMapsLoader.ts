export async function loadGoogleMaps(apiKey: string): Promise<any> {
  // If already loaded
  if (typeof (window as any).google !== 'undefined' && (window as any).google.maps) {
    return (window as any).google;
  }

  // Prevent duplicate loads
  const existingScript = document.querySelector('script[data-google-maps-loader="true"]') as HTMLScriptElement | null;
  if (existingScript) {
    return new Promise((resolve, reject) => {
      existingScript.addEventListener('load', () => resolve((window as any).google));
      existingScript.addEventListener('error', reject);
    });
  }

  const script = document.createElement('script');
  script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places,geometry&v=quarterly`;
  script.async = true;
  script.defer = true;
  script.setAttribute('data-google-maps-loader', 'true');

  document.head.appendChild(script);

  return new Promise((resolve, reject) => {
    script.onload = () => resolve((window as any).google);
    script.onerror = (err) => reject(err);
  });
}





