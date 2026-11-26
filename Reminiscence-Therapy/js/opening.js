import { HEIGHT, WIDTH, imagePaths, opening } from './game-data.js';
import { background, hotspot, image, node } from './ui.js';

const grid = 25;
const radius = 20;
const speed = .65;
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function pathTo(layout, start, end) {
  const [left, top, width, height] = layout.bounds;
  const valid = ([x, y]) => x >= left + radius && x <= left + width - radius
    && y >= top + radius && y <= top + height - radius
    && !layout.blocked.some(([bx, by, w, h]) => x > bx - radius && x < bx + w + radius
      && y > by - radius && y < by + h + radius);
  const clear = (a, b) => {
    const steps = Math.max(1, Math.ceil(distance(a, b) / 3));
    for (let i = 0; i <= steps; i++) {
      if (!valid(a.map((value, axis) => value + (b[axis] - value) * i / steps))) return false;
    }
    return true;
  };
  if (!valid(end)) return null;
  if (clear(start, end)) return [end];
  const key = ([x, y]) => x + ',' + y;
  const options = [];
  for (let x = left + grid; x < left + width; x += grid) {
    for (let y = top + grid; y < top + height; y += grid) {
      if (distance(start, [x, y]) <= grid * 2 && clear(start, [x, y])) options.push([x, y]);
    }
  }
  const parents = new Map(options.map(point => [key(point), null]));
  const steps = [[grid, 0], [-grid, 0], [0, grid], [0, -grid]];
  for (let i = 0; i < options.length; i++) {
    const point = options[i];
    if (distance(point, end) <= grid * 2 && clear(point, end)) {
      const route = [end];
      for (let p = point; p; p = parents.get(key(p))) route.unshift(p);
      const shortened = [];
      let anchor = start;
      while (route.length) {
        let index = route.length - 1;
        while (index > 0 && !clear(anchor, route[index])) index--;
        anchor = route[index];
        shortened.push(anchor);
        route.splice(0, index + 1);
      }
      return shortened;
    }
    for (const [dx, dy] of steps) {
      const neighbor = [point[0] + dx, point[1] + dy];
      if (!parents.has(key(neighbor)) && clear(point, neighbor)) {
        parents.set(key(neighbor), point);
        options.push(neighbor);
      }
    }
  }
  return null;
}

export function topView(id, audio) {
  const layout = opening[id];
  const view = node('div', 'view top-view');
  const actor = node('div', 'actor');
  const prop = id === 'home'
    ? image(imagePaths.notebook, 'object-layer', layout.items.find(item => item.id === 'pickup').rect)
    : null;
  view.append(background(imagePaths[id]));
  if (prop) view.append(prop);
  view.append(actor);

  let position = [...layout.start];
  let direction = 2;
  let queue = [];
  let paused = false;
  let frameId;
  let finish;
  let lastTime;
  let stride = 0;
  let lastFoot = -1;

  function draw(pose = 'idle', frame = 0) {
    actor.style.left = position[0] + 'px';
    actor.style.top = position[1] + 'px';
    actor.style.backgroundImage = `url("${imagePaths[pose]}")`;
    actor.style.backgroundPosition = pose === 'walk' ? `${frame * -100}px ${direction * -100}px` : '0 0';
    actor.style.setProperty('--actor-rotation', [180, -90, 0, 90][direction] + 'deg');
    actor.dataset.pose = pose;
  }

  function animate(time) {
    const delta = lastTime === undefined ? 0 : Math.min(35, time - lastTime);
    lastTime = time;
    if (!paused && queue.length) {
      const target = queue[0];
      const length = distance(position, target);
      const step = Math.min(length, speed * delta);
      if (length > 0) {
        const [dx, dy] = target.map((coord, axis) => coord - position[axis]);
        direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        position = position.map((coord, axis) => coord + (target[axis] - coord) * step / length);
      }
      if (step >= length) queue.shift();
      stride += delta;
      const foot = Math.floor(stride / 270);
      if (foot !== lastFoot && queue.length) {
        audio.play(foot % 2 ? 'footstep-02' : 'footstep-01', { group: 'steps' });
        lastFoot = foot;
      }
      draw(queue.length ? 'walk' : 'idle', Math.floor(stride / 135) % 4);
      if (!queue.length) {
        audio.stopVoices('steps');
        finish?.(true);
        finish = null;
      }
    }
    frameId = requestAnimationFrame(animate);
  }

  function walk(point) {
    const route = pathTo(layout, position, point);
    if (!route) return Promise.resolve(false);
    finish?.(false);
    queue = route;
    return new Promise(resolve => { finish = resolve; });
  }

  function bind(items, onItem, allowed) {
    for (const item of layout.items) {
      if (!items.includes(item.id)) continue;
      const target = hotspot(item, () => onItem(item));
      view.append(target);
    }
    view.addEventListener('click', event => {
      if (!allowed() || event.target.closest('button')) return;
      const rect = view.getBoundingClientRect();
      walk([(event.clientX - rect.left) * WIDTH / rect.width, (event.clientY - rect.top) * HEIGHT / rect.height]);
    });
  }

  draw();
  frameId = requestAnimationFrame(animate);
  return {
    view, prop, bind, walk, draw,
    setPaused(value) {
      paused = value;
      if (value) audio.stopVoices('steps');
    },
    destroy() {
      cancelAnimationFrame(frameId);
      audio.stopVoices('steps');
      finish?.(false);
    },
  };
}
