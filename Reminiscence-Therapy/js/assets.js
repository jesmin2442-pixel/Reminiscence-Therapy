export const APP_ROOT = new URL('../', import.meta.url);
export const asset = path => new URL(path, APP_ROOT).href;

export class Images {
  #entries = new Map();
  #budget = 220 * 1024 * 1024;

  load(path) {
    const existing = this.#entries.get(path);
    if (existing) {
      this.#entries.delete(path);
      this.#entries.set(path, existing);
      return existing.promise;
    }
    const image = new Image();
    image.decoding = 'async';
    image.src = asset(path);
    const entry = { bytes: 0 };
    entry.promise = image.decode().then(() => {
      entry.bytes = image.naturalWidth * image.naturalHeight * 4;
      this.#trim(path);
      return image;
    }).catch(error => {
      this.#entries.delete(path);
      throw new Error(path, { cause: error });
    });
    this.#entries.set(path, entry);
    return entry.promise;
  }

  #trim(current) {
    let bytes = [...this.#entries.values()].reduce((total, entry) => total + entry.bytes, 0);
    for (const [path, entry] of this.#entries) {
      if (bytes <= this.#budget) break;
      if (path === current || !entry.bytes) continue;
      bytes -= entry.bytes;
      this.#entries.delete(path);
    }
  }

  prepare(paths) {
    return Promise.all([...new Set(paths)].map(path => this.load(path)));
  }

  // Prefetch never determines whether an interaction succeeds.
  async warm(paths, stillRelevant = () => true) {
    for (const path of new Set(paths)) {
      if (!stillRelevant()) break;
      await this.load(path).catch(() => {});
    }
  }
}

export const scenePaths = scene => [scene.background, ...scene.layers.map(layer => layer.path)];
