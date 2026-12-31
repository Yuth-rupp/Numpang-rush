import foodBaguetteWhole from '../assets/images/food_baguette_whole.webp';
import foodBaisachFinished from '../assets/images/food_baisach_finished.webp';
import foodDrinkCoffee from '../assets/images/food_drink_coffee.webp';
import foodDrinkTea from '../assets/images/food_drink_tea.webp';
import foodEggSkillet from '../assets/images/food_egg_skillet.webp';
import foodGlassEmpty from '../assets/images/food_glass_empty.webp';
import foodMangoBowl from '../assets/images/food_mango_bowl.webp';
import foodMangoFinished from '../assets/images/food_mango_finished.webp';
import foodNbcNoodlesBasket from '../assets/images/food_nbc_noodles_basket.webp';
import foodNbcVeggiesTray from '../assets/images/food_nbc_veggies_tray.webp';
import foodNoodleBowlEmpty from '../assets/images/food_noodle_bowl_empty.webp';
import foodNumBanhChokFinished from '../assets/images/food_num_banh_chok_finished.webp';
import foodNumpangOpen from '../assets/images/food_numpang_open.webp';
import foodNumpangWrapped from '../assets/images/food_numpang_wrapped.webp';
import foodPorkGrill from '../assets/images/food_pork_grill.webp';
import foodPorkRaw from '../assets/images/food_pork_raw.webp';
import foodRicePlate from '../assets/images/food_rice_plate.webp';
import propGravyPot from '../assets/images/prop_gravy_pot.webp';
import propPourCoffee from '../assets/images/prop_pour_coffee.webp';
import propPourTea from '../assets/images/prop_pour_tea.webp';

/**
 * Hand-painted transparent WebP food and tabletop vessel assets matching title_cart_hero
 * (35-degree downward camera, upper-left warm golden-hour lantern light).
 */
export const FOOD_ART = {
  porkRaw: foodPorkRaw,
  porkGrill: foodPorkGrill,
  baguetteWhole: foodBaguetteWhole,
  eggSkillet: foodEggSkillet,
  numpangOpen: foodNumpangOpen,
  numpangWrapped: foodNumpangWrapped,
  mangoBowl: foodMangoBowl,
  mangoFinished: foodMangoFinished,
  noodleBowlEmpty: foodNoodleBowlEmpty,
  nbcNoodlesBasket: foodNbcNoodlesBasket,
  nbcVeggiesTray: foodNbcVeggiesTray,
  numBanhChokFinished: foodNumBanhChokFinished,
  gravyPot: propGravyPot,
  ricePlate: foodRicePlate,
  baisachFinished: foodBaisachFinished,
  drinkCoffee: foodDrinkCoffee,
  drinkTea: foodDrinkTea,
  glassEmpty: foodGlassEmpty,
  pourCoffee: propPourCoffee,
  pourTea: propPourTea,
} as const;

export const ALL_FOOD_ART_URLS: string[] = Object.values(FOOD_ART);
