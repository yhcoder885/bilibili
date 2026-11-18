"use strict";
const ICONS = {
  focus: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M9 12h6m-3-3v6",
  map: "m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15",
  journal: "M6 3h14v18H6zM3 7h5M3 12h5m-5 5h5m3-10h5m-5 4h5",
  sound: "M3 9h4l5-5v16l-5-5H3zm12-1q4 4 0 8m3-11q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6",
  settings:
    "M9 3h6l1 3 3 1 2 3-2 3 1 3-2 3-3-1-2 3h-3l-2-3-3 1-2-3 1-3-2-3 2-3 4-1z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  pulse: "M2 12h5l3-8 4 16 3-9h5",
  flag: "M5 21V3h14l-3 4 3 4H6",
  bag: "M6 7h12l2 4v10H4V11zm3 0V4h6v3M7 14h10v5H7zm1-4h8",
  search: "M15 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0m-2 4 6 6",
  exit: "M5 18 18 5M8 5h10v10",
  eye: "M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  box: "M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10",
  bolt: "M14 2 5 14h6l-1 8 9-13h-6z",
  radio: "M4 9h16v11H4zM6 9l11-7M7 13h5m-5 3h5m3-2h2",
  check: "m4 12 5 5L20 6",
};
function icon(id) {
  return (
    '<i class="icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter"><path d="' +
    ICONS[id] +
    '"/></svg></i>'
  );
}
const letters = {
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  I: ["111", "010", "010", "010", "010", "010", "111"],
  D: ["11110", "11011", "11001", "11001", "11001", "11011", "11110"],
  E: ["11111", "11000", "11000", "11110", "11000", "11000", "11111"],
  M: [
    "1100011",
    "1110111",
    "1111111",
    "1101011",
    "1100011",
    "1100011",
    "1100011",
  ],
  A: ["01110", "11011", "11011", "11011", "11111", "11011", "11011"],
  R: ["11110", "11011", "11011", "11110", "11100", "11010", "11011"],
  K: ["11011", "11011", "11110", "11100", "11110", "11011", "11011"],
};
function drawIdentity() {
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  let x = 0,
    paths = "";
  for (const c of "TIDEMARK") {
    const rows = letters[c];
    rows.forEach((row, y) =>
      [...row].forEach((b, n) => {
        if (b === "1") paths += "M" + (x + n) + " " + y + "h1v1h-1z";
      }),
    );
    x += rows[0].length + 1;
  }
  document.querySelector("#wordmark").innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 ' +
    (x - 1) +
    ' 7" preserveAspectRatio="none" fill="currentColor"><path d="' +
    paths +
    '"/></svg>';
  document.querySelector(".emblem").innerHTML =
    '<svg viewBox="0 0 28 28" fill="currentColor"><path d="M2 10h3V8h3V6h4v2h3v2h3V8h3V6h3v5h-3v2h-3v2h-4v-2h-3v-2H8v2H5v2H2zm0 9h3v-2h3v-2h4v2h3v2h3v-2h3v-2h3v5h-3v2h-3v2h-4v-2h-3v-2H8v2H5v2H2z"/></svg>';
}
