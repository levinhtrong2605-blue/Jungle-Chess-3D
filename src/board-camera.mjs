// Half-extents of the plinth and the occupied area, in board coordinates.
// The camera targets the center of the playing surface (y = 0.08).
export const maxTilt = Math.PI * 0.23;
export const maxYaw = Math.PI / 6;
export function boardHalfHeight(aspect, yaw, tilt) {
  const sin = Math.abs(Math.sin(yaw));
  const cos = Math.abs(Math.cos(yaw));
  const depth = (x, z) => (x * sin + z * cos) * Math.cos(tilt);
  const width = 3.825 * cos + 4.825 * sin;
  const base = depth(3.825, 4.825) + 0.84 * Math.sin(tilt);
  const pieces = depth(3.43, 4.43) + 1.30 * Math.sin(tilt);
  return 1.035 * Math.max(width / aspect, base, pieces);
}

// A tree in front of the board projects toward it by at most height * tan(tilt).
// Keep the entire crown outside the playing area over the allowed orbit.
export function treeClearsBoard(x, z, height) {
  const crown = 0.83;
  const reach = Math.max(0, -0.75 + 1.23 * height) * Math.tan(maxTilt);
  return Math.abs(x) > 3.825 + crown + reach * Math.sin(maxYaw)
    || z < -4.825 - crown || z > 4.825 + crown + reach;
}
