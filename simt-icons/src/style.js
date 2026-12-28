// The numbers that make the family. Everything that draws an icon reads them
// here, so the line, the opening and the dot cannot drift apart.

export const GRID = 24;

// The line is heavier below 20 px, where a light one breaks up.
export const LINE = { regular: 1.25, small: 1.65, smallBelow: 20 };

// The length an orbit is left open at rest.
export const OPENING = 3.6;

// The status dot, and the room kept clear around it. Its centre is on the r 9
// circle at 45 degrees up and to the right, so on a round icon it sits in the
// opening.
export const STATUS = { cx: 18.36, cy: 5.64, r: 2.25, clear: 1.5 };

// The opacity of the tint inside a selected icon.
export const TINT = 0.18;
