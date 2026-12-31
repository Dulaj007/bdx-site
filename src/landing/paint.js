// What is printed on the things of the stage: cards, code sheets and the plates inside the recorder, painted on canvases.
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
    g.fillStyle = "#1c1d24";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#2b2d38";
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
export function sheet(name, code, width = 1000, height = 1120) {
  return canvas(width, height, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#15161b";
    g.fillRect(0, 0, w, 116);
    g.fillStyle = "#ffffff";
    g.font = `600 46px ${SANS}`;
    g.fillText(name, 48, 74);
    g.font = `500 27px ${MONO}`;
    code.split("\n").forEach((line, n) => {
      const y = 186 + n * 45;
      const note = line.search(/#(?!")/);
      const plain = note < 0 ? line : line.slice(0, note);
      let x = 48;
      for (const [word] of plain.matchAll(/"[^"]*"|\b(?:def|for|from|import|with|return|if|None)\b|[^"]/g)) {
        g.fillStyle = word[0] === '"' && word.length > 1 ? "#0a7d5a" : word.length > 1 ? "#3557c7" : "#262a35";
        g.fillText(word, x, y);
        x += g.measureText(word).width;
      }
      if (note >= 0) {
        g.fillStyle = "#6c7282";
        g.fillText(line.slice(note), x, y);
      }
    });
  });
}

/** The privacy check: a plate full of small holes. What was typed does not fit through. */
export function filter() {
  return canvas(1000, 1520, (g, w, h) => {
    g.fillStyle = "#f4b04f";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#5a3405";
    for (let y = 40; y < h; y += 40) {
      for (let x = 40 + ((y / 40) % 2) * 20; x < w; x += 40) {
        g.beginPath();
        g.arc(x, y, 9, 0, 7);
        g.fill();
      }
    }
    g.fillStyle = "#f4b04f";
    g.fillRect(90, 560, 820, 400);
    g.fillStyle = "#3a2102";
    g.font = `700 104px ${SANS}`;
    g.fillText("Order number", 150, 700);
    g.fillRect(150, 780, 640, 96);
  });
}

/** What does the capturing: a board with its tracks. */
export function board() {
  return canvas(1000, 1520, (g, w, h) => {
    g.fillStyle = "#2f55e0";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#c3d1ff";
    g.lineWidth = 7;
    g.lineJoin = "round";
    const eye = [500, 560];
    for (let n = 0; n < 26; n += 1) {
      const left = n % 2 === 0;
      const x = left ? 60 : w - 60;
      const y = 90 + n * 54;
      const knee = left ? 150 + (n % 7) * 26 : w - 150 - (n % 7) * 26;
      const turn = y < eye[1] ? 60 : -60;
      g.globalAlpha = 0.45 + (n % 3) * 0.2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(knee, y);
      g.lineTo(knee + (left ? 60 : -60), y + turn);
      g.lineTo(eye[0] + (left ? -230 : 230), y + turn);
      g.stroke();
      g.globalAlpha = 1;
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(x, y, 13, 0, 7);
      g.fill();
    }
  });
}

/** The plate the flow map lies on. */
export function mapPlate() {
  return canvas(1000, 1520, (g, w, h) => {
    g.fillStyle = "#6b3df0";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#9674ff";
    for (let y = 40; y < h; y += 56) for (let x = 40; x < w; x += 56) g.fillRect(x, y, 5, 5);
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

/** A soft round shadow. */
export function shadow() {
  return canvas(256, 256, (g) => {
    const soft = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    soft.addColorStop(0, "rgba(0,0,0,.62)");
    soft.addColorStop(0.45, "rgba(0,0,0,.3)");
    soft.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = soft;
    g.fillRect(0, 0, 256, 256);
  }, 1);
}

/** A few words on nothing, for the keys and the band of a loop. */
export function words(text, ink, size = 150) {
  return canvas(512, 256, (g, w, h) => {
    g.fillStyle = ink;
    g.font = `650 ${size}px ${SANS}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2);
  });
}
