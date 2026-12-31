/**
 * Percentage hotspot rectangles aligned pixel-for-pixel against the single
 * continuous 1440x560 painted teak counter (src/assets/images/counter_continuous.webp).
 *
 * Horizontal station spans (each fits cleanly inside a 50% mobile pan window):
 *  - Grill:  x =  0.8% .. 49.4%  (mobile window:  0.0% ..  50.0%)
 *  - Board:  x = 34.6% .. 73.5%  (mobile window: 29.0% ..  79.0%)
 *  - Drinks: x = 54.0% .. 99.4%  (mobile window: 50.0% .. 100.0%)
 */
export interface HotspotRect {
  left: string;
  top: string;
  width: string;
  height: string;
}

export const GRILL_HOTSPOTS = {
  porkTray: { left: '0.8%', top: '11.2%', width: '14.4%', height: '26.2%' },
  glazePot: { left: '15.1%', top: '3.5%', width: '9.0%', height: '22.2%' },
  eggBowl: { left: '14.6%', top: '26.0%', width: '7.9%', height: '12.2%' },
  breadBasket: { left: '24.1%', top: '1.4%', width: '17.6%', height: '23.8%' },
  bambooFan: { left: '41.2%', top: '3.5%', width: '8.2%', height: '15.2%' },
  brazierGrate: { left: '0.8%', top: '40.5%', width: '19.2%', height: '25.0%' },
  skillet: { left: '20.0%', top: '41.2%', width: '14.0%', height: '29.8%' },
  restingRack: { left: '1.0%', top: '71.5%', width: '25.4%', height: '21.6%' },
  scrapBin: { left: '26.9%', top: '75.5%', width: '7.0%', height: '13.5%' },
} as const satisfies Record<string, HotspotRect>;

export const BOARD_HOTSPOTS = {
  panPate: { left: '34.8%', top: '24.8%', width: '7.1%', height: '18.6%' },
  panPickles: { left: '42.1%', top: '24.8%', width: '6.8%', height: '18.6%' },
  panHerbs: { left: '49.1%', top: '24.8%', width: '6.8%', height: '18.6%' },
  panChili: { left: '56.1%', top: '24.8%', width: '6.8%', height: '18.6%' },
  panMango: { left: '63.1%', top: '24.8%', width: '7.3%', height: '18.6%' },
  cuttingBoard: { left: '40.9%', top: '50.5%', width: '22.1%', height: '30.2%' },
  sauceBottle: { left: '34.7%', top: '43.4%', width: '5.8%', height: '18.2%' },
  coconutPitcher: { left: '34.6%', top: '61.8%', width: '5.8%', height: '12.2%' },
  scrapBin: { left: '63.8%', top: '47.4%', width: '5.6%', height: '11.2%' },
  kraftPaper: { left: '63.1%', top: '60.0%', width: '10.4%', height: '23.0%' },
  gravyPot: { left: '47.4%', top: '0.8%', width: '11.2%', height: '22.8%' },
  noodlesBasket: { left: '41.0%', top: '81.6%', width: '10.4%', height: '17.0%' },
  veggiesTray: { left: '52.4%', top: '81.6%', width: '11.0%', height: '17.0%' },
} as const satisfies Record<string, HotspotRect>;

export const DRINKS_HOTSPOTS = {
  pourControls: { left: '59.0%', top: '1.8%', width: '11.8%', height: '22.0%' },
  kettle: { left: '71.2%', top: '11.0%', width: '15.2%', height: '23.4%' },
  steamer: { left: '85.8%', top: '14.5%', width: '13.4%', height: '24.6%' },
  serviceBell: { left: '90.6%', top: '2.5%', width: '6.8%', height: '11.8%' },
  glassStack: { left: '72.0%', top: '34.8%', width: '9.8%', height: '13.4%' },
  milkTin: { left: '82.1%', top: '35.8%', width: '5.5%', height: '12.5%' },
  iceBucket: { left: '73.8%', top: '48.2%', width: '10.4%', height: '20.2%' },
  coasterGlass: { left: '74.0%', top: '68.6%', width: '15.0%', height: '25.2%' },
  limeBasket: { left: '87.6%', top: '39.8%', width: '11.8%', height: '20.6%' },
  barSpoon: { left: '89.4%', top: '59.2%', width: '9.8%', height: '21.6%' },
  rinseBin: { left: '92.4%', top: '77.8%', width: '6.5%', height: '12.8%' },
} as const satisfies Record<string, HotspotRect>;
