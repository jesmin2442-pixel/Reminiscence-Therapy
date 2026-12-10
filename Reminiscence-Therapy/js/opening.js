import { WIDTH, HEIGHT, SCENES, png } from './game-data.js';
import { GUARD_SEAT, WALK_MAPS } from './hotspots.js';
import { GUARD_ORIGIN, GUARD_STANDING_HEIGHT, PICKUP, SIT, SPRITES } from './sprite-data.js';
import { at, cropped, el, image } from './ui.js';

const CELL = 16;
const FOOT_CLEARANCE = [12, 12];
const COLUMNS = WIDTH / CELL;
const ROWS = Math.floor(HEIGHT / CELL);
const OFFSETS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const meshes = new WeakMap();

const WALK_FRAMES = Object.keys(SPRITES).filter(name => /^guard-(idle|walk)/.test(name));
const DIRECTIONS = ['right', 'front', 'left', 'back'];
const QUARTER_TURN = Math.PI / 2;
const ACCELERATION = 1150;
const BRAKING = 1450;
const TURN_SPEED = 8;

export const travelFrames = [...WALK_FRAMES.map(png), PICKUP.path];

export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mix = (from, to, t) => from + (to - from) * t;
const mixPoint = (from, to, t) => [mix(from[0], to[0], t), mix(from[1], to[1], t)];
const smooth = t => t * t * (3 - 2 * t);
const angleDelta = (target, heading) => Math.atan2(Math.sin(target - heading), Math.cos(target - heading));
const headingFor = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0]);
const facingAngle = direction => DIRECTIONS.indexOf(direction) * QUARTER_TURN;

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

function roundCorners(map, start, route) {
  const rounded = [];
  for (let i = 0; i < route.length - 1; i++) {
    const before = route[i - 1] ?? start;
    const corner = route[i], after = route[i + 1];
    const incoming = distance(before, corner), outgoing = distance(corner, after);
    const trim = Math.min(30, incoming / 3, outgoing / 3);
    if (trim < 1) {
      rounded.push(corner);
      continue;
    }
    const entry = mixPoint(corner, before, trim / incoming);
    const exit = mixPoint(corner, after, trim / outgoing);
    const curve = Array.from({ length: 5 }, (_, index) => {
      const t = index / 4;
      return mixPoint(mixPoint(entry, corner, t), mixPoint(corner, exit, t), t);
    });
    // Keep the original corner where rounding would cross a wall or furniture.
    let previous = rounded.at(-1) ?? start;
    const clear = [...curve, after].every(point => {
      const fits = clearLine(map, previous, point);
      previous = point;
      return fits;
    });
    rounded.push(...(clear ? curve : [corner]));
  }
  rounded.push(route.at(-1));
  return rounded;
}

export class Walker {
  direction = 'front';
  #animation = 0;
  #travel = null;
  #lastTime = 0;
  #frames = new Map();
  #stepDistance = 0;
  #speed = 0;
  #heading = QUARTER_TURN;
  #foot = 0;
  #paused = false;

  constructor(sceneId, pictures, audio) {
    this.map = WALK_MAPS[sceneId];
    this.height = this.map.actorHeight ?? 130;
    this.scale = this.height / GUARD_STANDING_HEIGHT;
    this.stepLength = this.map.actorHeight ? 106 : 88;
    this.pos = [...this.map.spawn];
    this.audio = audio;
    this.node = el('div', 'actor');
    this.node.append(el('div', 'actor-shadow'));
    pictures.append(this.node);
    for (const key of WALK_FRAMES) this.#frames.set(key, this.#walkFrame(key));
    this.idle();
  }

  #show(key, make) {
    at(this.node, this.pos);
    if (!this.#frames.has(key)) this.#frames.set(key, make());
    const frame = this.#frames.get(key);
    if (frame.parentElement !== this.node) {
      this.node.querySelector(':scope > .art-crop')?.remove();
      this.node.append(frame);
    }
    return frame;
  }

  #walkFrame(key) {
    const [source, crop] = SPRITES[key];
    const left = (crop[0] - GUARD_ORIGIN[0]) * this.scale;
    const top = (crop[1] - GUARD_ORIGIN[1]) * this.scale;
    const frame = at(cropped(png(key), source, crop, this.scale), [left, top]);
    frame.style.transformOrigin = `${-left}px ${-top}px`;
    return frame;
  }

  #draw(frame = 0, lift = 0, lean = 0) {
    const key = frame ? `guard-walk-${this.direction}-0${frame}` : `guard-idle-${this.direction}`;
    const art = this.#show(key);
    art.style.transform = lift || lean ? `translateY(${lift}px) rotate(${lean}deg)` : '';
  }

  idle(direction = this.direction) {
    this.direction = direction;
    this.#heading = facingAngle(direction);
    this.#draw();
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
    this.#speed = 0;
    this.idle();
  }

  pause(pause) {
    this.#paused = pause;
    cancelAnimationFrame(this.#animation);
    this.#lastTime = 0;
    if (!pause && this.#travel) this.#animation = requestAnimationFrame(this.#tick);
  }

  move(end, { speed = 290, facing } = {}) {
    const path = findRoute(this.map, this.pos, end);
    if (!path.length) return Promise.resolve(false);
    const route = roundCorners(this.map, this.pos, path);
    const remaining = route.reduce((total, point, i) => total + distance(route[i - 1] ?? this.pos, point), 0);
    if (!this.#travel?.route.length) {
      this.#speed = 0;
      this.#stepDistance = this.stepLength * .58;
    }
    cancelAnimationFrame(this.#animation);
    this.#travel?.done(false);
    this.#lastTime = 0;
    return new Promise(done => {
      this.#travel = { route, remaining, speed, facing, done };
      if (!this.#paused) this.#animation = requestAnimationFrame(this.#tick);
    });
  }

  #turn(target, seconds) {
    const difference = angleDelta(target, this.#heading);
    this.#heading += clamp(difference, -TURN_SPEED * seconds, TURN_SPEED * seconds);
    if (Math.abs(angleDelta(this.#heading, facingAngle(this.direction))) > Math.PI * .29) {
      this.direction = DIRECTIONS[(Math.round(this.#heading / QUARTER_TURN) % 4 + 4) % 4];
    }
    return angleDelta(target, this.#heading);
  }

  #advance(travel, amount) {
    travel.remaining -= amount;
    while (travel.route.length) {
      const end = travel.route[0];
      const length = distance(this.pos, end);
      if (amount < length) {
        this.pos = mixPoint(this.pos, end, amount / length);
        break;
      }
      amount -= length;
      this.pos = travel.route.shift();
    }
  }

  #tick = time => {
    const travel = this.#travel;
    if (!travel || this.#paused) return;
    const dt = this.#lastTime ? Math.min(50, time - this.#lastTime) / 1000 : 0;
    this.#lastTime = time;
    if (!travel.route.length) {
      this.#speed = 0;
      const turn = travel.facing ? this.#turn(facingAngle(travel.facing), dt) : 0;
      if (Math.abs(turn) > .01) {
        this.#draw(0, 0, Math.sin(turn) * 1.2);
        this.#animation = requestAnimationFrame(this.#tick);
        return;
      }
      this.#travel = null;
      this.idle(travel.facing);
      travel.done(true);
      return;
    }

    const turn = this.#turn(headingFor(this.pos, travel.route[0]), dt);
    const turnSpeed = travel.speed * (.22 + .78 * Math.max(0, Math.cos(turn)));
    const targetSpeed = Math.min(turnSpeed, Math.sqrt(2 * BRAKING * Math.max(0, travel.remaining)));
    const previousSpeed = this.#speed;
    this.#speed = clamp(targetSpeed, previousSpeed - BRAKING * dt, previousSpeed + ACCELERATION * dt);
    const advance = (previousSpeed + this.#speed) * .5 * dt;
    const arriving = travel.remaining - advance < .4;
    const step = arriving ? travel.remaining : advance;
    if (arriving) {
      this.pos = travel.route.at(-1);
      travel.route.length = 0;
      travel.remaining = 0;
    } else {
      this.#advance(travel, step);
    }
    this.#stepDistance += step;
    if (this.#stepDistance >= this.stepLength) {
      this.#stepDistance -= this.stepLength;
      this.#foot = 1 - this.#foot;
      this.audio.play(`footstep-0${this.#foot + 1}`);
    }

    const phase = this.#stepDistance / this.stepLength;
    const passing = phase >= .5 || travel.remaining < this.stepLength * .17;
    const frame = this.#speed > 18 ? this.#foot * 2 + (passing ? 2 : 1) : 0;
    const activity = clamp(this.#speed / 150, 0, 1);
    const lift = -this.height * .0045 * Math.sin(Math.PI * phase) ** 2 * activity;
    const lean = (Math.cos(this.#heading) * .65 + Math.sin(phase * 2 * Math.PI) * .45) * activity;
    this.#draw(frame, lift, lean);
    this.#animation = requestAnimationFrame(this.#tick);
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

function seatPart({ crop, outline }, anchor, scale) {
  const [source] = SPRITES[SIT.back];
  const [x, y] = crop;
  const left = (x - anchor[0]) * scale;
  const top = (y - anchor[1]) * scale;
  const part = at(cropped(png(SIT.back), source, crop, scale), [left, top]);
  part.style.clipPath = clipOutline(outline, x, y, scale);
  part.style.transformOrigin = `${-left}px ${-top}px`;
  return part;
}

function projectKnee(hip, feet, thigh, shin) {
  const dx = feet[0] - hip[0], dy = feet[1] - hip[1];
  const span = Math.max(.01, Math.hypot(dx, dy));
  const along = Math.min(thigh, (thigh ** 2 - shin ** 2 + span ** 2) / (2 * span));
  // Most of the knee bend is into the overhead view and only part projects sideways.
  const bend = .58 * Math.sqrt(Math.max(0, thigh ** 2 - along ** 2));
  return [hip[0] + (dx * along + dy * bend) / span, hip[1] + (dy * along - dx * bend) / span];
}

function placeLimb(node, hip, start, end, restLength) {
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const angle = Math.atan2(-dx, dy);
  const scale = Math.hypot(dx, dy) / restLength;
  node.style.transform = `translate(${start[0] - hip[0]}px, ${start[1] - hip[1]}px) rotate(${angle}rad) scaleY(${scale})`;
}

export async function sitDown(game, walker) {
  const scale = walker.scale;
  const torso = seatPart(SIT.torso, SIT.hip, scale);
  const thigh = seatPart({ crop: SIT.legs.thigh, outline: SIT.legs.outline }, SIT.hip, scale);
  const shin = seatPart({ crop: SIT.legs.shin, outline: SIT.legs.outline }, SIT.knee, scale);
  const shadow = el('span', 'actor-shadow');
  const pose = el('div', 'placed seat-pose');
  pose.append(shadow, thigh, shin, torso);

  const [x, y] = walker.pos;
  const hipAtStart = [x + (SIT.hip[0] - GUARD_ORIGIN[0]) * scale, y + (SIT.hip[1] - GUARD_ORIGIN[1]) * scale];
  const feetAtStart = [hipAtStart[0], y];
  const thighLength = (SIT.knee[1] - SIT.hip[1]) * scale;
  const shinLength = (GUARD_ORIGIN[1] - SIT.knee[1]) * scale;
  const duration = 1000;

  const draw = progress => {
    const lower = smooth(clamp((progress - .06) / .94, 0, 1));
    const step = smooth(clamp((progress - .16) / .64, 0, 1));
    const turn = smooth(clamp(progress / .58, 0, 1));
    const hip = mixPoint(hipAtStart, GUARD_SEAT.hip, lower);
    const ground = mixPoint(feetAtStart, GUARD_SEAT.feet, step);
    const feet = [ground[0], ground[1] - 4 * Math.sin(Math.PI * step)];
    // The thighs are less foreshortened as they come level with the seat.
    const projection = 1 + .20 * lower;
    const knee = projectKnee(hip, feet, thighLength * projection, shinLength * projection);
    pose.style.transform = `translate(${hip[0] - x}px, ${hip[1] - y}px)`;
    torso.style.transform = `rotate(${GUARD_SEAT.angle * turn}deg) scaleY(${mix(1, .78, lower)})`;
    placeLimb(thigh, hip, hip, knee, thighLength);
    placeLimb(shin, hip, knee, feet, shinLength);

    const contact = smooth(clamp((progress - .66) / .34, 0, 1));
    const shade = mixPoint([ground[0] - hip[0], ground[1] - hip[1]], [-4, -11], contact);
    shadow.style.transform = `translate(${shade[0]}px, ${shade[1]}px) rotate(${33 * contact}deg) scale(1.55, ${mix(1.4, 1.9, contact)})`;
    shadow.style.opacity = mix(.24, .34, contact);
  };

  draw(0);
  walker.node.replaceChildren(pose);
  walker.node.after(...GUARD_SEAT.foreground.map(outline => {
    const rim = image(SCENES.guardTop.background, 'scene-background chair-foreground');
    rim.style.clipPath = clipOutline(outline);
    return rim;
  }));

  game.audio.play('cloth-rustle');
  await new Promise(resolve => {
    let start;
    const animate = now => {
      start ??= now;
      const progress = Math.min(1, (now - start) / duration);
      draw(progress);
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        game.audio.play('chair-sit');
        resolve();
      }
    };
    requestAnimationFrame(animate);
  });
  await game.wait(220);
}
