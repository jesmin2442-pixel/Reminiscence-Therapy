import { WIDTH, HEIGHT, SCENES, png } from './game-data.js';
import { GUARD_SEAT, WALK_MAPS } from './hotspots.js';
import { PICKUP, SIT, SPRITES } from './sprite-data.js';
import { at, cropped, el, image } from './ui.js';

const CELL = 16;
const FOOT_CLEARANCE = [12, 12];
const COLUMNS = WIDTH / CELL;
const ROWS = Math.floor(HEIGHT / CELL);
const OFFSETS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const meshes = new WeakMap();

export const travelFrames = [
  ...Object.keys(SPRITES).filter(name => /^guard-(idle|walk)/.test(name)).map(png), PICKUP.path, SIT.path,
];

export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function inside([x, y], polygon) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const footOffsets = ([width, depth]) => [[0, 0], [width, 0], [-width, 0], [0, depth], [0, -depth]];

export function walkable(map, [x, y]) {
  return footOffsets(map.clearance ?? FOOT_CLEARANCE).every(([dx, dy]) => {
    const point = [x + dx, y + dy];
    return map.floor.some(poly => inside(point, poly)) && !map.obstacles.some(poly => inside(point, poly));
  });
}

function crossesOutline(x, y, dx, dy, polygon) {
  for (let i = 0, previous = polygon.length - 1; i < polygon.length; previous = i++) {
    const [ax, ay] = polygon[previous];
    const [bx, by] = polygon[i];
    const ex = bx - ax, ey = by - ay;
    const det = dx * ey - dy * ex;
    if (det === 0) continue;
    const alongPath = ((ax - x) * ey - (ay - y) * ex) / det;
    const alongEdge = ((ax - x) * dy - (ay - y) * dx) / det;
    if (alongPath > 0 && alongPath < 1 && alongEdge >= 0 && alongEdge <= 1) return true;
  }
  return false;
}

function clearLine(map, from, to) {
  if (map.floor.length === 1) {
    // Exact edge checks keep simplified routes from grazing a furniture corner between samples.
    if (!walkable(map, from) || !walkable(map, to)) return false;
    const dx = to[0] - from[0], dy = to[1] - from[1];
    const outlines = [...map.floor, ...map.obstacles];
    return footOffsets(map.clearance ?? FOOT_CLEARANCE).every(([ox, oy]) =>
      !outlines.some(poly => crossesOutline(from[0] + ox, from[1] + oy, dx, dy, poly)));
  }
  const samples = Math.max(1, Math.ceil(distance(from, to) / 5));
  for (let index = 0; index <= samples; index++) {
    const t = index / samples;
    if (!walkable(map, [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t])) return false;
  }
  return true;
}

const cellPoint = key => [key % COLUMNS * CELL + CELL / 2, Math.floor(key / COLUMNS) * CELL + CELL / 2];

function mesh(map) {
  if (meshes.has(map)) return meshes.get(map);
  const cells = Array.from({ length: COLUMNS * ROWS }, (_, key) => walkable(map, cellPoint(key)));
  meshes.set(map, cells);
  return cells;
}

function nearestCell(cells, map, point) {
  const [x, y] = point.map(v => Math.floor(v / CELL));
  let chosen = -1;
  let best = Infinity;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (x + dx < 0 || x + dx >= COLUMNS || y + dy < 0 || y + dy >= ROWS) continue;
      const key = (y + dy) * COLUMNS + x + dx;
      const end = cellPoint(key);
      const length = distance(point, end);
      if (cells[key] && length < best && clearLine(map, point, end)) {
        best = length;
        chosen = key;
      }
    }
  }
  return chosen;
}

export function findRoute(map, start, end) {
  if (!walkable(map, end)) return [];
  if (clearLine(map, start, end)) return [end];
  const cells = mesh(map);
  const first = nearestCell(cells, map, start);
  const last = nearestCell(cells, map, end);
  if (first < 0 || last < 0) return [];

  const queue = [first];
  const previous = new Int32Array(cells.length).fill(-1);
  previous[first] = first;
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const key = queue[cursor];
    if (key === last) break;
    const x = key % COLUMNS, y = Math.floor(key / COLUMNS);
    for (const [dx, dy] of OFFSETS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLUMNS || ny >= ROWS) continue;
      const next = ny * COLUMNS + nx;
      if (!cells[next] || previous[next] >= 0 || !clearLine(map, cellPoint(key), cellPoint(next))) continue;
      previous[next] = key;
      queue.push(next);
    }
  }
  if (previous[last] < 0) return [];

  const nodes = [end];
  for (let key = last; key !== first; key = previous[key]) nodes.push(cellPoint(key));
  nodes.push(cellPoint(first));
  nodes.reverse();
  const route = [];
  let anchor = start;
  for (let i = 0; i < nodes.length;) {
    let next = nodes.length - 1;
    while (next > i && !clearLine(map, anchor, nodes[next])) next--;
    anchor = nodes[next];
    route.push(anchor);
    i = next + 1;
  }
  return route;
}

export class Walker {
  direction = 'front';
  #animation = 0;
  #travel = null;
  #lastTime = 0;
  #frames = new Map();
  #distance = 0;
  #foot = 0;
  #paused = false;
  #shown = '';

  constructor(sceneId, pictures, audio) {
    this.map = WALK_MAPS[sceneId];
    this.height = this.map.actorHeight ?? 130;
    this.pos = [...this.map.spawn];
    this.audio = audio;
    this.node = el('div', 'actor');
    this.node.append(el('div', 'actor-shadow'));
    pictures.append(this.node);
    this.idle();
  }

  #show(key, make) {
    at(this.node, this.pos);
    if (this.#shown === key) return;
    if (!this.#frames.has(key)) this.#frames.set(key, make());
    this.node.lastElementChild?.matches('.art-crop') && this.node.lastElementChild.remove();
    this.node.append(this.#frames.get(key));
    this.#shown = key;
  }

  #walkFrame(key) {
    const [source, crop, footX] = SPRITES[key];
    const [x0, y0, x1, y1] = crop;
    const factor = this.height / (y1 - y0);
    const anchorX = this.map.actorHeight ? footX : (x0 + x1) / 2;
    return at(cropped(png(key), source, crop, factor), [(x0 - anchorX) * factor, -this.height]);
  }

  idle(direction = this.direction) {
    this.direction = direction;
    const key = `guard-idle-${direction}`;
    this.#show(key, () => this.#walkFrame(key));
  }

  pose(sheet, index) {
    const { crop, anchor } = sheet.frames[index];
    const factor = sheet.factor;
    this.#show(`${sheet.path}-${index}`, () => at(cropped(sheet.path, sheet.source, crop, factor), [
      (crop[0] - anchor[0]) * factor, (crop[1] - anchor[1]) * factor,
    ]));
  }

  cancel() {
    cancelAnimationFrame(this.#animation);
    this.#travel?.done(false);
    this.#travel = null;
    this.#lastTime = 0;
    this.idle();
  }

  pause(pause) {
    this.#paused = pause;
    cancelAnimationFrame(this.#animation);
    this.#lastTime = 0;
    if (!pause && this.#travel) this.#animation = requestAnimationFrame(this.#tick);
  }

  move(end, speed = 290) {
    const route = findRoute(this.map, this.pos, end);
    if (!route.length) return Promise.resolve(false);
    this.cancel();
    this.#distance = 38;
    return new Promise(done => {
      this.#travel = { route, speed, done };
      if (!this.#paused) this.#animation = requestAnimationFrame(this.#tick);
    });
  }

  #tick = time => {
    const travel = this.#travel;
    if (!travel || this.#paused) return;
    const dt = this.#lastTime ? Math.min(50, time - this.#lastTime) : 0;
    this.#lastTime = time;
    const end = travel.route[0];
    const dx = end[0] - this.pos[0], dy = end[1] - this.pos[1];
    const remaining = Math.hypot(dx, dy);
    const step = Math.min(remaining, travel.speed * dt / 1000);
    if (remaining > 0.5) {
      this.direction = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
    }
    if (step >= remaining) {
      this.pos = end;
      travel.route.shift();
    } else {
      this.pos = [this.pos[0] + dx * step / remaining, this.pos[1] + dy * step / remaining];
    }
    this.#distance += step;
    if (step && this.#distance >= 88) {
      this.#distance -= 88;
      this.#foot = 1 - this.#foot;
      this.audio.play(`footstep-0${this.#foot + 1}`);
    }
    if (travel.route.length) {
      const frame = Math.min(4, Math.floor(this.#distance / 22) + 1);
      const key = `guard-walk-${this.direction}-0${frame}`;
      this.#show(key, () => this.#walkFrame(key));
      this.#animation = requestAnimationFrame(this.#tick);
    } else {
      this.#travel = null;
      this.idle();
      travel.done(true);
    }
  };
}

export async function pickUp(game, walker, onLift, extraMs = 0) {
  walker.idle('front');
  const extraPerFrame = extraMs / PICKUP.frames.length;
  for (let i = 0; i < PICKUP.frames.length; i++) {
    walker.pose(PICKUP, i);
    if (i === 2) {
      onLift();
      game.audio.play('notebook-pickup');
    }
    await game.wait((i === 0 ? 120 : 155) + extraPerFrame);
  }
  walker.idle();
}

const clipOutline = (outline, x = 0, y = 0, scale = 1) =>
  `polygon(${outline.map(([px, py]) => `${(px - x) * scale}px ${(py - y) * scale}px`).join(', ')})`;

function seatPart(path, source, { crop, outline }, anchor, scale) {
  const [x, y] = crop;
  const left = (x - anchor[0]) * scale;
  const top = (y - anchor[1]) * scale;
  const part = at(cropped(path, source, crop, scale), [left, top]);
  part.style.clipPath = clipOutline(outline, x, y, scale);
  part.style.transformOrigin = `${-left}px ${-top}px`;
  return part;
}

export async function sitDown(game, walker) {
  const [backSize, backBounds] = SPRITES[SIT.back];
  const scale = walker.height / (backBounds[3] - backBounds[1]);
  const standing = seatPart(png(SIT.back), backSize, SIT.standingLegs, SIT.hip, scale);
  const torso = seatPart(png(SIT.back), backSize, SIT.torso, SIT.hip, scale);
  const seated = seatPart(SIT.path, SIT.source, SIT.seatLegs, SIT.seatLegs.anchor, scale);
  const shadow = el('span', 'actor-shadow');
  const pose = el('div', 'placed seat-pose');
  pose.append(shadow, standing, seated, torso);
  walker.node.replaceChildren(pose);
  walker.node.after(...GUARD_SEAT.foreground.map(outline => {
    const rim = image(SCENES.guardTop.background, 'scene-background chair-foreground');
    rim.style.clipPath = clipOutline(outline);
    return rim;
  }));

  const timing = { duration: 700, easing: 'ease-in-out', fill: 'forwards' };
  const [footX, footY] = walker.pos;
  const hipHeight = (backBounds[3] - SIT.hip[1]) * scale;
  const translate = ([x, y]) => `translate(${x - footX}px, ${y - footY}px)`;
  const movement = pose.animate([
    { transform: translate([footX, footY - hipHeight]) },
    { transform: translate([590, 424]), offset: .32 },
    { transform: translate([487, 567]), offset: .76 },
    { transform: translate(GUARD_SEAT.hip) },
  ], timing);
  torso.animate([
    { transform: 'rotate(0) scaleY(1)' },
    { transform: `rotate(${GUARD_SEAT.angle}deg) scaleY(.74)`, offset: .79 },
    { transform: `rotate(${GUARD_SEAT.angle}deg) scaleY(.78)` },
  ], timing);
  standing.animate([
    { opacity: 1, transform: 'rotate(0) scaleY(1)' },
    { opacity: 1, transform: 'rotate(-12deg) scaleY(.78)', offset: .32 },
    { opacity: 0, transform: 'rotate(-20deg) scaleY(.42)', offset: .71 },
    { opacity: 0, transform: 'rotate(-20deg) scaleY(.42)' },
  ], timing);
  seated.style.transform = 'translate(21px, -29px) rotate(-142deg) scaleY(1.2)';
  seated.animate([{ opacity: 0 }, { opacity: 0, offset: .40 }, { opacity: 1, offset: .78 }, { opacity: 1 }], timing);
  shadow.animate([
    { transform: `translateY(${hipHeight}px) scale(1.55, 1.4)`, opacity: .24 },
    { transform: 'translate(-4px, -11px) rotate(33deg) scale(1.7, 1.9)', opacity: .34 },
  ], timing);
  game.audio.play('cloth-rustle');
  await game.wait(525);
  game.audio.play('chair-sit');
  await movement.finished;
  await game.wait(165);
}
