// [source dimensions, substantial alpha bounds] in original PNG pixels.
export const SPRITES = {
  "arrow-down": [[3840, 2160], [1337, 526, 2503, 1663]],
  "arrow-left": [[3840, 2160], [1337, 497, 2474, 1663]],
  "arrow-right": [[3840, 2160], [1366, 497, 2503, 1663]],
  "arrow-up": [[3840, 2160], [1337, 497, 2503, 1634]],
  "cctv": [[3840, 2160], [1276, 540, 2564, 1617]],
  "check": [[3840, 2160], [1372, 636, 2468, 1509]],
  "close": [[3840, 2160], [1498, 658, 2342, 1502]],
  "guard-idle-back": [[1024, 1024], [317, 130, 705, 894]],
  "guard-idle-front": [[1024, 1024], [324, 140, 708, 894]],
  "guard-idle-left": [[1024, 1024], [397, 121, 650, 896]],
  "guard-idle-right": [[1024, 1024], [379, 118, 624, 896]],
  "guard-walk-back-01": [[1024, 1024], [304, 121, 715, 893]],
  "guard-walk-back-02": [[1024, 1024], [310, 130, 705, 893]],
  "guard-walk-back-03": [[1024, 1024], [299, 121, 714, 894]],
  "guard-walk-back-04": [[1024, 1024], [310, 131, 710, 896]],
  "guard-walk-front-01": [[1024, 1024], [310, 126, 709, 893]],
  "guard-walk-front-02": [[1024, 1024], [315, 153, 711, 893]],
  "guard-walk-front-03": [[1024, 1024], [311, 130, 699, 893]],
  "guard-walk-front-04": [[1024, 1024], [317, 155, 717, 894]],
  "guard-walk-left-01": [[1024, 1024], [378, 136, 728, 893]],
  "guard-walk-left-02": [[1024, 1024], [392, 133, 678, 893]],
  "guard-walk-left-03": [[1024, 1024], [368, 145, 754, 893]],
  "guard-walk-left-04": [[1024, 1024], [391, 132, 676, 894]],
  "guard-walk-right-01": [[1024, 1024], [317, 136, 667, 896]],
  "guard-walk-right-02": [[1024, 1024], [353, 136, 622, 895]],
  "guard-walk-right-03": [[1024, 1024], [279, 142, 681, 894]],
  "guard-walk-right-04": [[1024, 1024], [367, 130, 622, 893]],
  "m01-beer": [[3840, 2160], [1518, 291, 2321, 1870]],
  "m02-key": [[3840, 2160], [984, 655, 2856, 1504]],
  "m03-water": [[3840, 2160], [1315, 295, 2525, 1866]],
  "m04-footprint": [[3840, 2160], [1029, 384, 2821, 1759]],
  "m05-memo": [[3840, 2160], [1471, 872, 2371, 1287]],
  "mute": [[3840, 2160], [1337, 615, 2538, 1545]],
  "notebook": [[3840, 2160], [1502, 452, 2385, 1706]],
  "settings": [[3840, 2160], [1259, 419, 2581, 1741]],
  "volume": [[3840, 2160], [1337, 603, 2553, 1557]],
};

// Keep the body centered on the same floor anchor as the feet alternate.
export const GUARD_ORIGIN = [512, 894];
export const GUARD_STANDING_HEIGHT = 764;

// Action sheets use the measured per-pose crop. Anchor coordinates refer to the source sheet.
export const PICKUP = {
  path: 'images/top-pickup-sheet.png', source: [1672, 941], factor: 0.188,
  frames: [
    { crop: [58, 108, 401, 790], anchor: [232, 783] },
    { crop: [469, 231, 799, 867], anchor: [637, 781] },
    { crop: [875, 314, 1215, 849], anchor: [1044, 779] },
    { crop: [1260, 108, 1621, 790], anchor: [1440, 783] },
  ],
};
export const SIT = {
  back: 'guard-idle-back',
  hip: [511, 651],
  knee: [511, 772],
  torso: {
    crop: [317, 130, 705, 686],
    outline: [[317, 130], [705, 130], [705, 686], [630, 686], [609, 661], [544, 664],
      [503, 662], [439, 663], [412, 661], [377, 683], [317, 683]],
  },
  legs: {
    // Overlap at the knee so the same trouser texture covers the bend.
    thigh: [396, 640, 625, 797],
    shin: [396, 751, 625, 894],
    outline: [[407, 640], [616, 640], [624, 681], [618, 752], [605, 822], [604, 894],
      [419, 894], [419, 819], [403, 752], [396, 681]],
  },
};
