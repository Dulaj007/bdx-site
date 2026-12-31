// When things happen on the road down the page. A position is the number of a scene and how far through it, so 2.5 is halfway through the third.
export const CLICKS = [0.14, 0.34, 0.54, 0.74];  // in the scene with the website, from 0 to 1
export const INSIDE = 3.15;  // where the first panel of the window comes forward
export const STEP = 0.155;  // and how long each one stays
export const INSIDE_STAYS = 1 - 100 / 460;  // the panels leave with their words from here (the heights are in landing.css)
export const BUILD_STAYS = 1 - 100 / 240;  // the last scene scrolls away with its words from here
