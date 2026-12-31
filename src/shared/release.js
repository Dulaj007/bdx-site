// The version that can be downloaded. What a newer version brings stays off the pages until that version is out.
import release from "./release.json" with { type: "json" };

const number = (version) => version.split(".").reduce((sum, part) => sum * 1000 + Number(part), 0);
export const has = (version) => number(release.version) >= number(version);

/** Fill in the download links, the sizes and the version. */
export function fillIn(root = document) {
  for (const link of root.querySelectorAll("[data-get]")) link.href = release[link.dataset.get].url;
  for (const part of root.querySelectorAll("[data-mb]")) part.textContent = `${release[part.dataset.mb].mb} MB`;
  for (const part of root.querySelectorAll("[data-version]")) part.textContent = release.version;
}

export { release };
