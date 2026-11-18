/* Pixel art for the field pack. All coordinates are in logical pixels. */
(() => {
  'use strict';

  const ink = '#171d1d';
  const steel = ['#344447', '#536767', '#83948a', '#b5bca6', '#e0d7b5'];
  const teal = ['#294749', '#3c6869', '#538888', '#83ad9f', '#bcceab'];
  const brass = ['#604b33', '#886642', '#b18a50', '#cda76b', '#ecd498'];
  const rust = ['#52352d', '#794637', '#b6643e', '#d7834b', '#eda965'];
  const cloth = ['#4c493d', '#706b55', '#999278', '#bfb393', '#e2d3ae'];
  const leaf = ['#384632', '#536641', '#758050', '#92a561', '#b5bb79'];

  function pixelTools(ctx) {
    function rect(color, x, y, w = 1, h = 1) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }

    function line(color, ...coords) {
      for (let i = 0; i < coords.length - 2; i += 2) {
        let x = coords[i], y = coords[i + 1];
        const endX = coords[i + 2], endY = coords[i + 3];
        const dx = Math.abs(endX - x), dy = -Math.abs(endY - y);
        const stepX = x < endX ? 1 : -1, stepY = y < endY ? 1 : -1;
        let error = dx + dy;
        for (;;) {
          rect(color, x, y);
          if (x === endX && y === endY) break;
          const doubleError = 2 * error;
          if (doubleError >= dy) { error += dy; x += stepX; }
          if (doubleError <= dx) { error += dx; y += stepY; }
        }
      }
    }

    function shape(color, ...coords) {
      const ys = coords.filter((_, i) => i % 2 === 1);
      for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
        const edges = [];
        const scan = y + 0.5;
        for (let i = 0; i < coords.length; i += 2) {
          const j = (i + 2) % coords.length;
          const y1 = coords[i + 1], y2 = coords[j + 1];
          if ((y1 <= scan && y2 > scan) || (y2 <= scan && y1 > scan)) {
            edges.push(coords[i] + (scan - y1) * (coords[j] - coords[i]) / (y2 - y1));
          }
        }
        edges.sort((a, b) => a - b);
        for (let i = 0; i < edges.length; i += 2) {
          const left = Math.ceil(edges[i] - 0.5);
          rect(color, left, y, Math.ceil(edges[i + 1] - 0.5) - left, 1);
        }
      }
      line(color, ...coords, coords[0], coords[1]);
    }

    return { rect, line, shape };
  }

  const art = {
    water({ rect, line, shape }) {
      // Enamel canteen, recessed front panel and a stitched leather sling.
      line(ink, 8,6, 5,5, 3,8, 2,17, 5,19, 8,17);
      line(brass[1], 7,6, 5,6, 4,9, 3,16, 5,18, 7,16);
      line(brass[3], 4,8, 3,12);
      shape(ink, 10,2, 15,2, 16,3, 16,6, 19,8, 20,11, 20,19, 17,22, 8,22, 5,19, 5,11, 7,8, 10,7);
      shape(teal[0], 10,7, 15,6, 18,8, 19,10, 19,18, 16,21, 9,21, 6,18, 6,11, 8,9);
      shape(teal[2], 10,8, 15,7, 17,9, 17,18, 15,20, 9,20, 7,18, 7,12);
      line(teal[3], 8,16, 8,12, 10,9, 14,8);
      shape(teal[1], 11,11, 15,10, 16,11, 16,16, 14,18, 10,18, 9,16, 9,13);
      line(teal[3], 10,17, 14,17, 16,15);
      line(teal[4], 7,12, 8,10, 10,9);
      line(teal[3], 8,19, 11,20, 15,20);
      rect(steel[1], 10,3,6,2); rect(brass[2],10,3,5); rect(brass[4],11,3,2);
      rect(ink,11,5,5); rect(steel[3],11,6,4); rect(teal[4],13,14,2);
      rect(teal[0],7,17); rect(teal[3],14,11);
    },

    food({ rect, line, shape }) {
      shape(ink, 7,3, 15,2, 19,4, 20,17, 19,20, 10,22, 5,20, 4,6);
      shape(rust[0], 6,6, 17,4, 18,6, 19,18, 17,20, 10,21, 6,19);
      shape(rust[2], 6,7, 12,7, 17,5, 18,17, 13,19, 7,19);
      shape(rust[3], 7,8, 10,8, 11,18, 8,18);
      shape(brass[3], 6,11, 12,11, 17,9, 17,13, 12,15, 7,15);
      line(rust[0], 12,13, 13,11, 14,12, 15,10); rect(rust[1], 8,13,2);
      shape(steel[1], 5,5, 7,4, 15,3, 18,4, 18,5, 12,7, 7,7);
      line(steel[4], 6,5, 11,4, 15,4); line(steel[2], 7,6, 12,6, 17,5);
      line(ink, 11,5, 14,5); line(steel[3], 6,19, 10,20, 16,19, 18,18);
      rect(brass[4],7,10); rect(rust[0],15,16,2); rect(rust[4],13,17);
    },

    bandage({ rect, line, shape }) {
      shape(ink, 2,13, 3,10, 13,4, 17,4, 20,7, 21,12, 20,15, 14,18, 17,18, 21,17, 22,19, 18,21, 12,21, 7,19, 4,18);
      shape(cloth[1], 8,16, 13,16, 13,18, 17,19, 21,18, 20,19, 17,20, 12,20, 8,18);
      shape(cloth[2], 3,12, 5,10, 13,5, 16,5, 19,7, 20,10, 20,13, 18,15, 10,19, 6,18, 4,16);
      shape(cloth[3], 5,11, 13,6, 16,6, 18,8, 19,11, 15,14, 10,16);
      line(cloth[1], 8,9, 11,10, 13,14, 13,16); line(cloth[4],9,8, 12,10, 14,13);
      line(cloth[2],13,6, 16,8, 17,11); line(cloth[4],14,6, 16,7);
      shape(cloth[0], 3,12, 5,10, 8,10, 11,12, 12,15, 11,17, 9,18, 6,18, 4,16);
      line(cloth[4], 4,13, 5,11, 8,11, 10,13, 11,15, 10,16);
      line(cloth[2], 4,14, 6,17, 9,17); line(cloth[3], 6,15, 6,13, 8,13, 9,15, 8,16);
      rect(ink,7,14); rect(cloth[3],15,19,3);
    },

    scrap({ rect, line, shape }) {
      shape(ink, 2,15, 15,7, 21,9, 21,13, 8,21, 2,19);
      shape(rust[1], 3,15, 15,8, 20,10, 20,12, 8,20, 3,18);
      line(rust[3],3,15, 8,17, 20,10); line(rust[2],4,17, 8,19, 15,15);
      shape(ink, 3,12, 3,10, 5,9, 4,7, 6,5, 8,6, 9,3, 12,3, 13,5, 15,4, 17,6, 16,8, 18,9, 18,12, 16,13, 17,15, 14,17, 12,15, 11,18, 8,18, 7,15, 5,16, 3,14, 5,12);
      shape(steel[1], 4,10, 7,9, 6,7, 7,6, 9,7, 10,4, 12,4, 12,7, 15,6, 16,7, 14,9, 17,10, 17,11, 14,12, 15,15, 14,16, 11,14, 10,17, 9,17, 9,14, 6,15, 5,14, 7,12, 4,11);
      shape(steel[2], 7,9, 9,7, 13,7, 15,9, 14,12, 12,14, 9,14, 7,12);
      shape(ink, 9,10, 10,8, 12,8, 13,9, 13,11, 11,13, 9,12);
      line(steel[4], 7,9, 9,7, 11,7); line(steel[3],10,12, 12,12, 13,10);
      rect(steel[3],10,4,2); line(steel[3],4,10, 6,10);
      line(ink, 15,19, 20,15); line(brass[2],15,18, 20,14); rect(brass[4],18,15,2); rect(brass[1],15,17,2,2);
    },

    torch({ rect, line, shape }) {
      shape(ink, 3,18, 12,9, 12,7, 17,2, 20,2, 23,5, 23,8, 18,13, 15,13, 7,22, 4,22, 2,20);
      shape(steel[0], 3,18, 13,8, 17,11, 7,21, 5,21, 3,20);
      shape(brass[2], 4,18, 12,10, 15,12, 7,20, 5,20);
      line(brass[4],4,18, 11,11); line(brass[0],7,17, 9,19); line(brass[0],9,15, 11,17);
      shape(steel[1], 12,8, 16,4, 20,6, 21,9, 17,12, 15,12);
      line(steel[3],13,8, 16,5); line(steel[0],14,8, 18,11);
      shape(brass[1], 16,4, 18,3, 20,3, 22,5, 22,7, 20,9, 18,8, 16,6);
      shape(brass[4],17,4, 19,3, 21,5, 21,7, 20,8, 18,6);
      rect('#fff0c6',18,4,2); rect(ink,10,13,2); rect(rust[3],11,12); rect(steel[3],4,20);
    },

    herb({ rect, line, shape }) {
      line(ink, 4,21, 8,18, 13,11, 18,5); line(brass[2],5,20, 9,17, 14,10, 18,5);
      shape(leaf[0],8,16, 5,15, 3,11, 3,7, 7,9, 9,12);
      shape(leaf[2],8,15, 5,12, 4,8, 7,10); line(leaf[3],4,8, 6,11);
      shape(leaf[0],10,13, 8,10, 8,6, 9,3, 12,6, 13,10);
      shape(leaf[2],10,12, 9,8, 9,4, 11,6, 12,9); line(leaf[4],9,5, 10,7);
      shape(leaf[0],13,10, 14,6, 19,2, 21,2, 20,6, 16,10);
      shape(leaf[3],14,9, 16,5, 20,3, 18,7); line(leaf[4],17,5, 20,3);
      shape(leaf[0],12,13, 16,10, 21,10, 19,14, 15,15, 12,15);
      shape(leaf[2],13,14, 16,11, 20,11, 17,13); rect(leaf[4],17,11,2);
      shape(leaf[1],8,18, 12,15, 16,15, 14,18, 10,19); line(leaf[3],10,17, 14,16);
      line(cloth[3],6,17, 9,19); rect(brass[3],7,18);
    },

    seed({ rect, line, shape }) {
      shape(ink, 5,4, 15,2, 18,4, 21,17, 18,20, 8,22, 5,20, 3,7);
      shape(brass[1],4,6, 15,3, 17,4, 20,17, 17,19, 8,21, 6,19);
      shape(brass[3], 5,6, 16,4, 19,17, 8,20);
      line(brass[4],5,6, 15,4); line(brass[1],6,8, 16,6);
      shape(cloth[3],7,10, 16,8, 17,15, 9,18);
      line(leaf[0],12,15, 13,13, 14,11); shape(leaf[1],12,14, 10,13, 9,11, 12,12);
      shape(leaf[2],13,13, 14,10, 16,9, 15,12); rect(leaf[3],15,10);
      line(brass[0],9,19, 14,18); rect(brass[4],7,8); rect(brass[4],16,17);
    },

    filter({ rect, line, shape }) {
      shape(ink, 5,5, 10,2, 15,3, 17,6, 20,8, 20,14, 16,19, 10,21, 6,19, 3,15, 3,10);
      shape(steel[1],4,10, 7,6, 13,4, 17,7, 19,9, 19,14, 15,18, 10,20, 6,18, 4,15);
      shape(teal[0],8,13, 12,8, 17,7, 19,9, 19,13, 15,18, 11,19, 8,17);
      shape(steel[2],5,9, 8,6, 12,5, 15,6, 15,10, 11,15, 8,16, 5,14);
      shape(steel[0],6,9, 9,7, 12,6, 14,7, 13,10, 10,13, 7,14, 6,13);
      line(steel[3],5,10, 7,7, 12,5); line(steel[3],8,15, 11,14, 14,11);
      line(steel[1],7,10, 11,7); line(steel[1],7,12, 13,8); line(steel[1],9,12, 12,10);
      line(teal[2],10,17, 13,16, 17,11); line(teal[2],12,18, 15,16, 18,12);
      rect(brass[2],16,8,2); rect(steel[4],7,7,2);
    },

    battery({ rect, line, shape }) {
      shape(ink, 3,8, 7,6, 7,4, 10,3, 12,4, 12,5, 15,4, 16,2, 18,2, 20,3, 20,6, 22,7, 22,17, 18,20, 7,22, 2,19, 2,9);
      shape(steel[0],3,9, 16,6, 21,8, 21,16, 17,19, 7,21, 3,18);
      shape(teal[1],7,12, 20,9, 20,16, 17,18, 7,20);
      shape(steel[1],3,9, 15,6, 20,7, 20,8, 7,11);
      line(steel[3],3,9, 7,11, 19,8); line(teal[2],8,19, 16,17);
      rect(ink,7,5,4,3); rect(rust[3],7,5,3,2); rect(rust[4],8,4,2);
      rect(ink,16,4,4,3); rect(steel[2],16,3,3,3); rect(steel[4],17,3,2);
      shape(brass[3],13,11, 16,10, 14,13, 16,13, 11,17, 13,14, 11,14);
      rect(teal[3],8,13,2); rect(steel[2],4,12,1,4);
    },

    tools({ rect, line, shape }) {
      shape(ink,2,18, 11,10, 14,12, 6,21, 3,22, 2,21);
      shape(rust[2],3,18, 7,14, 10,16, 6,20, 3,21); line(rust[4],3,18, 7,15);
      shape(steel[0],8,15, 17,5, 17,3, 21,1, 21,4, 19,6, 18,6, 10,16);
      line(steel[3],9,14, 18,5, 20,3);
      shape(ink,3,3, 7,4, 8,7, 11,7, 11,4, 14,7, 14,10, 12,12, 21,18, 22,20, 20,22, 18,22, 9,13, 6,13, 3,11, 2,8);
      shape(steel[1],3,4, 6,5, 7,8, 11,9, 12,6, 13,8, 12,11, 10,12, 20,19, 21,20, 19,21, 9,12, 6,12, 4,10, 3,7);
      line(steel[3],3,4, 4,8, 6,10, 9,11); line(steel[2],11,12, 20,20);
      rect(ink,19,19); rect(steel[4],5,9); rect(steel[3],12,8);
    },

    wood({ rect, line, shape }) {
      function billet(x,y, length) {
        shape(ink, x,y, x+length,y-6, x+length+3,y-5, x+length+4,y-2, x+4,y+5, x+1,y+5, x-1,y+2);
        shape(brass[0], x,y, x+length,y-5, x+length+2,y-4, x+length+3,y-2, x+4,y+4, x+1,y+4, x,y+2);
        line(brass[2],x+2,y, x+length,y-4); line(rust[1],x+4,y+2, x+length+2,y-3);
        shape(brass[3],x,y+1, x+2,y, x+4,y+2, x+3,y+4, x+1,y+3);
        rect(brass[1],x+2,y+2); rect(brass[4],x+1,y+1);
      }
      billet(3,14,12); billet(7,16,11); billet(5,11,12);
      line(brass[1],6,10, 7,8, 10,8); line(brass[3],7,9, 8,8);
    },

    radio({ rect, line, shape }) {
      line(ink,5,2, 9,13); line(steel[2],5,2, 8,10); rect(steel[4],5,2);
      shape(ink,6,9, 15,6, 17,6, 19,8, 21,18, 19,20, 9,22, 7,20, 5,11);
      shape(steel[0],6,10, 16,7, 18,9, 20,18, 18,19, 9,21, 8,19);
      shape(teal[1],7,10, 16,8, 18,18, 9,20);
      line(teal[3],7,10, 13,9); line(steel[2],8,12, 9,17); rect(ink,10,10,5,4);
      rect('#a4ac78',10,10,5,2); rect('#d0ce95',11,10,2); rect(teal[0],13,11);
      line(ink,10,15, 16,14); line(ink,10,17, 16,16); line(steel[2],11,18, 16,17);
      rect(brass[2],14,6,3,2); rect(brass[4],14,6,2); rect(rust[3],16,10);
    },

    wire({ rect, line }) {
      // Overlapping windings with two stripped conductor ends.
      const loops = [
        [5,16, 3,14, 3,11, 5,8, 9,6, 15,5, 18,6, 19,8, 18,11, 15,14, 11,16, 6,17],
        [6,18, 4,16, 4,13, 7,10, 11,8, 16,7, 19,8, 20,10, 19,13, 15,16, 11,18, 6,18],
        [7,20, 5,18, 5,15, 8,12, 13,10, 17,10, 20,11, 20,14, 17,17, 12,19, 8,20]
      ];
      for (const coords of loops) {
        line(ink,...coords.map((n,i) => i % 2 ? n+1 : n));
        line(rust[2],...coords);
      }
      line(rust[4],4,11, 6,8, 11,6); line(rust[4],6,13, 9,10, 13,9);
      line(brass[3],6,16, 8,13, 14,10); line(rust[1],8,20, 13,19, 17,17);
      line(teal[2],14,9, 17,6, 19,6, 20,4); line(brass[4],20,4, 22,2);
      line(teal[1],8,20, 5,20, 3,19); line(brass[3],3,19, 1,18); rect(brass[4],1,18);
    },

    sample({ rect, line, shape }) {
      shape(ink, 14,2, 17,2, 21,5, 21,7, 19,9, 18,9, 10,21, 7,22, 4,21, 2,19, 2,16, 12,5, 12,4);
      shape(teal[0],13,5, 18,8, 9,20, 6,21, 3,19, 3,16);
      shape(teal[2],13,6, 17,8, 9,19, 6,20, 4,18, 4,16);
      shape(leaf[2],8,13, 11,14, 13,13, 9,18, 6,20, 4,18, 5,16);
      line(leaf[4],7,14, 10,14, 12,13); rect('#cad697',6,17); rect(leaf[0],8,16);
      line(teal[4],4,17, 11,9); rect(teal[4],13,8);
      shape(brass[0],13,4, 15,2, 17,3, 20,5, 20,7, 18,8, 15,6);
      line(brass[3],14,4, 16,3, 19,5); line(brass[1],15,5, 18,7); rect(brass[4],16,3);
    },

    map({ rect, line, shape }) {
      shape(ink,2,6, 8,3, 13,5, 19,2, 20,3, 22,17, 15,21, 9,19, 3,22, 2,21, 1,7);
      shape(cloth[2],2,7, 8,4, 13,6, 19,3, 21,17, 15,20, 9,18, 3,21);
      shape(cloth[3],2,7, 8,4, 9,18, 3,20);
      shape(brass[3],13,6, 19,3, 21,16, 15,20);
      line(cloth[4],2,7, 7,5); line(brass[4],14,6, 18,4); line(cloth[0],8,5, 9,17);
      line(leaf[2],3,10, 5,9, 7,10, 9,8, 11,9, 14,8, 17,9, 19,7);
      line(teal[2],4,17, 6,15, 7,15, 10,12, 13,13, 17,10, 20,10);
      line(rust[1],14,13, 17,16); line(rust[1],14,16, 17,13);
      rect(brass[0],5,12,2); rect(brass[0],11,15); rect(cloth[4],3,18);
    },

    pack({ rect, line, shape }) {
      shape(ink,9,3, 11,1, 14,1, 16,4, 18,5, 19,9, 21,11, 21,18, 18,20, 14,22, 5,21, 2,18, 2,13, 4,10, 5,6);
      line(brass[2],9,5, 11,2, 14,2, 15,4);
      shape(brass[0],5,8, 8,5, 14,4, 17,5, 18,8, 20,12, 20,18, 15,21, 7,20, 3,18, 3,13);
      shape(brass[1],5,8, 9,5, 15,5, 17,7, 17,17, 15,20, 7,19, 5,16);
      shape(leaf[1],5,8, 9,5, 15,5, 17,7, 17,10, 15,12, 8,12, 5,10);
      line(leaf[3],6,8, 9,6, 14,6); line(leaf[2],8,11, 14,11, 16,10);
      shape(brass[2],7,14, 14,14, 15,15, 15,18, 13,19, 7,18);
      line(brass[3],7,14, 13,14); rect(brass[0],9,10,2,6); rect(brass[4],9,12,2,2);
      rect(brass[3],18,12,2); rect(leaf[2],3,14,2,3); line(brass[1],17,19, 19,18);
    },

    compass({ rect, line, shape }) {
      shape(ink,9,2, 11,1, 15,1, 17,3, 16,6, 20,8, 22,11, 22,16, 19,20, 15,22, 9,22, 4,20, 2,16, 2,11, 5,7, 9,5);
      line(brass[2],10,5, 10,3, 12,2, 14,2, 16,3, 15,5); rect(brass[4],12,2,2);
      shape(brass[1],3,11, 6,7, 10,6, 15,6, 19,8, 21,11, 21,16, 18,19, 15,21, 9,21, 5,19, 3,16);
      shape(teal[0],5,11, 8,8, 15,7, 18,9, 19,12, 19,16, 16,18, 13,19, 8,18, 5,15);
      line(brass[4],3,12, 4,10, 7,7, 11,6, 14,6); line(brass[3],8,20, 15,20, 19,17);
      line(teal[2],6,13, 6,11, 9,8, 15,8); rect(cloth[3],12,8,1,2); rect(cloth[2],17,13,2); rect(cloth[2],11,17,1,2); rect(cloth[2],6,13,2);
      shape(cloth[3],8,17, 11,12, 13,14); shape(rust[3],11,12, 16,9, 13,14);
      rect(brass[4],12,12,2,2); rect(rust[4],15,10);
    },

    log({ rect, line, shape }) {
      shape(ink,3,6, 16,2, 19,3, 22,18, 20,20, 8,23, 5,21, 2,8);
      shape(cloth[1],4,8, 17,4, 19,5, 21,18, 19,19, 8,22, 6,20);
      line(cloth[4],7,20, 19,17, 20,17); line(cloth[3],9,21, 20,18);
      shape(rust[0],3,7, 16,3, 18,4, 20,16, 7,20, 5,19);
      shape(rust[1],6,6, 16,4, 17,5, 19,15, 8,18);
      line(rust[3],3,7, 5,6, 7,18); line(rust[2],6,7, 15,4);
      shape(cloth[3],8,8, 15,6, 16,9, 9,11); line(cloth[0],10,9, 14,8);
      line(brass[2],14,5, 17,16); rect(brass[4],16,12,2,2); rect(rust[2],9,16,2);
    },

    unknown({ rect, line, shape }) {
      shape(ink,4,8, 8,3, 16,3, 20,7, 21,15, 18,20, 9,22, 4,18, 3,13);
      shape(steel[0],5,8, 8,4, 16,4, 19,7, 20,15, 17,19, 9,21, 5,17, 4,13);
      line(steel[2],5,10, 6,7, 9,5, 15,5); line(steel[1],8,19, 10,20, 16,18);
      line(brass[3],9,10, 9,9, 11,7, 14,7, 16,9, 16,11, 12,14);
      line(brass[2],10,10, 10,9, 12,8, 14,8); rect(brass[4],11,16,2,2);
    }
  };

  function portrait({ rect, line, shape }) {
    const hood = ['#3b3529', '#58432e', '#795936', '#a07a42', '#c29a59', '#dfb875', '#f0d198'];
    const scarf = ['#432f29', '#663c30', '#8b4a35', '#ba6040', '#d17a4e', '#e69a63'];
    const coat = ['#252c29', '#363c32', '#4e5140', '#6d6b50', '#8c8762'];
    const lens = ['#263839', '#375151', '#496966', '#688982', '#8fa99a', '#c3cbb0'];

    // Outer silhouette. The jacket continues under the bottom of the portrait.
    shape(ink,0,47, 0,42, 3,38, 7,35, 12,33, 12,30, 9,28, 7,22,
      8,14, 10,9, 13,5, 17,2, 21,1, 27,1, 31,3, 35,8, 37,13,
      38,18, 37,25, 35,30, 32,33, 35,35, 39,37, 41,41, 41,47);
    shape(coat[1],0,47, 1,42, 5,38, 11,35, 16,33, 28,33, 36,36, 40,40, 41,44, 41,47);
    shape(coat[2],1,47, 2,41, 7,37, 12,35, 17,35, 14,40, 11,43, 10,47);
    shape(coat[3],2,42, 6,38, 11,36, 12,36, 9,40, 5,43);
    line(coat[4],2,41, 5,38, 8,37); line(coat[0],0,45, 5,43, 9,40);
    shape(coat[0],8,47, 10,40, 14,35, 25,37, 26,47);
    shape(coat[2],26,47, 27,37, 32,34, 37,38, 39,42, 40,47);
    line(coat[3],30,37, 34,36, 38,40); line(coat[1],31,40, 36,42, 37,46);
    line(coat[4],33,37, 35,38); line(coat[2],2,46, 6,44);

    // Ochre canvas hood, with its crown seam catching the light.
    shape(hood[1],9,18, 10,12, 13,7, 17,4, 21,2, 27,2, 31,4, 34,8,
      36,14, 37,18, 36,24, 34,29, 32,33, 27,35, 18,34, 13,31, 10,27, 8,22);
    shape(hood[3],9,19, 11,13, 14,8, 17,5, 21,3, 27,3, 31,5, 33,8,
      35,14, 32,17, 27,16, 20,18, 18,25, 19,31, 16,32, 12,28, 10,23);
    shape(hood[4],10,19, 12,13, 14,10, 17,7, 21,5, 26,4, 29,5, 31,7,
      25,7, 21,9, 18,13, 16,17, 14,23, 12,25);
    shape(hood[5],14,13, 17,8, 21,5, 27,4, 24,6, 19,8);
    line(hood[6],15,10, 17,7, 21,5); rect(hood[6],23,4,3);
    line(hood[2],10,21, 11,16, 14,12); line(hood[5],10,19, 12,15);
    shape(hood[2],10,22, 12,24, 14,20, 14,25, 17,29, 16,32, 13,29);
    line(hood[4],11,23, 13,27, 15,28); rect(hood[5],12,23);
    shape(hood[2],26,6, 30,6, 33,9, 34,13, 31,12, 29,9);
    line(hood[4],26,5, 29,5, 32,8, 34,12);
    line(hood[1],18,13, 22,8, 25,7); rect(hood[3],18,11,2);
    shape(hood[0],14,19, 17,15, 21,12, 26,10, 31,11, 34,13, 35,17, 34,23,
      31,29, 26,32, 20,31, 17,28, 15,24);
    line(hood[4],15,17, 19,13, 23,11, 27,10, 31,11, 33,13);
    line(hood[5],18,14, 21,12, 23,12);
    shape(scarf[1],18,20, 21,15, 27,13, 31,14, 33,17, 32,23, 29,27,
      24,30, 20,28, 17,25);
    shape('#946b4b',20,19, 23,15, 28,14, 31,15, 32,18, 31,22, 29,23,
      27,20, 25,23, 21,24, 19,23);

    // Leather goggle strap, metal bridge and two individually shaded lenses.
    shape(ink,12,19, 16,17, 21,16, 24,16, 27,15, 32,14, 34,15, 35,19,
      32,22, 29,22, 27,20, 25,20, 23,23, 19,24, 16,22, 15,20, 12,21);
    line(brass[1],12,19, 16,18); rect(brass[3],13,19,2);
    shape(lens[2],16,18, 20,17, 24,17, 25,18, 24,21, 21,23, 18,23, 16,21);
    shape(lens[0],17,19, 20,18, 23,18, 24,19, 23,21, 20,22, 18,22);
    shape(lens[3],17,19, 20,18, 23,18, 21,20, 18,21);
    line(lens[5],17,19, 20,18); rect(lens[4],21,18,2); rect(lens[2],21,21,2);
    line(lens[4],19,23, 22,22); rect(brass[3],25,17,2); rect(lens[0],25,19,2);
    shape(lens[2],27,16, 31,15, 33,15, 34,17, 33,20, 31,21, 29,21, 27,19);
    shape(lens[0],28,17, 30,16, 33,16, 33,18, 31,20, 29,20);
    shape(lens[3],28,17, 30,16, 32,16, 30,18, 28,18);
    rect(lens[5],29,16,2); rect(lens[4],32,15); rect(lens[3],32,19);
    rect('#d9aa78',26,21); rect('#bf8b61',27,22); rect(scarf[0],26,23,3);
    line(hood[2],35,18, 35,22, 33,26); rect(hood[4],35,16);

    // Layered scarf wraps over the respirator and splits at the collar.
    shape(scarf[0],15,23, 19,25, 23,25, 27,23, 31,22, 33,21, 33,25, 31,29,
      29,31, 32,33, 31,36, 26,39, 21,39, 16,36, 12,34, 13,30, 16,29);
    shape(scarf[2],16,24, 20,26, 23,26, 29,24, 32,22, 32,25, 29,28,
      24,31, 20,30, 17,28, 15,27);
    shape(scarf[3],16,24, 20,26, 23,26, 28,24, 30,24, 27,26, 22,28, 19,27);
    line(scarf[4],17,25, 21,27, 24,26); line(scarf[1],19,29, 23,30, 29,27, 31,25);
    shape(scarf[2],14,30, 17,29, 21,32, 25,32, 29,30, 30,32, 29,34, 25,36, 20,36, 16,34, 13,33);
    line(scarf[4],14,31, 17,30, 20,32); line(scarf[3],16,33, 21,35, 25,35, 28,33);
    shape(scarf[1],15,34, 19,35, 23,38, 28,36, 27,40, 25,42, 22,39, 20,43, 19,47, 16,45, 13,47, 14,42, 13,39);
    shape(scarf[3],16,35, 20,38, 17,41, 16,45, 14,46, 15,41);
    line(scarf[4],15,39, 16,36, 18,37); line(scarf[2],18,42, 20,39);
    rect(scarf[5],17,25); rect(scarf[4],23,28); rect(scarf[4],28,24);

    // Shoulder webbing and buckle.
    shape(ink,30,35, 33,35, 34,37, 31,42, 29,47, 23,47, 27,39);
    shape(brass[1],30,36, 33,36, 30,41, 28,47, 24,47, 27,41);
    line(brass[2],31,36, 28,42, 26,47); line(brass[0],32,37, 30,41);
    shape(steel[0],27,40, 31,41, 30,45, 25,44);
    line(steel[3],27,40, 31,41); line(steel[2],26,43, 29,44, 30,42);
    rect(brass[1],28,42,2); rect(steel[4],27,40);
    line(coat[0],9,47, 11,42, 12,41); rect(coat[3],4,44,2);
  }

  function draw(canvas, id, seed = 0) {
    const isPortrait = id === 'portrait';
    canvas.width = isPortrait ? 42 : 24;
    canvas.height = isPortrait ? 48 : 24;
    if (canvas.style) canvas.style.imageRendering = 'pixelated';
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const paint = pixelTools(ctx);
    if (isPortrait) portrait(paint);
    else (Object.hasOwn(art, id) ? art[id] : art.unknown)(paint, seed);
    return canvas;
  }

  globalThis.GearArt = { draw };
})();
