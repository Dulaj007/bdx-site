// What is painted on the screens of the stage. The page asks for these at once, while the stage itself is still on its way.
const FILES = import.meta.glob("../assets/landing/*.webp", { eager: true, query: "?url", import: "default" });
const NAMES = ["screen-ready", "screen-0", "screen-1", "screen-2", "screen-3", "screen-4", "screen-empty", "orders", "order"];

export const askForPictures = () => Promise.all(NAMES.map(async (name) => {
  const picture = new Image();
  picture.src = FILES[`../assets/landing/${name}.webp`];
  await picture.decode();
  return picture;
}));
