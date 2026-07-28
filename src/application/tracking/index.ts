export interface TrackingModuleBoundary {
  supportsFoodTracking: boolean;
  supportsInstamartTracking: boolean;
  supportsDineoutBookingStatus: boolean;
}

export const TRACKING_MODULE_BOUNDARY: TrackingModuleBoundary = {
  supportsFoodTracking: false,
  supportsInstamartTracking: false,
  supportsDineoutBookingStatus: false
};
