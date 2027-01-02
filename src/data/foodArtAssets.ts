import dishBaguetteTight from '../assets/images/glossy/dish_baguette_tight.webp';
import dishBaisach from '../assets/images/glossy/dish_baisach.webp';
import dishCoffee from '../assets/images/glossy/dish_coffee.webp';
import dishEggSkillet from '../assets/images/glossy/dish_egg_skillet.webp';
import dishLimeTea from '../assets/images/glossy/dish_lime_tea.webp';
import dishMangoRice from '../assets/images/glossy/dish_mango_rice.webp';
import dishNumBanhChok from '../assets/images/glossy/dish_num_banh_chok.webp';
import dishNumpangOpen from '../assets/images/glossy/dish_numpang_open.webp';
import dishNumpangWrapped from '../assets/images/glossy/dish_numpang_wrapped.webp';
import foodPorkGrillTight from '../assets/images/glossy/food_pork_grill_tight.webp';
import foodPorkRawTight from '../assets/images/glossy/food_pork_raw_tight.webp';
import propBreadBasket from '../assets/images/glossy/prop_bread_basket.webp';
import propCharcoalGrill from '../assets/images/glossy/prop_charcoal_grill.webp';
import propCoffeePot from '../assets/images/glossy/prop_coffee_pot.webp';
import propCuttingBoard from '../assets/images/glossy/prop_cutting_board.webp';
import propEmptyGlass from '../assets/images/glossy/prop_empty_glass.webp';
import propGlassesRow from '../assets/images/glossy/prop_glasses_row.webp';
import propGrillPork from '../assets/images/glossy/prop_grill_pork.webp';
import propIceBucket from '../assets/images/glossy/prop_ice_bucket.webp';
import propMilkCan from '../assets/images/glossy/prop_milk_can.webp';
import propPateBowl from '../assets/images/glossy/prop_pate_bowl.webp';
import propRattanCoaster from '../assets/images/glossy/prop_rattan_coaster.webp';
import propVeggieTray from '../assets/images/glossy/prop_veggie_tray.webp';
import streetBackdrop from '../assets/images/glossy/street_backdrop.webp';
import woodWorktop from '../assets/images/glossy/wood_worktop.webp';

// Secondary vessel assets for Day 2-4 sub-steps
import foodMangoBowl from '../assets/images/food_mango_bowl.webp';
import foodNbcNoodlesBasket from '../assets/images/food_nbc_noodles_basket.webp';
import foodNbcVeggiesTray from '../assets/images/food_nbc_veggies_tray.webp';
import foodNoodleBowlEmpty from '../assets/images/food_noodle_bowl_empty.webp';
import foodRicePlate from '../assets/images/food_rice_plate.webp';
import propGravyPot from '../assets/images/prop_gravy_pot.webp';
import propPourCoffee from '../assets/images/prop_pour_coffee.webp';
import propPourTea from '../assets/images/prop_pour_tea.webp';

/**
 * Unified bright glossy 2.5D hand-painted transparent WebP food, equipment, prop, and backdrop set.
 */
export const GLOSSY_ASSETS = {
  streetBackdrop,
  woodWorktop,
  cuttingBoard: propCuttingBoard,
  charcoalGrill: propCharcoalGrill,
  rattanCoaster: propRattanCoaster,
  emptyGlass: propEmptyGlass,
  breadBasket: propBreadBasket,
  pateBowl: propPateBowl,
  grillPork: propGrillPork,
  veggieTray: propVeggieTray,
  glassesRow: propGlassesRow,
  milkCan: propMilkCan,
  iceBucket: propIceBucket,
  coffeePot: propCoffeePot,
  dishNumpangOpen,
  dishNumpangWrapped,
  dishCoffee,
  dishLimeTea,
  dishNumBanhChok,
  dishMangoRice,
  dishBaisach,
  dishEggSkillet,
} as const;

export const FOOD_ART = {
  porkRaw: foodPorkRawTight,
  porkGrill: foodPorkGrillTight,
  baguetteWhole: dishBaguetteTight,
  eggSkillet: dishEggSkillet,
  numpangOpen: dishNumpangOpen,
  numpangWrapped: dishNumpangWrapped,
  mangoBowl: foodMangoBowl,
  mangoFinished: dishMangoRice,
  noodleBowlEmpty: foodNoodleBowlEmpty,
  nbcNoodlesBasket: foodNbcNoodlesBasket,
  nbcVeggiesTray: foodNbcVeggiesTray,
  numBanhChokFinished: dishNumBanhChok,
  gravyPot: propGravyPot,
  ricePlate: foodRicePlate,
  baisachFinished: dishBaisach,
  drinkCoffee: dishCoffee,
  drinkTea: dishLimeTea,
  glassEmpty: propEmptyGlass,
  pourCoffee: propPourCoffee,
  pourTea: propPourTea,
  // Direct glossy kitchen props & equipment surfaces
  cuttingBoard: propCuttingBoard,
  charcoalGrill: propCharcoalGrill,
  rattanCoaster: propRattanCoaster,
  emptyGlass: propEmptyGlass,
  breadBasket: propBreadBasket,
  pateBowl: propPateBowl,
  grillPork: propGrillPork,
  veggieTray: propVeggieTray,
  glassesRow: propGlassesRow,
  milkCan: propMilkCan,
  iceBucket: propIceBucket,
  coffeePot: propCoffeePot,
} as const;

export const ALL_FOOD_ART_URLS: string[] = [
  ...Object.values(GLOSSY_ASSETS),
  ...Object.values(FOOD_ART),
];
