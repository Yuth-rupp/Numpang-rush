import {
  MILK_TARGET_LIGHT,
  MILK_TARGET_REGULAR,
  SYRUP_TARGET_LIGHT,
  SYRUP_TARGET_REGULAR,
  getSearWindow,
} from '../data/culinaryCatalog';
import {
  boardMatchesDish,
  getUnservedOrderItems,
  inferDrinkFromGlass,
  isDrinkDish,
} from './craftEvaluator';
import type {
  ActiveCustomer,
  BrewerState,
  ChoppingTask,
  DrinkGlassState,
  FoodBoardState,
  GameMode,
  GravyPotState,
  GrillSlotItem,
  NextStepHint,
  PrepBinState,
  PrepIngredientId,
  RestingItem,
  SteamerState,
} from '../types/game';

interface GuideInput {
  mode?: GameMode;
  customers: ActiveCustomer[];
  grillItems: GrillSlotItem[];
  restingItems: RestingItem[];
  bins: PrepBinState[];
  choppingTask: ChoppingTask | null;
  boards: FoodBoardState[];
  activeBoardIndex: number;
  brewer: BrewerState;
  glass: DrinkGlassState;
  steamer: SteamerState;
  gravyPot: GravyPotState;
  upgrades: Record<string, number>;
  selectedCustomerUid?: number | null;
}

function panHintOrChop(
  id: PrepIngredientId,
  _bins: PrepBinState[],
  instructionWhenAvailable: string
): NextStepHint {
  return {
    targetId: `obj-pan-${id}`,
    station: 'board',
    instruction: instructionWhenAvailable,
  };
}

/**
 * Computes the single clearest next physical action so a first-time player
 * can finish every order purely by following the glowing object and concise guide.
 */
export function computeNextStepHint(input: GuideInput): NextStepHint | null {
  const {
    mode = 'chef',
    customers,
    grillItems,
    restingItems,
    bins,
    choppingTask,
    boards,
    activeBoardIndex,
    brewer,
    glass,
    steamer,
    gravyPot,
    upgrades,
    selectedCustomerUid,
  } = input;

  const isCozy = mode === 'cozy';
  const waiting = customers.filter((c) => c.status === 'waiting');
  if (waiting.length === 0) return null;

  const searWindow = getSearWindow(upgrades);

  // 1. Urgent grill safety override: golden and ready to pull (pork auto-flips and never burns!)
  for (const item of grillItems) {
    const prog = item.side === 1 ? item.side1Progress : item.side2Progress;
    const isFinalSide = item.type !== 'pork' || item.side === 2;
    if (isFinalSide && prog >= searWindow[0]) {
      const label =
        item.type === 'pork'
          ? 'Tap golden pork to pull it!'
          : item.type === 'baguette'
          ? 'Tap toasted bread to pull it!'
          : 'Tap crispy egg to pull it!';
      return {
        targetId: `obj-grill-slot-${item.slotIndex}`,
        station: 'grill',
        instruction: label,
        urgent: true,
      };
    }
  }

  // 2. Legacy guard: if a chopping task ever exists from an older state, one tap finishes it.
  if (choppingTask) {
    return {
      targetId: 'obj-chop-block',
      station: 'board',
      instruction: 'Tap board to restock',
    };
  }

  // 3. Pick the most relevant waiting customer & unserved item (supports tapped ticket selection + 2-item combos!):
  const selectedCust =
    selectedCustomerUid !== null && selectedCustomerUid !== undefined
      ? waiting.find((c) => c.uid === selectedCustomerUid)
      : undefined;
  let targetCust = selectedCust || waiting[0];
  let targetDishId = getUnservedOrderItems(targetCust.order)[0]?.dishId || targetCust.order.dishId;
  let targetMods = getUnservedOrderItems(targetCust.order)[0]?.modifiers || targetCust.order.modifiers;

  if (!selectedCust && glass.hasGlass) {
    const glassKind = inferDrinkFromGlass(glass);
    let found = false;
    for (const c of waiting) {
      const exact = getUnservedOrderItems(c.order).find((it) => it.dishId === glassKind);
      if (exact) {
        targetCust = c;
        targetDishId = exact.dishId;
        targetMods = exact.modifiers;
        found = true;
        break;
      }
    }
    if (!found) {
      for (const c of waiting) {
        const anyDrink = getUnservedOrderItems(c.order).find((it) => isDrinkDish(it.dishId));
        if (anyDrink) {
          targetCust = c;
          targetDishId = anyDrink.dishId;
          targetMods = anyDrink.modifiers;
          break;
        }
      }
    }
  } else if (!selectedCust) {
    const activeBoard = boards[activeBoardIndex] || boards[0];
    if (activeBoard?.base) {
      for (const c of waiting) {
        const match = getUnservedOrderItems(c.order).find((it) =>
          boardMatchesDish(activeBoard, it.dishId)
        );
        if (match) {
          targetCust = c;
          targetDishId = match.dishId;
          targetMods = match.modifiers;
          break;
        }
      }
    }
  }

  const dishId = targetDishId;
  const mods = targetMods;

  // =========================================================================
  // DRINK ORDERS (Iced Milk Coffee, Kampot Iced Lime Tea & Sugarcane Juice)
  // =========================================================================
  if (dishId === 'sugarcane') {
    const wantNoIce = mods.includes('no_ice');
    if (glass.hasGlass && glass.drinkBase !== null && glass.drinkBase !== 'sugarcane') {
      return {
        targetId: 'obj-drink-trash',
        station: 'drinks',
        instruction: 'Wrong drink — tap Bin to clear',
        customerUid: targetCust.uid,
      };
    }
    if (glass.hasGlass && wantNoIce && glass.hasIce) {
      return {
        targetId: 'obj-drink-trash',
        station: 'drinks',
        instruction: 'No Ice order — tap Bin to clear',
        customerUid: targetCust.uid,
      };
    }
    if (!glass.hasGlass || glass.drinkBase !== 'sugarcane' || glass.espressoShots < 1) {
      return {
        targetId: 'obj-press-cane',
        station: 'drinks',
        instruction: 'Tap Cane Press to pour juice',
        customerUid: targetCust.uid,
      };
    }
    if (!wantNoIce && !glass.hasIce) {
      return {
        targetId: 'obj-ice-bucket',
        station: 'drinks',
        instruction: 'Tap Ice to add crushed ice',
        customerUid: targetCust.uid,
      };
    }
    return {
      targetId: `obj-customer-${targetCust.uid}`,
      station: 'counter',
      instruction: 'Tap guest to serve Sugarcane!',
      customerUid: targetCust.uid,
    };
  }

  if (dishId === 'coffee' || dishId === 'lime_tea') {
    const isTea = dishId === 'lime_tea';
    const wantNoIce = mods.includes('no_ice');
    const wantLight = mods.includes('light_sweet');
    const reqShots = !isTea && mods.includes('double_shot') ? 2 : 1;
    const reqLime = isTea ? (mods.includes('extra_lime') ? 2 : 1) : 0;
    const targetBand = isTea
      ? wantLight
        ? SYRUP_TARGET_LIGHT
        : SYRUP_TARGET_REGULAR
      : wantLight
      ? MILK_TARGET_LIGHT
      : MILK_TARGET_REGULAR;

    // If wrong drink base was poured into the glass, guide to dump it
    if (
      glass.hasGlass &&
      ((isTea && glass.drinkBase === 'coffee') ||
        (!isTea && (glass.drinkBase === 'tea' || glass.limeSqueezes > 0)))
    ) {
      return {
        targetId: 'obj-drink-trash',
        station: 'drinks',
        instruction: 'Wrong drink — tap Bin to clear',
        customerUid: targetCust.uid,
      };
    }

    if (glass.hasGlass && wantNoIce && glass.hasIce) {
      return {
        targetId: 'obj-drink-trash',
        station: 'drinks',
        instruction: 'No Ice order — tap Bin to clear',
        customerUid: targetCust.uid,
      };
    }

    // Step 1: Ensure kettle has at least 1 shot ready (avoid prompting re-brew while hot shots remain)
    if (glass.espressoShots < reqShots && brewer.shotsRemaining <= 0) {
      if (brewer.status === 'brewing') {
        return {
          targetId: 'obj-kettle',
          station: 'drinks',
          instruction: 'Kettle steeping — almost ready…',
          customerUid: targetCust.uid,
        };
      }
      return {
        targetId: 'obj-kettle',
        station: 'drinks',
        instruction: isTea ? 'Tap Kettle to steep red tea' : 'Tap Kettle to brew coffee',
        customerUid: targetCust.uid,
      };
    }

    // Step 2: Place tall glass
    if (!glass.hasGlass) {
      return {
        targetId: 'obj-glass-stack',
        station: 'drinks',
        instruction: 'Tap Glasses to set a glass',
        customerUid: targetCust.uid,
      };
    }

    // Step 3: Sweetness base (milk or palm syrup — one tap pours the exact amount)
    if (glass.milkPct < targetBand[0]) {
      return {
        targetId: 'obj-milk-pour',
        station: 'drinks',
        instruction: isTea ? 'Tap Syrup to pour' : 'Tap Milk to pour',
        customerUid: targetCust.uid,
      };
    }

    // Step 4: Crushed ice (unless No Ice)
    if (!wantNoIce && !glass.hasIce) {
      return {
        targetId: 'obj-ice-bucket',
        station: 'drinks',
        instruction: 'Tap Ice to add crushed ice',
        customerUid: targetCust.uid,
      };
    }

    // Step 5: Pour espresso or red tea (one tap pours full amount & auto-stirs)
    if (glass.espressoShots < reqShots) {
      return {
        targetId: isTea ? 'obj-pour-tea' : 'obj-pour-espresso',
        station: 'drinks',
        instruction: isTea ? 'Tap Red Tea to pour' : 'Tap Coffee to pour',
        customerUid: targetCust.uid,
      };
    }

    // Step 6: Squeeze fresh Kampot lime (Lime Tea only — one tap squeezes full amount)
    if (isTea && glass.limeSqueezes < reqLime) {
      return {
        targetId: 'obj-lime-basket',
        station: 'drinks',
        instruction: 'Tap Lime to squeeze',
        customerUid: targetCust.uid,
      };
    }

    // Step 7: Serve! (Drinks stir automatically on pour)
    return {
      targetId: `obj-serve-customer-${targetCust.uid}`,
      station: 'counter',
      instruction: isTea ? 'Tap guest to serve Lime Tea!' : 'Tap guest to serve Coffee!',
      customerUid: targetCust.uid,
    };
  }

  // =========================================================================
  // NUM PANG & ROYAL SPECIAL NUM PANG
  // =========================================================================
  if (dishId === 'num_pang' || dishId === 'num_pang_special') {
    const isSpecial = dishId === 'num_pang_special';
    const reqPork = isSpecial || mods.includes('double_pork') ? 2 : 1;
    const reqPickles = mods.includes('no_pickles')
      ? 0
      : mods.includes('extra_pickles')
      ? 2
      : 1;
    const reqHerbs = mods.includes('no_herbs') ? 0 : 1;
    const reqChili = mods.includes('no_chili') ? 0 : mods.includes('extra_spicy') ? 2 : 1;
    const reqEgg = isSpecial || mods.includes('add_egg');

    let boardIdx = boards.findIndex((b) => b.base === 'baguette');
    if (boardIdx === -1) {
      boardIdx = boards.findIndex((b) => b.base === null);
    }
    if (boardIdx === -1) boardIdx = activeBoardIndex;
    const board = boards[boardIdx];

    // Cozy Mode: crisp 4-tap flow — Bread → Pâté → Pork → [Egg if ordered] → Veggies (auto-slice, auto-grill, auto-glaze, auto-sauce, auto-wrap & auto-serve!)
    if (isCozy) {
      if (!board || board.base !== 'baguette') {
        return {
          targetId: 'obj-grill-baguette',
          station: 'grill',
          instruction: 'Tap Bread',
          customerUid: targetCust.uid,
        };
      }
      if (boardIdx !== activeBoardIndex) {
        return {
          targetId: `obj-board-${boardIdx}`,
          station: 'board',
          instruction: `Tap Board ${boardIdx + 1} to continue`,
          customerUid: targetCust.uid,
        };
      }
      if (board.pateSpread < 85) {
        return {
          targetId: 'obj-pan-pate',
          station: 'board',
          instruction: 'Tap Pâté',
          customerUid: targetCust.uid,
        };
      }
      if (board.porkSlices.length < reqPork) {
        return {
          targetId: 'obj-pork-tray',
          station: 'grill',
          instruction: 'Tap Pork',
          customerUid: targetCust.uid,
        };
      }
      if (reqEgg && !board.hasEgg) {
        const restingEgg = restingItems.find((r) => r.type === 'egg');
        if (restingEgg) {
          return {
            targetId: `obj-resting-${restingEgg.uid}`,
            station: 'grill',
            instruction: 'Tap egg on rack to add',
            customerUid: targetCust.uid,
          };
        }
        const fryingEgg = grillItems.find((g) => g.type === 'egg');
        if (!fryingEgg) {
          return {
            targetId: 'obj-egg-carton',
            station: 'grill',
            instruction: 'Tap Egg to fry on grill',
            customerUid: targetCust.uid,
          };
        }
        return {
          targetId: `obj-grill-slot-${fryingEgg.slotIndex}`,
          station: 'grill',
          instruction: 'Cooking to golden…',
          customerUid: targetCust.uid,
        };
      }
      const vegDone =
        (reqPickles === 0
          ? (board.counts.pickles || 0) === 0
          : (board.counts.pickles || 0) >= reqPickles) &&
        (reqHerbs === 0 ? (board.counts.herbs || 0) === 0 : (board.counts.herbs || 0) >= reqHerbs) &&
        (reqChili === 0 ? (board.counts.chili || 0) === 0 : (board.counts.chili || 0) >= reqChili);
      if (!vegDone && (reqPickles > 0 || reqHerbs > 0 || reqChili > 0)) {
        return {
          targetId: 'obj-pan-veggies',
          station: 'board',
          instruction: 'Tap Veggies',
          customerUid: targetCust.uid,
        };
      }
      // All 4 taps done — auto-sauce, auto-wrap, and auto-serve take over cleanly!
      return null;
    }

    // Need bread first (prefer toasting on grill!)
    if (!board || board.base !== 'baguette') {
      if (board && board.base !== null) {
        return {
          targetId: 'obj-board-trash',
          station: 'board',
          instruction: 'Wrong dish — tap Bin to clear',
          customerUid: targetCust.uid,
        };
      }
      const restingBread = restingItems.find((r) => r.type === 'baguette');
      if (restingBread) {
        return {
          targetId: `obj-resting-${restingBread.uid}`,
          station: 'grill',
          instruction: 'Tap bread on rack to plate it',
          customerUid: targetCust.uid,
        };
      }
      const grillingBread = grillItems.find((g) => g.type === 'baguette');
      if (!grillingBread) {
        return {
          targetId: 'obj-grill-baguette',
          station: 'grill',
          instruction: 'Tap Bread to toast on grill',
          customerUid: targetCust.uid,
        };
      }
      // Bread is toasting! While it toasts, let's get pork started on the grill!
      const porkOnGrillOrRack =
        grillItems.filter((g) => g.type === 'pork').length +
        restingItems.filter((r) => r.type === 'pork').length;
      if (porkOnGrillOrRack < reqPork) {
        return {
          targetId: 'obj-pork-tray',
          station: 'grill',
          instruction: 'Grill pork while bread toasts',
          customerUid: targetCust.uid,
        };
      }
      const unglazedPork = grillItems.find((g) => g.type === 'pork' && !g.glazed);
      if (unglazedPork) {
        return {
          targetId: 'obj-glaze-jar',
          station: 'grill',
          instruction: 'Tap Glaze to brush the pork',
          customerUid: targetCust.uid,
        };
      }
      return {
        targetId: `obj-grill-slot-${grillingBread.slotIndex}`,
        station: 'grill',
        instruction: 'Cooking to golden…',
        customerUid: targetCust.uid,
      };
    }

    // Select that board if there are 2 boards
    if (boardIdx !== activeBoardIndex) {
      return {
        targetId: `obj-board-${boardIdx}`,
        station: 'board',
        instruction: `Tap Board ${boardIdx + 1} to continue`,
        customerUid: targetCust.uid,
      };
    }

    // Slice baguette open
    if (!board.isSplit) {
      return {
        targetId: `obj-board-split-${boardIdx}`,
        station: 'board',
        instruction: 'Tap bread on board to slice',
        customerUid: targetCust.uid,
      };
    }

    // Spread pork liver pâté (one tap spreads 100%)
    if (board.pateSpread < 85) {
      return {
        targetId: 'obj-pan-pate',
        station: 'board',
        instruction: 'Tap Pâté to spread',
        customerUid: targetCust.uid,
      };
    }

    // Grilled pork slices
    const neededPork = reqPork - board.porkSlices.length;
    if (neededPork > 0) {
      const restingPork = restingItems.find((r) => r.type === 'pork');
      if (restingPork) {
        return {
          targetId: `obj-resting-${restingPork.uid}`,
          station: 'grill',
          instruction: 'Tap warm pork on rack to add',
          customerUid: targetCust.uid,
        };
      }
      const unglazedPork = grillItems.find((g) => g.type === 'pork' && !g.glazed);
      if (unglazedPork) {
        return {
          targetId: 'obj-glaze-jar',
          station: 'grill',
          instruction: 'Tap Glaze to brush the pork',
          customerUid: targetCust.uid,
        };
      }
      const porkOnGrill = grillItems.filter((g) => g.type === 'pork');
      if (porkOnGrill.length < neededPork) {
        return {
          targetId: 'obj-pork-tray',
          station: 'grill',
          instruction: 'Tap Pork to grill',
          customerUid: targetCust.uid,
        };
      }
      return {
        targetId: `obj-grill-slot-${porkOnGrill[0].slotIndex}`,
        station: 'grill',
        instruction: 'Cooking to golden…',
        customerUid: targetCust.uid,
      };
    }

    // Optional crispy egg
    if (reqEgg && !board.hasEgg) {
      const restingEgg = restingItems.find((r) => r.type === 'egg');
      if (restingEgg) {
        return {
          targetId: `obj-resting-${restingEgg.uid}`,
          station: 'grill',
          instruction: 'Tap egg on rack to add',
          customerUid: targetCust.uid,
        };
      }
      const fryingEgg = grillItems.find((g) => g.type === 'egg');
      if (!fryingEgg) {
        return {
          targetId: 'obj-egg-carton',
          station: 'grill',
          instruction: 'Tap Egg to fry on grill',
          customerUid: targetCust.uid,
        };
      }
      return {
        targetId: `obj-grill-slot-${fryingEgg.slotIndex}`,
        station: 'grill',
        instruction: 'Cooking to golden…',
        customerUid: targetCust.uid,
      };
    }

    // Pickles
    if (reqPickles === 0 && (board.counts.pickles || 0) > 0) {
      return panHintOrChop('pickles', bins, 'Tap Pickles to remove');
    }
    if ((board.counts.pickles || 0) < reqPickles) {
      return panHintOrChop('pickles', bins, 'Tap Pickles to add');
    }

    // Cucumber & Herbs
    if (reqHerbs === 0 && (board.counts.herbs || 0) > 0) {
      return panHintOrChop('herbs', bins, 'Tap Herbs to remove');
    }
    if ((board.counts.herbs || 0) < reqHerbs) {
      return panHintOrChop('herbs', bins, 'Tap Herbs to add greens');
    }

    // Chili
    if (reqChili === 0 && (board.counts.chili || 0) > 0) {
      return panHintOrChop('chili', bins, 'Tap Chili to remove');
    }
    if ((board.counts.chili || 0) < reqChili) {
      return panHintOrChop('chili', bins, 'Tap Chili to add');
    }

    // House sauce drizzle
    if (!board.sauceDrizzled && !board.isWrapped) {
      return {
        targetId: `obj-sauce-bottle-${boardIdx}`,
        station: 'board',
        instruction: 'Tap Sauce to drizzle',
        customerUid: targetCust.uid,
      };
    }

    // Kraft paper wrap
    if (!board.isWrapped) {
      return {
        targetId: `obj-wrap-paper-${boardIdx}`,
        station: 'board',
        instruction: 'Tap Wrap to fold Num Pang',
        customerUid: targetCust.uid,
      };
    }

    // Serve!
    return {
      targetId: `obj-serve-customer-${targetCust.uid}`,
      station: 'counter',
      instruction: 'Tap guest to serve Num Pang!',
      customerUid: targetCust.uid,
    };
  }

  // =========================================================================
  // KHMER NUM BANH CHOK (Fish Curry Rice Noodles)
  // =========================================================================
  if (dishId === 'num_banh_chok') {
    const reqVeg = mods.includes('extra_veg') ? 2 : 1;
    const reqGravy = mods.includes('extra_gravy') ? 2 : 1;
    const wantNoChili = mods.includes('no_chili');
    let boardIdx = boards.findIndex((b) => b.base === 'noodle_bowl');
    if (boardIdx === -1) boardIdx = boards.findIndex((b) => b.base === null);
    if (boardIdx === -1) boardIdx = activeBoardIndex;
    const board = boards[boardIdx];

    if (!board || board.base !== 'noodle_bowl') {
      if (board && board.base !== null) {
        return {
          targetId: 'obj-board-trash',
          station: 'board',
          instruction: 'Wrong dish — tap Bin to clear',
          customerUid: targetCust.uid,
        };
      }
      return {
        targetId: `obj-board-noodle-bowl-${boardIdx}`,
        station: 'board',
        instruction: 'Tap Noodle Bowl to set on board',
        customerUid: targetCust.uid,
      };
    }

    if (boardIdx !== activeBoardIndex) {
      return {
        targetId: `obj-board-${boardIdx}`,
        station: 'board',
        instruction: `Tap Board ${boardIdx + 1} to continue`,
        customerUid: targetCust.uid,
      };
    }

    if (wantNoChili && (board.counts.chili || 0) > 0) {
      return panHintOrChop('chili', bins, 'Tap Chili to remove');
    }

    if (!board.hasNoodles) {
      return {
        targetId: 'obj-nbc-noodles',
        station: 'board',
        instruction: 'Tap Noodles to add rice noodles',
        customerUid: targetCust.uid,
      };
    }

    if (board.noodleVegCount < reqVeg) {
      return {
        targetId: 'obj-nbc-veggies',
        station: 'board',
        instruction: 'Tap Veg & Herbs to add',
        customerUid: targetCust.uid,
      };
    }

    if (board.gravyLadles < reqGravy) {
      if (gravyPot.ladlesRemaining > 0) {
        return {
          targetId: 'obj-gravy-pot',
          station: 'board',
          instruction: 'Tap Gravy Pot to ladle',
          customerUid: targetCust.uid,
        };
      }
      if (gravyPot.status === 'simmering') {
        return {
          targetId: 'obj-gravy-pot',
          station: 'board',
          instruction: 'Gravy simmering — almost ready…',
          customerUid: targetCust.uid,
        };
      }
      return {
        targetId: 'obj-gravy-pot',
        station: 'board',
        instruction: 'Tap Gravy Pot to simmer curry',
        customerUid: targetCust.uid,
      };
    }

    return {
      targetId: `obj-serve-customer-${targetCust.uid}`,
      station: 'counter',
      instruction: 'Tap guest to serve Num Banh Chok!',
      customerUid: targetCust.uid,
    };
  }

  // =========================================================================
  // KAMPOT MANGO STICKY RICE
  // =========================================================================
  if (dishId === 'mango_rice') {
    const reqMango = mods.includes('extra_mango') ? 2 : 1;
    let boardIdx = boards.findIndex((b) => b.base === 'bowl');
    if (boardIdx === -1) boardIdx = boards.findIndex((b) => b.base === null);
    if (boardIdx === -1) boardIdx = activeBoardIndex;
    const board = boards[boardIdx];

    if (!board || board.base !== 'bowl') {
      if (board && board.base !== null) {
        return {
          targetId: 'obj-board-trash',
          station: 'board',
          instruction: 'Wrong dish — tap Bin to clear',
          customerUid: targetCust.uid,
        };
      }
      return {
        targetId: `obj-board-bowl-${boardIdx}`,
        station: 'board',
        instruction: 'Tap Leaf Bowl to set on board',
        customerUid: targetCust.uid,
      };
    }

    if (!board.hasRice) {
      if (steamer.portionsRemaining > 0) {
        return {
          targetId: 'obj-steamer-scoop',
          station: 'drinks',
          instruction: 'Tap Steamer to scoop rice',
          customerUid: targetCust.uid,
        };
      }
      if (steamer.status === 'steaming') {
        return {
          targetId: 'obj-steamer',
          station: 'drinks',
          instruction: 'Rice steaming — almost ready…',
          customerUid: targetCust.uid,
        };
      }
      return {
        targetId: 'obj-steamer',
        station: 'drinks',
        instruction: 'Tap Steamer to steam rice',
        customerUid: targetCust.uid,
      };
    }

    if ((board.counts.mango || 0) < reqMango) {
      return panHintOrChop('mango', bins, 'Tap Mango to add');
    }

    if (!board.coconutDrizzled) {
      return {
        targetId: `obj-coconut-pitcher-${boardIdx}`,
        station: 'board',
        instruction: 'Tap Coconut to drizzle cream',
        customerUid: targetCust.uid,
      };
    }

    return {
      targetId: `obj-serve-customer-${targetCust.uid}`,
      station: 'counter',
      instruction: 'Tap guest to serve Mango Rice!',
      customerUid: targetCust.uid,
    };
  }

  // =========================================================================
  // BAI SACH CHROUK (Grilled Pork & Egg Rice)
  // =========================================================================
  const reqPork = mods.includes('double_pork') ? 2 : 1;
  const reqPickles = mods.includes('no_pickles')
    ? 0
    : mods.includes('extra_pickles')
    ? 2
    : 1;
  const reqHerbs = mods.includes('no_herbs') ? 0 : 1;
  const reqChili = mods.includes('no_chili') ? 0 : mods.includes('extra_spicy') ? 2 : 1;

  let boardIdx = boards.findIndex((b) => b.base === 'plate');
  if (boardIdx === -1) boardIdx = boards.findIndex((b) => b.base === null);
  if (boardIdx === -1) boardIdx = activeBoardIndex;
  const board = boards[boardIdx];

  if (!board || board.base !== 'plate') {
    if (board && board.base !== null) {
      return {
        targetId: 'obj-board-trash',
        station: 'board',
        instruction: 'Wrong dish — tap Bin to clear',
        customerUid: targetCust.uid,
      };
    }
    return {
      targetId: `obj-board-plate-${boardIdx}`,
      station: 'board',
      instruction: 'Tap Rice Plate to set on board',
      customerUid: targetCust.uid,
    };
  }

  if (!board.hasRice) {
    if (steamer.portionsRemaining > 0) {
      return {
        targetId: 'obj-steamer-scoop',
        station: 'drinks',
        instruction: 'Tap Steamer to scoop rice',
        customerUid: targetCust.uid,
      };
    }
    if (steamer.status === 'steaming') {
      return {
        targetId: 'obj-steamer',
        station: 'drinks',
        instruction: 'Rice steaming — almost ready…',
        customerUid: targetCust.uid,
      };
    }
    return {
      targetId: 'obj-steamer',
      station: 'drinks',
      instruction: 'Tap Steamer to steam rice',
      customerUid: targetCust.uid,
    };
  }

  const neededPork = reqPork - board.porkSlices.length;
  if (neededPork > 0) {
    const restingPork = restingItems.find((r) => r.type === 'pork');
    if (restingPork) {
      return {
        targetId: `obj-resting-${restingPork.uid}`,
        station: 'grill',
        instruction: 'Tap warm pork on rack to add',
        customerUid: targetCust.uid,
      };
    }
    if (!isCozy) {
      const unglazedPork = grillItems.find((g) => g.type === 'pork' && !g.glazed);
      if (unglazedPork) {
        return {
          targetId: 'obj-glaze-jar',
          station: 'grill',
          instruction: 'Tap Glaze to brush the pork',
          customerUid: targetCust.uid,
        };
      }
    }
    const porkOnGrill = grillItems.filter((g) => g.type === 'pork');
    if (porkOnGrill.length < neededPork) {
      return {
        targetId: 'obj-pork-tray',
        station: 'grill',
        instruction: 'Tap Pork to grill',
        customerUid: targetCust.uid,
      };
    }
    // While pork sears, start egg if needed!
    if (!board.hasEgg && !grillItems.some((g) => g.type === 'egg') && !restingItems.some((r) => r.type === 'egg')) {
      return {
        targetId: 'obj-egg-carton',
        station: 'grill',
        instruction: 'Tap Egg to fry beside pork',
        customerUid: targetCust.uid,
      };
    }
    return {
      targetId: `obj-grill-slot-${porkOnGrill[0].slotIndex}`,
      station: 'grill',
      instruction: 'Cooking to golden…',
      customerUid: targetCust.uid,
    };
  }

  if (!board.hasEgg) {
    const restingEgg = restingItems.find((r) => r.type === 'egg');
    if (restingEgg) {
      return {
        targetId: `obj-resting-${restingEgg.uid}`,
        station: 'grill',
        instruction: 'Tap egg on rack to add',
        customerUid: targetCust.uid,
      };
    }
    const fryingEgg = grillItems.find((g) => g.type === 'egg');
    if (!fryingEgg) {
      return {
        targetId: 'obj-egg-carton',
        station: 'grill',
        instruction: 'Tap Egg to fry on grill',
        customerUid: targetCust.uid,
      };
    }
    return {
      targetId: `obj-grill-slot-${fryingEgg.slotIndex}`,
      station: 'grill',
      instruction: 'Cooking to golden…',
      customerUid: targetCust.uid,
    };
  }

  if (isCozy) {
    const vegDone =
      (reqPickles === 0
        ? (board.counts.pickles || 0) === 0
        : (board.counts.pickles || 0) >= reqPickles) &&
      (reqHerbs === 0 ? (board.counts.herbs || 0) === 0 : (board.counts.herbs || 0) >= reqHerbs) &&
      (reqChili === 0 ? (board.counts.chili || 0) === 0 : (board.counts.chili || 0) >= reqChili);
    if (!vegDone && (reqPickles > 0 || reqHerbs > 0 || reqChili > 0)) {
      return {
        targetId: 'obj-pan-veggies',
        station: 'board',
        instruction: 'Tap Veggies',
        customerUid: targetCust.uid,
      };
    }
  } else {
    if (reqPickles === 0 && (board.counts.pickles || 0) > 0) {
      return panHintOrChop('pickles', bins, 'Tap Pickles to remove');
    }
    if ((board.counts.pickles || 0) < reqPickles) {
      return panHintOrChop('pickles', bins, 'Tap Pickles to add');
    }
    if (reqHerbs === 0 && (board.counts.herbs || 0) > 0) {
      return panHintOrChop('herbs', bins, 'Tap Herbs to remove');
    }
    if ((board.counts.herbs || 0) < reqHerbs) {
      return panHintOrChop('herbs', bins, 'Tap Herbs to add greens');
    }
    if (reqChili === 0 && (board.counts.chili || 0) > 0) {
      return panHintOrChop('chili', bins, 'Tap Chili to remove');
    }
    if ((board.counts.chili || 0) < reqChili) {
      return panHintOrChop('chili', bins, 'Tap Chili to add');
    }
  }
  if (!board.sauceDrizzled) {
    return {
      targetId: `obj-sauce-bottle-${boardIdx}`,
      station: 'board',
      instruction: 'Tap Sauce to drizzle',
      customerUid: targetCust.uid,
    };
  }

  return {
    targetId: `obj-serve-customer-${targetCust.uid}`,
    station: 'counter',
    instruction: 'Tap guest to serve Pork Rice!',
    customerUid: targetCust.uid,
  };
}
