/** Same rule as the backend's PIN_PATTERN: 4 to 12 digits. */
export const PIN_MIN = 4;
export const PIN_MAX = 12;

/** True when a PIN has an allowed length (the field keeps it digits-only). */
export function isValidPin(pin: string): boolean {
  return pin.length >= PIN_MIN && pin.length <= PIN_MAX;
}
