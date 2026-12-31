// What is printed on the things of the stage: cards, files of code and the website, painted on canvases.
import { CanvasTexture, SRGBColorSpace } from "three";

const SANS = '"Archivo Variable", system-ui, sans-serif';
const MONO = '"JetBrains Mono Variable", Consolas, monospace';

function canvas(width, height, draw, smooth = 8) {
  const board = document.createElement("canvas");
  board.width = width;
  board.height = height;
  draw(board.getContext("2d"), width, height);
  const texture = new CanvasTexture(board);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = smooth;
  return texture;
}

const ICONS = {
  open: "M5 12h14M13 6l6 6-6 6",
  type: "M4 7h16v10H4zM7 11h.01M11 11h.01M15 11h.01M8 14h8",
  click: "M9 4l.01 12.5 3-2.4 2.2 4.4 2.3-1.1-2.2-4.4 3.8-.4L9 4Z",
  read: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  wait: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
};

/** A card of the flow map: its number, what kind of step it is, and its words. */
export function card(number, icon, text) {
  return canvas(768, 288, (g, w, h) => {
    g.fillStyle = "#1e2026";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#30333d";
    g.beginPath();
    g.roundRect(38, 74, 140, 140, 32);
    g.fill();
    g.save();
    g.translate(60, 96);
    g.scale(4, 4);
    g.strokeStyle = "#9db7ff";
    g.lineWidth = 1.7;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.stroke(new Path2D(ICONS[icon]));
    g.restore();
    g.fillStyle = "#f3f4f8";
    g.font = `600 58px ${SANS}`;
    const lines = text.split("|");
    lines.forEach((line, n) => g.fillText(line, 214, (lines.length > 1 ? 128 : 164) + n * 70));
    g.fillStyle = "#8a8e9c";
    g.font = `500 38px ${SANS}`;
    g.textAlign = "right";
    g.fillText(String(number), w - 34, 58);
  });
}

/** A file of the built bot. */
export function sheet(name, code, width = 1000, height = 987) {
  return canvas(width, height, (g, w, h) => {
    g.fillStyle = "#1e2026";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#2b2d36";
    g.fillRect(0, 0, w, 96);
    g.fillStyle = "#f3f4f8";
    g.font = `600 38px ${SANS}`;
    g.fillText(name, 48, 62);
    g.font = `500 27px ${MONO}`;
    code.split("\n").forEach((line, n) => {
      const y = 186 + n * 45;
      const note = line.search(/#(?!")/);
      const plain = note < 0 ? line : line.slice(0, note);
      let x = 48;
      for (const [word] of plain.matchAll(/"[^"]*"|\b(?:def|for|from|import|with|return|if|None)\b|[^"]/g)) {
        g.fillStyle = word[0] === '"' && word.length > 1 ? "#ffb86b" : word.length > 1 ? "#ff7b93" : "#eceef4";
        g.fillText(word, x, y);
        x += g.measureText(word).width;
      }
      if (note >= 0) {
        g.fillStyle = "#8f95a5";
        g.fillText(line.slice(note), x, y);
      }
    });
  });
}

/** The top of a browser window: back, forward, the address, and the window's own three buttons. */
export function addressBar(address) {
  return canvas(1728, 83, (g, w, h) => {
    const unit = w / 1080;
    g.scale(unit, unit);
    g.fillStyle = "#e4e6ec";
    g.fillRect(0, 0, 1080, h);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.roundRect(112, 10, 560, 32, 16);
    g.fill();
    g.fillStyle = "#4b4f5c";
    g.font = `500 16px ${SANS}`;
    g.textBaseline = "middle";
    g.fillText(address, 132, 27);
    g.strokeStyle = "#5d616e";
    g.lineWidth = 1.8;
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const line of ["M38 19l-7 7 7 7M31 26h16", "M76 19l7 7-7 7M83 26H67", "M938 26h12", "M985 20h12v12h-12z", "M1033 20l12 12M1045 20l-12 12"]) g.stroke(new Path2D(line));
  });
}

/** The first page of the made-up website, as it stands on the map. */
export function signIn() {
  return canvas(1080, 760, (g, w, h) => {
    g.fillStyle = "#f0efe8";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, 66);
    g.fillStyle = "#0c6b58";
    g.beginPath();
    g.arc(56, 33, 12, 0, 7);
    g.fill();
    g.fillRect(90, 420, 320, 52);
    g.fillStyle = "#15161b";
    g.font = `700 24px ${SANS}`;
    g.fillText("Harbor Orders", 82, 41);
    g.font = `700 46px ${SANS}`;
    g.fillText("Sign in", 90, 160);
    g.font = `500 21px ${SANS}`;
    g.fillText("User name", 90, 222);
    g.fillText("Password", 90, 322);
    g.fillStyle = "#ffffff";
    g.fillRect(90, 236, 320, 50);
    g.fillRect(90, 336, 320, 50);
    g.fillText("Sign in", 215, 453);
  });
}

/** Something soft and round: a shadow, or a little light. `ink` is its colour, as "r,g,b". */
export function shadow(ink = "20,22,32") {
  return canvas(256, 256, (g) => {
    const soft = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    [[0, 0.62], [0.35, 0.4], [0.7, 0.11], [1, 0]].forEach(([at, much]) => soft.addColorStop(at, `rgba(${ink},${much})`));
    g.fillStyle = soft;
    g.fillRect(0, 0, 256, 256);
  }, 1);
}

/** A soft slanting band of light, for glass. */
export function gleam() {
  return canvas(256, 256, (g) => {
    const band = g.createLinearGradient(20, 60, 236, 196);
    [[0, 0], [0.28, 0.012], [0.46, 0.075], [0.54, 0.075], [0.72, 0.012], [1, 0]].forEach(([at, much]) => band.addColorStop(at, `rgba(205,218,255,${much})`));
    g.fillStyle = band;
    g.fillRect(0, 0, 256, 256);
  }, 1);
}

/** A few words on nothing, for the band of a loop. */
export function words(text, ink, size = 150) {
  return canvas(512, 256, (g, w, h) => {
    g.fillStyle = ink;
    g.font = `650 ${size}px ${SANS}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2);
  });
}
