import { GROUND_Y } from '../config';
import type { SceneDef } from './scene';

// Thirteen screens wide, each its own place, and looping round: walking past
// the sunflowers at the far end comes back to the cornfield at the start. A
// fence runs all the way round, with bushes, rocks, flowers and birds along it.
// Some animals start out wearing hats. Drag the ground to walk along it.
// It grows as new things arrive.
export const summer: SceneDef = {
  width: 13 * 1024,
  start: 1024,
  // The new seat comes last, so existing summer saves still fit.
  previousLayout() {
    const objects = this.objects.filter((o) => o.type !== 'smoothie').map((o) =>
      o.type === 'flowers' && o.seed === 3 ? { ...o, x: 4600 } : o);
    return JSON.stringify({ ...this, objects });
  },
  objects: [
    // Screen 0: the cornfield with its scarecrow, where the farm loops round to the sunflowers.
    { type: 'cornfield', x: 500, width: 800, clearing: 520 },
    { type: 'scarecrow', x: 520 },
    { type: 'bird', x: 160, color: '#e9a23b' },
    { type: 'rock', x: 960, seed: 1 },

    // Screen 1: apple tree, a wide puddle, and the hen.
    { type: 'flowers', x: 1090, seed: 0 },
    { type: 'tree', x: 1314, fruit: 'apple' },
    { type: 'animal', x: 1494, animal: 'hen', depth: GROUND_Y + 50 },
    { type: 'puddle', x: 1770, width: 430 },
    { type: 'bush', x: 2080, seed: 2, animal: 'bunny' },

    // Screen 2: the first vegetable garden under its cloud, then the picnic right by it, so fruit
    // and vegetables are close to the grill: the cow and the sheep on the blanket with the
    // instruments and a boombox, the basket of treats at one end and the grill at the other.
    { type: 'bed', x: 2330, width: 300, veg: ['carrot', 'tomato', 'cabbage', 'carrot'] },
    { type: 'cloud', x: 2330, y: 150 },
    { type: 'basket', x: 2560 },
    { type: 'picnic', x: 2885, width: 470 },
    { type: 'animal', x: 2690, animal: 'cow', depth: GROUND_Y + 70, hat: 'straw' },
    { type: 'toy', x: 2790, toy: 'drum', depth: GROUND_Y + 30 },
    { type: 'toy', x: 2860, toy: 'guitar', depth: GROUND_Y + 30 },
    { type: 'toy', x: 2925, toy: 'trumpet', depth: GROUND_Y + 30 },
    { type: 'boombox', x: 3005 },
    { type: 'animal', x: 3095, animal: 'sheep', depth: GROUND_Y + 70 },
    { type: 'grill', x: 3240 },

    // Screen 3: the barn with hay inside, and the horse in its stable next door.
    { type: 'barn', x: 3504 },
    { type: 'stable', x: 3894 },
    { type: 'animal', x: 3894, animal: 'horse', depth: GROUND_Y + 30, hat: 'cap' },

    // Screen 4: the pear tree with an owl asleep in it, a smoothie machine and the hen house.
    { type: 'tree', x: 4354, fruit: 'pear' },
    { type: 'owl', x: 4394, height: 378 },
    { type: 'flowers', x: 4465, seed: 3 },
    { type: 'smoothie', x: 4610 },
    { type: 'coop', x: 4850 },
    { type: 'animal', x: 4850, animal: 'hen', depth: GROUND_Y + 40, home: 'coop' },
    { type: 'bird', x: 5030, color: '#7fb3d5' },

    // Screen 5: the mud puddle with the pig sitting in it, and the big pond with the duck.
    { type: 'mud', x: 5290, width: 230 },
    { type: 'animal', x: 5290, animal: 'pig', depth: GROUND_Y + 65, hat: 'party', home: 'pond' },
    { type: 'puddle', x: 5680, width: 440 },
    { type: 'animal', x: 5600, animal: 'duck', depth: GROUND_Y + 40, home: 'pond' },
    { type: 'bush', x: 6060, seed: 5, animal: 'beaver' },

    // Screen 6: the swing, a birdhouse, the spinning top, and a bin.
    { type: 'swing', x: 6420 },
    { type: 'birdhouse', x: 6620 },
    { type: 'toy', x: 6760, toy: 'top', depth: GROUND_Y + 60 },
    { type: 'bin', x: 6920 },
    { type: 'rock', x: 7060, seed: 4 },

    // Screen 7: the farmhouse with a model ship on a sill and a cat behind an upstairs shutter,
    // a bench in front, and a puddle to sail the ship on.
    { type: 'flowers', x: 7276, seed: 6 },
    { type: 'house', x: 7656 },
    { type: 'toy', x: 7786, toy: 'ship', depth: GROUND_Y + 40, home: 'house' },
    { type: 'animal', x: 7786, animal: 'cat', depth: GROUND_Y + 40, home: 'house', seat: 3 },
    { type: 'bench', x: 7480 },
    { type: 'puddle', x: 8056, width: 250 },

    // Screen 8: flowers by a bush, the hat machine and the tractor.
    { type: 'flowers', x: 8330, seed: 8 },
    { type: 'bush', x: 8480, seed: 9 },
    { type: 'dispenser', x: 8726 },
    { type: 'vehicle', x: 9096, vehicle: 'tractor' },

    // Screen 9: the plum tree and a wagon.
    { type: 'tree', x: 9506, fruit: 'plum' },
    { type: 'bird', x: 9756, color: '#d77a8f' },
    { type: 'vehicle', x: 9976, vehicle: 'wagon' },

    // Screen 10: the windmill and a little puddle.
    { type: 'windmill', x: 10536 },
    { type: 'puddle', x: 10976, width: 280 },
    { type: 'bush', x: 11206, seed: 7, animal: 'raccoon' },

    // Screen 11: a second garden with its own cloud, flowers, a last bin and a rock.
    { type: 'bed', x: 11626, width: 300, veg: ['tomato', 'cabbage', 'tomato'] },
    { type: 'cloud', x: 11626, y: 140 },
    { type: 'flowers', x: 11880, seed: 5 },
    { type: 'bin', x: 12060 },
    { type: 'rock', x: 12220, seed: 6 },

    // Screen 12: the sunflower field.
    { type: 'sunflowers', x: 12806, width: 860 },
  ],
};
