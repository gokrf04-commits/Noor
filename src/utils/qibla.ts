/**
 * Calculates the Qibla bearing (direction) in degrees from the North
 * for a given latitude and longitude.
 * Kaaba coordinates: Latitude 21.422487, Longitude 39.826206
 */
export function calculateQiblaDirection(latitude: number, longitude: number): number {
  const latKaaba = (21.422487 * Math.PI) / 180.0;
  const lonKaaba = (39.826206 * Math.PI) / 180.0;

  const latUser = (latitude * Math.PI) / 180.0;
  const lonUser = (longitude * Math.PI) / 180.0;

  const dLon = lonKaaba - lonUser;

  const y = Math.sin(dLon);
  const x =
    Math.cos(latUser) * Math.tan(latKaaba) -
    Math.sin(latUser) * Math.cos(dLon);

  let qiblaBearing = Math.atan2(y, x);
  qiblaBearing = (qiblaBearing * 180.0) / Math.PI;

  // Normalize to 0-360 range
  return (qiblaBearing + 360.0) % 360.0;
}

// Request Device Orientation Permission for iOS / Android if needed
export async function requestOrientationPermission(): Promise<boolean> {
  const doc = window as any;
  if (
    typeof DeviceOrientationEvent !== 'undefined' &&
    typeof (DeviceOrientationEvent as any).requestPermission === 'function'
  ) {
    try {
      const permissionState = await (DeviceOrientationEvent as any).requestPermission();
      return permissionState === 'granted';
    } catch (error) {
      console.error('Error requesting device orientation permission:', error);
      return false;
    }
  }
  return true; // assumed true for standard browsers
}
