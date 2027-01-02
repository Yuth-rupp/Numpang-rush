import type { LanguageCode } from '../types/game';

export interface UiStrings {
  // Top HUD & Navigation
  dayLabel: (day: number) => string;
  servedLabel: (served: number, target: number) => string;
  streakLabel: (count: number) => string;
  muteSound: string;
  unmuteSound: string;
  pauseTitle: string;
  homeBtnTitle: string;
  tabGrill: string;
  tabBoard: string;
  tabDrinks: string;

  // Day Goal & Star Targets HUD
  shiftGoalHeading: (day: number) => string;
  ordersGoalLine: (served: number, target: number) => string;
  shiftProfitLine: (coins: number) => string;
  star1Target: string;
  star2Target: (coins: number) => string;
  star3Target: (coins: number) => string;
  starGoalTooltip: string;

  // Title Screen
  startCooking: string;
  continueShift: string;
  startDay: (day: number) => string;
  modeChef: string;
  modeCozy: string;
  howToPlay: string;
  codex: string;
  shop: string;
  badges: string;
  soundOn: string;
  soundMuted: string;
  languageName: string;

  // How to Play (3 Picture Steps)
  howToPlayTitle: string;
  howToPlaySub: string;
  howToSteps: Array<{
    title: string;
    body: string;
  }>;
  gotItCook: string;

  // New Dish Intro
  newRecipe: string;

  // Pause & Settings
  kitchenPaused: string;
  pauseSub: (day: number) => string;
  resumeShift: string;
  recipeCodex: string;
  cartShop: string;
  nextStepHints: string;
  servicePace: string;
  kitchenSound: string;
  musicLabel: string;
  streetAmbience: string;
  trackMorning: string;
  trackGolden: string;
  trackNight: string;
  languageSetting: string;
  hotspotDebug: string;
  onLabel: string;
  offLabel: string;
  muteBtn: string;
  unmuteBtn: string;
  titleScreenBtn: string;
  resetSaveBtn: string;
  confirmResetPrompt: string;
  yesResetBtn: string;
  cancelBtn: string;
  keysLabel: string;

  // Day-End Receipt
  shiftReceiptTitle: (day: number) => string;
  ordersServedRow: string;
  foodDrinksRow: string;
  craftTipsRow: string;
  streakBonusRow: string;
  tossedWasteRow: string;
  netProfitRow: string;
  newBestTag: string;
  bestMomentLabel: string;
  copyBtn: string;

  // Shop, Codex & Badges
  shopTitle: string;
  shopSub: string;
  installedOnCart: string;
  buyLabel: (cost: number) => string;
  recipesTab: (count: number, total?: number) => string;
  regularsTab: string;
  badgesTitle: string;
  badgesEarned: (earned: number, total: number) => string;
  shopTabGear: string;
  shopTabIngredients: string;
  shopTabService: string;
  shopAffordAria: string;
  caneLabel: string;
  toastRackLabel: string;
  heatLampBadge: string;
  tipJarLabel: string;
  masteryLabel: (stars: number) => string;
  masteryNextLabel: (serves: number, nextAt: number) => string;
  masteryMaxLabel: string;
  masteryBonusLabel: (bonus: number) => string;
  vloggerBadge: string;
  vloggerBonusTag: string;
  monsoonShort: string;
  monsoonBanner: string;
  goalsTitle: string;
  claimChestBtn: (coins: number) => string;
  claimedLabel: string;
  endlessBtn: string;
  endlessTitle: string;
  endlessLockedHint: string;
  endlessEndBtn: string;
  endlessHudChip: string;
  districtStarsReq: (stars: number) => string;
  festivalFinaleTag: string;
  ledgerEndlessBest: string;
  ledgerEndlessStreak: string;

  // Phase 7: Main Menu, 3-Slot Saves & Settings
  menuContinue: string;
  menuNewGame: string;
  menuLoadGame: string;
  menuSettings: string;
  slotLabel: (id: number) => string;
  slotMeta: (id: number, level: number, stars: number, coins: number) => string;
  continueMeta: (
    cartName: string,
    district: string,
    level: number,
    stars: number,
    coins: number
  ) => string;
  activeSlotBadge: string;
  newGameTitle: string;
  newGameSub: string;
  cartNameLabel: string;
  cartNamePlaceholder: string;
  pickSlotLabel: string;
  overwriteWarn: (name: string) => string;
  startNewCartBtn: string;
  overwriteStartBtn: string;
  emptySlotTag: string;
  savesTitle: string;
  savesSub: string;
  loadPlayBtn: string;
  renameBtn: string;
  saveNameBtn: string;
  deleteBtn: string;
  confirmDeleteBtn: string;
  emptySlotCta: string;
  lastSavedLabel: string;
  backupTitle: string;
  copyCodeBtn: string;
  copyCodeSuccess: string;
  copyCodeFallback: string;
  importPlaceholder: string;
  importBtn: string;
  importTargetLabel: string;
  importSuccess: (slotId: number) => string;
  manualSaveBtn: string;
  switchLoadSlotBtn: string;
  savedChipLabel: string;
  manualSavedToast: string;
  settingsTitle: string;
  settingsSub: string;
  sectionAudio: string;
  sectionGameplay: string;
  sectionSavesHelp: string;
  masterMuteLabel: string;
  showHintBtnLabel: string;
  reducedMotionLabel: string;
  reducedMotionHint: string;
  manageSavesBtn: string;
  switchSlotShort: string;

  // Counter & Station Controls
  serveBtn: string;
  serveAnywayBtn: string;
  confirmServeAnywayBtn: string;
  missingPrefix: string;
  missingServeToast: (missing: string) => string;
  orderDetailsAria: (name: string) => string;
  serveToName: (name: string) => string;
  serveCheckMissing: (name: string) => string;
  undoBtn: string;
  tapToSlice: string;
  tapToChop: (name: string) => string;
  breadLabel: string;
  leafBowlLabel: string;
  ricePlateLabel: string;
  sauceLabel: string;
  saucedLabel: string;
  coconutLabel: string;
  creamedLabel: string;
  binLabel: string;
  wrapLabel: string;
  brewLabel: string;
  stillBrewing: string;
  stillSteaming: string;
  kettleStillHot: (shots: number) => string;
  kettleColdConfirm: string;
  steamerStillHot: (portions: number) => string;
  steamerColdConfirm: string;
  coldTapAgain: string;
  hotShotsLabel: (left: number, max: number) => string;
  coldShotsLabel: (left: number, max: number) => string;
  coffeeLabel: string;
  redTeaLabel: string;
  steamLabel: string;
  scoopLabel: (left: number) => string;
  coldScoopLabel: (left: number) => string;
  bellLabel: string;
  glassLabel: string;
  setGlassLabel: string;
  milkLabel: string;
  syrupLabel: string;
  iceLabel: string;
  limeLabel: string;
  stirLabel: string;
  blendedLabel: string;
  porkLabel: string;
  glazeLabel: string;
  fanLabel: string;
  eggLabel: string;
  chopLabel: string;
  noodleBowlLabel: string;
  noodlesLabel: string;
  veggiesLabel: string;
  gravyPotLabel: string;
  simmerLabel: string;
  stillSimmering: string;
  gravyStillHot: (ladles: number) => string;
  gravyColdConfirm: string;
  ladleLabel: (left: number) => string;
  coldLadleLabel: (left: number) => string;
  flawlessCraft: string;
  dailySpecialLabel: string;
  dailySpecialShort: string;
  rushHourBanner: string;
  rushHourShort: string;
  comboSetBadge: string;
  deliveryBadge: string;
  itemsSoldRow: string;
  bestSellerRow: string;
  comboBonusRow: string;
  specialBonusRow: string;
  deliveryBonusRow: string;
  dailyGoalRow: string;
  goalMetTag: string;
  comboItemDoneToast: (dish: string) => string;
  comboCompleteTag: string;
  friendshipTitles: [string, string, string, string, string];
  friendBadgeShort: (level: number) => string;
  friendTipLabel: (tip: number) => string;
  nextFriendLabel: (remaining: number) => string;
  maxFriendLabel: string;
  festivalBanner: string;
  festivalShort: string;
  festivalBadge: string;
  festivalBonusRow: string;
  helperLabel: string;
  helperRestockToast: (item: string, count: number) => string;
  rotateTitle: string;
  rotateBody: string;
  dailyRewardRow: string;
  tutorialSkip: string;
  tutorialReplay: string;
  tutorialDone: string;
  tutorialStepLabel: (step: number, total: number) => string;
  selectOrderAria: (name: string) => string;
  orderStepsTitle: string;
  freshCutBuffToast: (item: string) => string;
  freshCutBonusRow: string;
  dailySpecialInfoToast: (dish: string, bonus: number) => string;
  dailySpecialBtnLabel: string;
  statsTab: string;
  ledgerTitle: string;
  ledgerSub: string;
  ledgerDaysCompleted: string;
  ledgerCurrentDay: string;
  ledgerDishesServed: string;
  ledgerPerfects: string;
  ledgerBestProfit: string;
  ledgerWallet: string;
  ledgerBestStreak: string;
  ledgerFreshCutBatches: string;
  ledgerUpgrades: string;
  ledgerBadges: string;
  ledgerAccuracy: (pct: number) => string;
  groupGrill: string;
  groupToppings: string;
  groupDrinks: string;
  pateShort: string;
  picklesShort: string;
  herbsShort: string;
  chiliShort: string;
  mangoShort: string;
  cozyVeggiesShort: string;
  hintBtnAria: string;
  tutorialChefNowBanner: string;
  noPicklesShort: string;
  noHerbsShort: string;
  noChiliShort: string;
  removedToppingToast: (item: string) => string;
  burnWarnBadge: string;
  burntTossBadge: string;
  burntTossToast: string;
  burnWarnToast: string;
  guestLeftToast: (name: string) => string;
  missedGuestsRow: string;
  tryAgainBtn: string;
  soCloseHeadline: string;
  oneStarGoalLine: (coins: number) => string;
  extraPatienceLabel: string;
  extraPatienceHint: string;
  mapBtn: string;
  mapTitle: string;
  mapSub: string;
  mapPlayLevel: (level: number) => string;
  mapLockedHint: string;
  mapProgressLabel: (unlocked: number, total: number, stars: number) => string;
  nextLevelBtn: (level: number) => string;
  retryBtn: string;
  feverBanner: string;
  feverShort: string;
  feverMeterLabel: string;
  quickComboBadge: (count: number) => string;
  feverRowLabel: string;
  quickBestRowLabel: string;
  starMilestoneBanner: (stars: 1 | 2 | 3) => string;
  nextStarHint: (needed: number, nextStars: 2 | 3) => string;
  shopReadyTag: string;
  shopUpgradeNudge: string;
  upgradeYourCartBadge: string;
  mapCookBtn: string;
  mapGoalsProgress: (done: number, total: number) => string;
  monsoonPillShort: string;
  patienceUrgentAria: string;
}

const EN: UiStrings = {
  dayLabel: (day) => `Day ${day}`,
  servedLabel: (served, target) => `${served}/${target} served`,
  streakLabel: (count) => `${count}× streak`,
  muteSound: 'Mute sound',
  unmuteSound: 'Unmute sound',
  pauseTitle: 'Pause & Settings',
  homeBtnTitle: 'Home Screen',
  tabGrill: 'Grill',
  tabBoard: 'Board',
  tabDrinks: 'Drinks',

  shiftGoalHeading: (day) => `Day ${day} Goal & Stars`,
  ordersGoalLine: (served, target) => `Orders: ${served} / ${target}`,
  shiftProfitLine: (coins) => `Shift profit: ${coins}¢`,
  star1Target: '1★ Finish shift',
  star2Target: (coins) => `2★ ${coins}¢ profit`,
  star3Target: (coins) => `3★ ${coins}¢ profit`,
  starGoalTooltip: 'View day goal and star targets',

  startCooking: 'Start Cooking',
  continueShift: 'Continue Shift',
  startDay: (day) => `Start Day ${day}`,
  modeChef: 'Street Rush',
  modeCozy: 'Cozy',
  howToPlay: 'How to Play',
  codex: 'Codex',
  shop: 'Shop',
  badges: 'Badges',
  soundOn: 'Sound',
  soundMuted: 'Muted',
  languageName: 'EN / ខ្មែរ',

  howToPlayTitle: 'How to Play',
  howToPlaySub: 'Three quick steps behind your Phnom Penh street cart',
  howToSteps: [
    {
      title: '1. Check the Ticket',
      body: 'Check the big food icons on each ticket — green ticks show wanted toppings, red X skips them.',
    },
    {
      title: '2. Quick Tap Cooking',
      body: 'In Street Rush, tap Pickles, Herbs, or Chili to add — tap again to remove. In Cozy, one Veggies tap matches the ticket automatically.',
    },
    {
      title: '3. Tap to Serve',
      body: 'Tap any finished dish or drink to auto-serve the longest-waiting matching guest, or tap the guest directly.',
    },
  ],
  gotItCook: "Got it, let's cook!",

  newRecipe: 'New Recipe',

  kitchenPaused: 'Kitchen Paused',
  pauseSub: (day) => `Day ${day} · Phnom Penh Street Cart`,
  resumeShift: 'Resume Shift',
  recipeCodex: 'Recipe Codex',
  cartShop: 'Cart Shop',
  nextStepHints: 'Next-Step Hints',
  servicePace: 'Service Pace',
  kitchenSound: 'Effects',
  musicLabel: 'Music',
  streetAmbience: 'Street Ambience',
  trackMorning: 'Morning Prep',
  trackGolden: 'Golden Hour',
  trackNight: 'Night Market',
  languageSetting: 'Language / ភាសា',
  hotspotDebug: 'Hotspot Outlines (Debug)',
  onLabel: 'ON',
  offLabel: 'OFF',
  muteBtn: 'Mute',
  unmuteBtn: 'Unmute',
  titleScreenBtn: 'Home Screen',
  resetSaveBtn: 'Reset Save',
  confirmResetPrompt: 'Reset all progress?',
  yesResetBtn: 'Yes, Reset',
  cancelBtn: 'Cancel',
  keysLabel: 'Keys:',

  shiftReceiptTitle: (day) => `DAY ${day} SHIFT RECEIPT`,
  ordersServedRow: 'Orders Served',
  foodDrinksRow: 'Food & Drinks',
  craftTipsRow: 'Craft Tips',
  streakBonusRow: 'Streak Bonus',
  tossedWasteRow: 'Tossed Waste',
  netProfitRow: 'NET PROFIT',
  newBestTag: 'NEW BEST',
  bestMomentLabel: 'Best Moment',
  copyBtn: 'Copy',

  shopTitle: 'Cart Equipment Shop',
  shopSub: 'Every upgrade appears right on your street cart',
  installedOnCart: 'Installed on Cart',
  buyLabel: (cost) => `Buy · ${cost}¢`,
  recipesTab: (count, total = 8) => `Recipes (${count}/${total})`,
  regularsTab: 'Phnom Penh Regulars',
  badgesTitle: 'Street Chef Badges',
  badgesEarned: (earned, total) => `${earned} of ${total} earned`,
  shopTabGear: 'Kitchen Gear',
  shopTabIngredients: 'Ingredients',
  shopTabService: 'Cart & Service',
  shopAffordAria: 'New upgrade available to buy',
  caneLabel: 'Cane',
  toastRackLabel: 'Toast Rack',
  heatLampBadge: 'HOT LAMP',
  tipJarLabel: 'Tips',
  masteryLabel: (stars) => (stars > 0 ? `Mastery ${stars}★` : 'Mastery'),
  masteryNextLabel: (serves, nextAt) => `${serves}/${nextAt} serves`,
  masteryMaxLabel: 'Max Mastery (+4¢)',
  masteryBonusLabel: (bonus) => `+${bonus}¢`,
  vloggerBadge: 'VIP Vlog',
  vloggerBonusTag: '2× VLOG!',
  monsoonShort: 'Rain +40%',
  monsoonBanner: 'Monsoon Rain Shower · Faster waves & +40% tips!',
  goalsTitle: 'Chef Goals',
  claimChestBtn: (coins) => `Claim +${coins}¢`,
  claimedLabel: 'Claimed',
  endlessBtn: 'Endless Night Shift',
  endlessTitle: 'Endless Night Shift',
  endlessLockedHint: 'Clear Riverside (Lv 6) to unlock',
  endlessEndBtn: 'End Shift',
  endlessHudChip: 'ENDLESS',
  districtStarsReq: (stars) => `${stars}★`,
  festivalFinaleTag: 'FEST',
  ledgerEndlessBest: 'Best Endless Coins',
  ledgerEndlessStreak: 'Longest Endless Streak',

  menuContinue: 'Continue',
  menuNewGame: 'New Game',
  menuLoadGame: 'Load Game',
  menuSettings: 'Settings',
  slotLabel: (id) => `Slot ${id}`,
  slotMeta: (id, level, stars, coins) => `Slot ${id} · Level ${level} · ${stars}★ · ${coins}¢`,
  continueMeta: (cartName, district, level, stars, coins) =>
    `${cartName} · ${district} · L${level} · ${stars}★ · ${coins}¢`,
  activeSlotBadge: 'ACTIVE',
  newGameTitle: 'Start New Cart',
  newGameSub: 'Pick a save slot, name your cart, and choose your pace',
  cartNameLabel: 'Cart / Chef Name',
  cartNamePlaceholder: 'Phnom Penh Cart',
  pickSlotLabel: 'Choose Save Slot',
  overwriteWarn: (name) => `This will replace "${name}".`,
  startNewCartBtn: 'Start New Cart',
  overwriteStartBtn: 'Overwrite & Start',
  emptySlotTag: 'Empty',
  savesTitle: 'Save Manager',
  savesSub: '3 independent carts saved on this device',
  loadPlayBtn: 'Play',
  renameBtn: 'Rename',
  saveNameBtn: 'Save',
  deleteBtn: 'Delete',
  confirmDeleteBtn: 'Confirm Delete',
  emptySlotCta: 'Start New Game Here',
  lastSavedLabel: 'Saved',
  backupTitle: 'Backup Save (Export / Import)',
  copyCodeBtn: 'Copy Save Code',
  copyCodeSuccess: 'Save code copied! Paste it on another device to transfer.',
  copyCodeFallback: 'Copy the code from the box below.',
  importPlaceholder: 'Paste a save code starting with NPR3: ...',
  importBtn: 'Import',
  importTargetLabel: 'Into Slot',
  importSuccess: (slotId) => `Imported into Slot ${slotId}!`,
  manualSaveBtn: 'Save Progress',
  switchLoadSlotBtn: 'Switch / Load Slot',
  savedChipLabel: 'Saved ✓',
  manualSavedToast: 'Progress saved ✓',
  settingsTitle: 'Settings',
  settingsSub: 'Audio, display, and save preferences',
  sectionAudio: 'Audio',
  sectionGameplay: 'Gameplay & Display',
  sectionSavesHelp: 'Saves & Help',
  masterMuteLabel: 'Master Mute',
  showHintBtnLabel: 'Show Hint ? Button',
  reducedMotionLabel: 'Reduced Motion',
  reducedMotionHint: 'Gentle minimal animations',
  manageSavesBtn: 'Load / Manage Saves',
  switchSlotShort: 'Saves',

  serveBtn: 'Serve',
  serveAnywayBtn: 'Serve anyway',
  confirmServeAnywayBtn: 'Tap again to serve',
  missingPrefix: 'Missing:',
  missingServeToast: (missing) => `Missing ${missing} — tap again to serve anyway`,
  orderDetailsAria: (name) => `View ${name}'s order checklist`,
  serveToName: (name) => `Serve to ${name}`,
  serveCheckMissing: (name) => `Serve to ${name} (check missing)`,
  undoBtn: 'Undo',
  tapToSlice: 'Tap to Slice',
  tapToChop: (name) => `Tap to chop ${name}`,
  breadLabel: 'Bread',
  leafBowlLabel: 'Bowl',
  ricePlateLabel: 'Plate',
  sauceLabel: 'Sauce',
  saucedLabel: 'Sauced',
  coconutLabel: 'Cream',
  creamedLabel: 'Done',
  binLabel: 'Bin',
  wrapLabel: 'Wrap',
  brewLabel: 'Brew',
  stillBrewing: 'Still brewing',
  stillSteaming: 'Still steaming',
  kettleStillHot: (shots) =>
    `Kettle still has ${shots} hot ${shots === 1 ? 'shot' : 'shots'} — tap Coffee or Tea to pour`,
  kettleColdConfirm: 'Kettle is cold — tap again to brew a fresh pot',
  steamerStillHot: (portions) =>
    `Steamer still has ${portions} hot ${portions === 1 ? 'scoop' : 'scoops'}`,
  steamerColdConfirm: 'Rice is cold — tap again to steam a fresh batch',
  coldTapAgain: 'Tap again',
  hotShotsLabel: (left, max) => `${left}/${max}`,
  coldShotsLabel: (left, max) => `${left}/${max}`,
  coffeeLabel: 'Coffee',
  redTeaLabel: 'Tea',
  steamLabel: 'Steam',
  scoopLabel: (left) => `Rice (${left})`,
  coldScoopLabel: (left) => `Cold (${left})`,
  bellLabel: 'Bell',
  glassLabel: 'Glass',
  setGlassLabel: 'Glass',
  milkLabel: 'Milk',
  syrupLabel: 'Syrup',
  iceLabel: 'Ice',
  limeLabel: 'Lime',
  stirLabel: 'Stir',
  blendedLabel: 'Blended',
  porkLabel: 'Pork',
  glazeLabel: 'Glaze',
  fanLabel: 'Fan',
  eggLabel: 'Egg',
  chopLabel: 'Chop',
  noodleBowlLabel: 'Noodles',
  noodlesLabel: 'Noodles',
  veggiesLabel: 'Herbs',
  gravyPotLabel: 'Gravy',
  simmerLabel: 'Simmer',
  stillSimmering: 'Still simmering',
  gravyStillHot: (ladles) =>
    `Gravy pot still has ${ladles} hot ${ladles === 1 ? 'ladle' : 'ladles'} — place a Noodle Bowl first`,
  gravyColdConfirm: 'Gravy is cool — tap again to re-simmer hot',
  ladleLabel: (left) => `Ladle (${left})`,
  coldLadleLabel: (left) => `Cool (${left})`,
  flawlessCraft: 'Flawless Phnom Penh street craft!',
  dailySpecialLabel: "Today's Special (+4¢)",
  dailySpecialShort: 'Special +4¢',
  rushHourBanner: 'Rush Hour · +50% Tips',
  rushHourShort: 'Rush +50%',
  comboSetBadge: 'Set +5¢',
  deliveryBadge: 'Tuk-Tuk +4¢',
  itemsSoldRow: 'Items Sold',
  bestSellerRow: 'Best Seller',
  comboBonusRow: 'Combo Set Bonus',
  specialBonusRow: 'Daily Special',
  deliveryBonusRow: 'Tuk-Tuk Delivery',
  dailyGoalRow: 'Daily Goal',
  goalMetTag: 'MET',
  comboItemDoneToast: (dish) => `${dish} ready — finish the paired item for +5¢ Set Bonus!`,
  comboCompleteTag: 'Combo Set',
  friendshipTitles: ['New Face', 'Familiar', 'Regular Friend', 'Favorite Neighbor', 'Best Friend'],
  friendBadgeShort: (level) => `Lv.${level}`,
  friendTipLabel: (tip) => `+${tip}¢ friend tip`,
  nextFriendLabel: (remaining) => `${remaining} more ${remaining === 1 ? 'visit' : 'visits'} to level up`,
  maxFriendLabel: 'Max Friendship',
  festivalBanner: 'សួស្តីឆ្នាំថ្មី · Khmer New Year',
  festivalShort: 'New Year +5¢',
  festivalBadge: 'New Year +5¢',
  festivalBonusRow: 'Khmer New Year Bonus',
  helperLabel: 'Helper',
  helperRestockToast: (item, count) => `Apprentice restocked ${item} (+${count})`,
  rotateTitle: 'Rotate your phone',
  rotateBody: 'Turn your phone sideways for the best street-cart view and thumb controls.',
  dailyRewardRow: 'Cozy Day Reward',
  tutorialSkip: 'Skip',
  tutorialReplay: 'Replay Tutorial',
  tutorialDone: 'Got it!',
  tutorialStepLabel: (step, total) => `Guide ${step}/${total}`,
  selectOrderAria: (name) => `Select ${name}'s order`,
  orderStepsTitle: 'Steps',
  freshCutBuffToast: (item) => `Fresh-Market ${item}!`,
  freshCutBonusRow: 'Fresh-Market Bonus',
  dailySpecialInfoToast: (dish, bonus) => `Daily Special: ${dish} (+${bonus}¢)`,
  dailySpecialBtnLabel: 'Special',
  statsTab: 'Stats',
  ledgerTitle: 'KITCHEN LEDGER',
  ledgerSub: 'Lifetime Phnom Penh street-cart record',
  ledgerDaysCompleted: 'Days Completed',
  ledgerCurrentDay: 'Current Day',
  ledgerDishesServed: 'Dishes Served',
  ledgerPerfects: 'Perfect Dishes',
  ledgerBestProfit: 'Best Day Profit',
  ledgerWallet: 'Current Wallet',
  ledgerBestStreak: 'Best Streak',
  ledgerFreshCutBatches: 'Topped Dishes',
  ledgerUpgrades: 'Upgrades Installed',
  ledgerBadges: 'Badges Earned',
  ledgerAccuracy: (pct) => `${pct}% Perfect!`,
  groupGrill: 'Bread & Grill',
  groupToppings: 'Toppings & Board',
  groupDrinks: 'Drinks',
  pateShort: 'Pâté',
  picklesShort: 'Pickles',
  herbsShort: 'Herbs',
  chiliShort: 'Chili',
  mangoShort: 'Mango',
  cozyVeggiesShort: 'Veggies',
  hintBtnAria: 'Show next-step hint for 4 seconds',
  tutorialChefNowBanner: "You're the chef now!",
  noPicklesShort: 'No Pickles',
  noHerbsShort: 'No Herbs',
  noChiliShort: 'No Chili',
  removedToppingToast: (item) => `Removed ${item}`,
  burnWarnBadge: 'BURN!',
  burntTossBadge: 'TOSS 0¢',
  burntTossToast: 'Tossed burnt pork (0¢)',
  burnWarnToast: 'Pull pork soon — getting hot!',
  guestLeftToast: (name) => `${name} had to head out — catch them next time!`,
  missedGuestsRow: 'Left Early',
  tryAgainBtn: 'Try Again',
  soCloseHeadline: 'So close — warm up the coals and try again!',
  oneStarGoalLine: (coins) => `1★ Goal: ${coins}¢`,
  extraPatienceLabel: 'Extra Patience',
  extraPatienceHint: 'Optional boost (+45% guest patience) for this level',
  mapBtn: 'Map',
  mapTitle: 'Phnom Penh Map',
  mapSub: '5 districts · 30 levels · replay anytime for 3 stars',
  mapPlayLevel: (level) => `Play L${level}`,
  mapLockedHint: 'Clear the previous level to unlock',
  mapProgressLabel: (unlocked, total, stars) => `${unlocked}/${total} open · ${stars}★`,
  nextLevelBtn: (level) => `Next Level ${level}`,
  retryBtn: 'Retry',
  feverBanner: 'Tuk-Tuk Fever · 2× Coins!',
  feverShort: 'FEVER 2×',
  feverMeterLabel: 'Tuk-Tuk Fever',
  quickComboBadge: (count) => `Quick ${count}×`,
  feverRowLabel: 'Tuk-Tuk Fevers',
  quickBestRowLabel: 'Best Quick Combo',
  starMilestoneBanner: (stars) =>
    stars === 3 ? '3 Stars Reached!' : stars === 2 ? '2 Stars Reached!' : '1 Star Reached!',
  nextStarHint: (needed, nextStars) => `+${needed}¢ for ${nextStars}★`,
  shopReadyTag: 'Ready',
  shopUpgradeNudge: 'Upgrade Ready',
  upgradeYourCartBadge: 'Upgrade Your Cart!',
  mapCookBtn: 'Cook!',
  mapGoalsProgress: (done, total) => `${done}/${total} Goals`,
  monsoonPillShort: 'Monsoon +40%',
  patienceUrgentAria: 'Guest waiting — serve soon',
};

const KM: UiStrings = {
  dayLabel: (day) => `ថ្ងៃទី ${day}`,
  servedLabel: (served, target) => `បម្រើ ${served}/${target}`,
  streakLabel: (count) => `ជាប់ ${count}×`,
  muteSound: 'បិទសំឡេង',
  unmuteSound: 'បើកសំឡេង',
  pauseTitle: 'ផ្អាក និងការកំណត់',
  homeBtnTitle: 'ទំព័រដើម',
  tabGrill: 'ចង្ក្រាន',
  tabBoard: 'ជ្រុញ',
  tabDrinks: 'ភេសជ្ជៈ',

  shiftGoalHeading: (day) => `គោលដៅថ្ងៃទី ${day} និងផ្កាយ`,
  ordersGoalLine: (served, target) => `ការបញ្ជាទិញ៖ ${served} / ${target}`,
  shiftProfitLine: (coins) => `ចំណូលវេននេះ៖ ${coins}¢`,
  star1Target: '1★ បញ្ចប់វេនលក់',
  star2Target: (coins) => `2★ ចំណូល ${coins}¢`,
  star3Target: (coins) => `3★ ចំណូល ${coins}¢`,
  starGoalTooltip: 'មើលគោលដៅថ្ងៃនេះ និងផ្កាយ',

  startCooking: 'ចាប់ផ្តើមចម្អិន',
  continueShift: 'បន្តវេនលក់',
  startDay: (day) => `ចាប់ផ្តើមថ្ងៃទី ${day}`,
  modeChef: 'ប្រញាប់',
  modeCozy: 'សម្រាក',
  howToPlay: 'របៀបលេង',
  codex: 'សៀវភៅរូបមន្ត',
  shop: 'ហាងឧបករណ៍',
  badges: 'ផ្លាកសញ្ញា',
  soundOn: 'សំឡេង',
  soundMuted: 'បិទសំឡេង',
  languageName: 'ខ្មែរ / EN',

  howToPlayTitle: 'របៀបលេង',
  howToPlaySub: '៣ ជំហានងាយៗ នៅពីក្រោយរទេះនំប៉័ងភ្នំពេញ',
  howToSteps: [
    {
      title: '១. មើលប័ណ្ណភ្ញៀវ',
      body: 'មើលរូបគ្រឿងផ្សំធំៗលើប័ណ្ណ — សញ្ញាធីកបៃតងគឺយក សញ្ញាខ្វែងក្រហមគឺមិនយក។',
    },
    {
      title: '២. ចុចងាយ រួចរាល់លឿន',
      body: 'ក្នុងរបៀបប្រញាប់ ចុច ជ្រក់ ជី ឬ ម្ទេស ដើម្បីដាក់ — ចុចម្តងទៀតដើម្បីដកចេញ។ ក្នុងរបៀបសម្រាក ចុច បន្លែ ម្តងត្រូវតាមប័ណ្ណ។',
    },
    {
      title: '៣. ចុចដើម្បីបម្រើ',
      body: 'ចុចលើម្ហូប ឬភេសជ្ជៈដែលរួចរាល់ ដើម្បីបម្រើភ្ញៀវដែលរង់ចាំយូរជាងគេភ្លាមៗ។',
    },
  ],
  gotItCook: 'យល់ហើយ តោះចម្អិន!',

  newRecipe: 'រូបមន្តថ្មី',

  kitchenPaused: 'ផ្អាកការលក់',
  pauseSub: (day) => `ថ្ងៃទី ${day} · រទេះនំប៉័ងភ្នំពេញ`,
  resumeShift: 'បន្តវេនលក់',
  recipeCodex: 'សៀវភៅរូបមន្ត',
  cartShop: 'ហាងឧបករណ៍',
  nextStepHints: 'ការណែនាំជំហានបន្ទាប់',
  servicePace: 'របៀបលេង',
  kitchenSound: 'សំឡេង',
  musicLabel: 'តន្ត្រី',
  streetAmbience: 'បរិយាកាសផ្លូវ',
  trackMorning: 'រៀបចំពេលព្រឹក',
  trackGolden: 'ម៉ោងមាស',
  trackNight: 'ផ្សាររាត្រី',
  languageSetting: 'ភាសា / Language',
  hotspotDebug: 'បង្ហាញប្រអប់ចុច (Debug)',
  onLabel: 'បើក',
  offLabel: 'បិទ',
  muteBtn: 'បិទ',
  unmuteBtn: 'បើក',
  titleScreenBtn: 'ទំព័រដើម',
  resetSaveBtn: 'ចាប់ផ្តើមឡើងវិញ',
  confirmResetPrompt: 'លុបទិន្នន័យទាំងអស់?',
  yesResetBtn: 'បាទ/ចាស លុប',
  cancelBtn: 'បោះបង់',
  keysLabel: 'គ្រាប់ចុច៖',

  shiftReceiptTitle: (day) => `វិក្កយបត្រវេនថ្ងៃទី ${day}`,
  ordersServedRow: 'បានបម្រើ',
  foodDrinksRow: 'ម្ហូប និងភេសជ្ជៈ',
  craftTipsRow: 'ប្រាក់ធីប',
  streakBonusRow: 'ប្រាក់រង្វាន់ជាប់ៗគ្នា',
  tossedWasteRow: 'ម្ហូបខូច',
  netProfitRow: 'ចំណូលសុទ្ធ',
  newBestTag: 'កំណត់ត្រាថ្មី',
  bestMomentLabel: 'ពេលល្អបំផុត',
  copyBtn: 'ចម្លង',

  shopTitle: 'ហាងឧបករណ៍រទេះ',
  shopSub: 'ឧបករណ៍ថ្មីៗនឹងបង្ហាញផ្ទាល់លើរទេះរបស់អ្នក',
  installedOnCart: 'បានដំឡើងរួច',
  buyLabel: (cost) => `ទិញ · ${cost}¢`,
  recipesTab: (count, total = 8) => `រូបមន្ត (${count}/${total})`,
  regularsTab: 'ភ្ញៀវប្រចាំ',
  badgesTitle: 'ផ្លាកសញ្ញាចុងភៅ',
  badgesEarned: (earned, total) => `ទទួលបាន ${earned}/${total}`,
  shopTabGear: 'ឧបករណ៍',
  shopTabIngredients: 'គ្រឿងផ្សំ',
  shopTabService: 'រទេះ និងសេវា',
  shopAffordAria: 'មានឧបករណ៍ថ្មីអាចទិញបាន',
  caneLabel: 'អំពៅ',
  toastRackLabel: 'រនាំងអាំង',
  heatLampBadge: 'កម្តៅ',
  tipJarLabel: 'ធីប',
  masteryLabel: (stars) => (stars > 0 ? `ជំនាញ ${stars}★` : 'ជំនាញ'),
  masteryNextLabel: (serves, nextAt) => `បម្រើ ${serves}/${nextAt}`,
  masteryMaxLabel: 'ជំនាញកំពូល (+4¢)',
  masteryBonusLabel: (bonus) => `+${bonus}¢`,
  vloggerBadge: 'VIP ថត',
  vloggerBonusTag: '2× ថត!',
  monsoonShort: 'ភ្លៀង +40%',
  monsoonBanner: 'ភ្លៀងរលឹម · ភ្ញៀវមកលឿន និងប្រាក់ធីប +40%!',
  goalsTitle: 'គោលដៅចុងភៅ',
  claimChestBtn: (coins) => `ទទួល +${coins}¢`,
  claimedLabel: 'បានទទួល',
  endlessBtn: 'វេនយប់គ្មានទីបញ្ចប់',
  endlessTitle: 'វេនយប់គ្មានទីបញ្ចប់',
  endlessLockedHint: 'បញ្ចប់មាត់ទន្លេ (វគ្គ ៦) ដើម្បីបើក',
  endlessEndBtn: 'បញ្ចប់វេន',
  endlessHudChip: 'គ្មានទីបញ្ចប់',
  districtStarsReq: (stars) => `${stars}★`,
  festivalFinaleTag: 'បុណ្យ',
  ledgerEndlessBest: 'កាក់វេនយប់ខ្ពស់បំផុត',
  ledgerEndlessStreak: 'បន្តឈ្នះវេនយប់យូរបំផុត',

  menuContinue: 'បន្តលេង',
  menuNewGame: 'ហ្គេមថ្មី',
  menuLoadGame: 'បើកឯកសាររក្សាទុក',
  menuSettings: 'ការកំណត់',
  slotLabel: (id) => `ប្រអប់ ${id}`,
  slotMeta: (id, level, stars, coins) => `ប្រអប់ ${id} · វគ្គ ${level} · ${stars}★ · ${coins}¢`,
  continueMeta: (cartName, district, level, stars, coins) =>
    `${cartName} · ${district} · វគ្គ ${level} · ${stars}★ · ${coins}¢`,
  activeSlotBadge: 'កំពុងប្រើ',
  newGameTitle: 'បើករទេះថ្មី',
  newGameSub: 'ជ្រើសប្រអប់រក្សាទុក ដាក់ឈ្មោះរទេះ និងរបៀបលេង',
  cartNameLabel: 'ឈ្មោះរទេះ / ចុងភៅ',
  cartNamePlaceholder: 'Phnom Penh Cart',
  pickSlotLabel: 'ជ្រើសប្រអប់រក្សាទុក',
  overwriteWarn: (name) => `វានឹងជំនួស "${name}"។`,
  startNewCartBtn: 'ចាប់ផ្តើមរទេះថ្មី',
  overwriteStartBtn: 'ជំនួស និងចាប់ផ្តើម',
  emptySlotTag: 'ទទេ',
  savesTitle: 'គ្រប់គ្រងការរក្សាទុក',
  savesSub: 'រទេះ ៣ ដាច់ដោយឡែកនៅលើឧបករណ៍នេះ',
  loadPlayBtn: 'លេង',
  renameBtn: 'ប្តូរឈ្មោះ',
  saveNameBtn: 'រក្សាទុក',
  deleteBtn: 'លុប',
  confirmDeleteBtn: 'បញ្ជាក់ការលុប',
  emptySlotCta: 'ចាប់ផ្តើមហ្គេមថ្មីនៅទីនេះ',
  lastSavedLabel: 'បានរក្សាទុក',
  backupTitle: 'បម្រុងទុក (នាំចេញ / នាំចូល)',
  copyCodeBtn: 'ចម្លងកូដរក្សាទុក',
  copyCodeSuccess: 'បានចម្លងកូដ! អាចបិទភ្ជាប់លើឧបករណ៍ផ្សេងបាន។',
  copyCodeFallback: 'ចម្លងកូដពីប្រអប់ខាងក្រោម។',
  importPlaceholder: 'បិទភ្ជាប់កូដ NPR3: ...',
  importBtn: 'នាំចូល',
  importTargetLabel: 'ចូលប្រអប់',
  importSuccess: (slotId) => `បាននាំចូលទៅប្រអប់ ${slotId}!`,
  manualSaveBtn: 'រក្សាទុកវឌ្ឍនភាព',
  switchLoadSlotBtn: 'ប្តូរ / បើកប្រអប់',
  savedChipLabel: 'បានរក្សាទុក ✓',
  manualSavedToast: 'បានរក្សាទុករួចរាល់ ✓',
  settingsTitle: 'ការកំណត់',
  settingsSub: 'សំឡេង ការបង្ហាញ និងការរក្សាទុក',
  sectionAudio: 'សំឡេង',
  sectionGameplay: 'ការលេង និងការបង្ហាញ',
  sectionSavesHelp: 'ការរក្សាទុក និងជំនួយ',
  masterMuteLabel: 'បិទសំឡេងទាំងអស់',
  showHintBtnLabel: 'បង្ហាញប៊ូតុងជំនួយ ?',
  reducedMotionLabel: 'បន្ថយចលនា',
  reducedMotionHint: 'ចលនាស្រាលៗងាយមើល',
  manageSavesBtn: 'បើក / គ្រប់គ្រងប្រអប់',
  switchSlotShort: 'រក្សាទុក',

  serveBtn: 'បម្រើ',
  serveAnywayBtn: 'បម្រើទាំងនេះ',
  confirmServeAnywayBtn: 'ចុចម្តងទៀតដើម្បីបម្រើ',
  missingPrefix: 'ខ្វះ៖',
  missingServeToast: (missing) => `ខ្វះ ${missing} — ចុចម្តងទៀតដើម្បីបម្រើទាំងនេះ`,
  orderDetailsAria: (name) => `មើលបញ្ជីគ្រឿងផ្សំរបស់ ${name}`,
  serveToName: (name) => `បម្រើជូន ${name}`,
  serveCheckMissing: (name) => `បម្រើជូន ${name} (ពិនិត្យគ្រឿងផ្សំ)`,
  undoBtn: 'ត្រឡប់',
  tapToSlice: 'ចុចដើម្បីកាត់នំប៉័ង',
  tapToChop: (name) => `ចុចដើម្បីហាន់ ${name}`,
  breadLabel: 'នំប៉័ង',
  leafBowlLabel: 'ស្លឹក',
  ricePlateLabel: 'ចានបាយ',
  sauceLabel: 'ទឹកត្រី',
  saucedLabel: 'រួច',
  coconutLabel: 'ខ្ទិះ',
  creamedLabel: 'រួច',
  binLabel: 'ធុង',
  wrapLabel: 'ខ្ចប់',
  brewLabel: 'ឆុង',
  stillBrewing: 'កំពុងឆុងនៅឡើយ',
  stillSteaming: 'កំពុងចំហុយនៅឡើយ',
  kettleStillHot: (shots) => `កំសៀវនៅសល់ ${shots} ក្តៅ — ចុច កាហ្វេ ឬ តែ`,
  kettleColdConfirm: 'កំសៀវត្រជាក់ហើយ — ចុចម្តងទៀតដើម្បីឆុងថ្មី',
  steamerStillHot: (portions) => `ឆ្នាំងចំហុយនៅសល់បាយក្តៅ ${portions}`,
  steamerColdConfirm: 'បាយត្រជាក់ហើយ — ចុចម្តងទៀតដើម្បីចំហុយថ្មី',
  coldTapAgain: 'ចុចម្តងទៀត',
  hotShotsLabel: (left, max) => `${left}/${max}`,
  coldShotsLabel: (left, max) => `${left}/${max}`,
  coffeeLabel: 'កាហ្វេ',
  redTeaLabel: 'តែ',
  steamLabel: 'ចំហុយ',
  scoopLabel: (left) => `ដួស ${left}`,
  coldScoopLabel: (left) => `ដួស ${left}`,
  bellLabel: 'កណ្តឹង',
  glassLabel: 'កែវ',
  setGlassLabel: 'កែវ',
  milkLabel: 'ដោះគោ',
  syrupLabel: 'ស្ករ',
  iceLabel: 'ទឹកកក',
  limeLabel: 'ក្រូច',
  stirLabel: 'កូរ',
  blendedLabel: 'សព្វហើយ',
  porkLabel: 'សាច់',
  glazeLabel: 'ឃ្មុំ',
  fanLabel: 'ផ្លិត',
  eggLabel: 'ពង',
  chopLabel: 'ហាន់',
  noodleBowlLabel: 'ចានមី',
  noodlesLabel: 'នំបញ្ចុក',
  veggiesLabel: 'បន្លែ',
  gravyPotLabel: 'សម្ល',
  simmerLabel: 'រម្ងាស់',
  stillSimmering: 'កំពុងរម្ងាស់នៅឡើយ',
  gravyStillHot: (ladles) =>
    `ឆ្នាំងសម្លនៅក្តៅ ${ladles} វែក — ដាក់ចានមីសិន`,
  gravyColdConfirm: 'សម្លត្រជាក់ហើយ — ចុចម្តងទៀតដើម្បីកម្តៅ',
  ladleLabel: (left) => `ដួស ${left}`,
  coldLadleLabel: (left) => `ដួស ${left}`,
  flawlessCraft: 'ឆ្ងាញ់ឥតខ្ចោះតាមរសជាតិភ្នំពេញ!',
  dailySpecialLabel: 'ម្ហូបពិសេសថ្ងៃនេះ (+4¢)',
  dailySpecialShort: 'ពិសេស +4¢',
  rushHourBanner: 'ម៉ោងមមាញឹក · ធីប +50%',
  rushHourShort: 'មមាញឹក +50%',
  comboSetBadge: 'ឈុត +5¢',
  deliveryBadge: 'ទុកទុក +4¢',
  itemsSoldRow: 'ចំនួនលក់បាន',
  bestSellerRow: 'លក់ដាច់បំផុត',
  comboBonusRow: 'ប្រាក់រង្វាន់ឈុត',
  specialBonusRow: 'ម្ហូបពិសេសប្រចាំថ្ងៃ',
  deliveryBonusRow: 'ដឹកជញ្ជូនទុកទុក',
  dailyGoalRow: 'គោលដៅប្រចាំថ្ងៃ',
  goalMetTag: 'សម្រេច',
  comboItemDoneToast: (dish) => `${dish} រួចរាល់ — ធ្វើមុខមួយទៀតដើម្បីបាន +5¢!`,
  comboCompleteTag: 'ឈុតពិសេស',
  friendshipTitles: ['ភ្ញៀវថ្មី', 'ស្គាល់មុខ', 'មិត្តប្រចាំ', 'អ្នកជិតខាងស្និទ្ធ', 'មិត្តជិតស្និទ្ធបំផុត'],
  friendBadgeShort: (level) => `កម្រិត ${level}`,
  friendTipLabel: (tip) => `+${tip}¢ ធីបមិត្ត`,
  nextFriendLabel: (remaining) => `មក ${remaining} ដងទៀតដើម្បីឡើងកម្រិត`,
  maxFriendLabel: 'មិត្តភាពខ្ពស់បំផុត',
  festivalBanner: 'សួស្តីឆ្នាំថ្មី · បុណ្យចូលឆ្នាំខ្មែរ',
  festivalShort: 'ចូលឆ្នាំ +5¢',
  festivalBadge: 'ចូលឆ្នាំ +5¢',
  festivalBonusRow: 'ប្រាក់រង្វាន់ចូលឆ្នាំខ្មែរ',
  helperLabel: 'ជំនួយការ',
  helperRestockToast: (item, count) => `ជំនួយការបានបំពេញ ${item} (+${count})`,
  rotateTitle: 'បង្វិលទូរស័ព្ទរបស់អ្នក',
  rotateBody: 'បង្វិលទូរស័ព្ទផ្ដេក ដើម្បីលេងបានស្រួល និងចុចបានរហ័ស។',
  dailyRewardRow: 'រង្វាន់បញ្ចប់ថ្ងៃ',
  tutorialSkip: 'រំលង',
  tutorialReplay: 'លេងការណែនាំឡើងវិញ',
  tutorialDone: 'យល់ហើយ!',
  tutorialStepLabel: (step, total) => `ណែនាំ ${step}/${total}`,
  selectOrderAria: (name) => `ជ្រើសរើសប័ណ្ណរបស់ ${name}`,
  orderStepsTitle: 'ជំហាន',
  freshCutBuffToast: (item) => `គ្រឿងស្រស់ ${item}!`,
  freshCutBonusRow: 'ប្រាក់រង្វាន់គ្រឿងស្រស់',
  dailySpecialInfoToast: (dish, bonus) => `ម្ហូបពិសេសប្រចាំថ្ងៃ៖ ${dish} (+${bonus}¢)`,
  dailySpecialBtnLabel: 'ពិសេស',
  statsTab: 'ស្ថិតិ',
  ledgerTitle: 'សៀវភៅកំណត់ត្រាផ្ទះបាយ',
  ledgerSub: 'កំណត់ត្រាលក់រទេះនំប៉័ងភ្នំពេញសរុប',
  ledgerDaysCompleted: 'ថ្ងៃបានបញ្ចប់',
  ledgerCurrentDay: 'ថ្ងៃបច្ចុប្បន្ន',
  ledgerDishesServed: 'ចានបានបម្រើសរុប',
  ledgerPerfects: 'ម្ហូបល្អឥតខ្ចោះ',
  ledgerBestProfit: 'ចំណូលថ្ងៃខ្ពស់បំផុត',
  ledgerWallet: 'ប្រាក់ក្នុងកាបូប',
  ledgerBestStreak: 'ជាប់ៗគ្នាល្អបំផុត',
  ledgerFreshCutBatches: 'ចានគ្រឿងស្រស់',
  ledgerUpgrades: 'ឧបករណ៍បានដំឡើង',
  ledgerBadges: 'ផ្លាកសញ្ញាទទួលបាន',
  ledgerAccuracy: (pct) => `${pct}% ល្អឥតខ្ចោះ!`,
  groupGrill: 'នំប៉័ង និងចង្ក្រាន',
  groupToppings: 'គ្រឿងផ្សំ និងជ្រុញ',
  groupDrinks: 'ភេសជ្ជៈ',
  pateShort: 'ប៉ាតេ',
  picklesShort: 'ជ្រក់',
  herbsShort: 'ជី',
  chiliShort: 'ម្ទេស',
  mangoShort: 'ស្វាយ',
  cozyVeggiesShort: 'បន្លែ',
  hintBtnAria: 'បង្ហាញការណែនាំ ៤ វិនាទី',
  tutorialChefNowBanner: 'អ្នកជាចុងភៅពិតប្រាកដហើយ!',
  noPicklesShort: 'គ្មានជ្រក់',
  noHerbsShort: 'គ្មានជី',
  noChiliShort: 'គ្មានម្ទេស',
  removedToppingToast: (item) => `បានដក ${item}`,
  burnWarnBadge: 'ខ្លោច!',
  burntTossBadge: 'ចោល 0¢',
  burntTossToast: 'បានបោះសាច់ខ្លោចចោល (0¢)',
  burnWarnToast: 'ប្រញាប់លើកសាច់ — ជិតខ្លោចហើយ!',
  guestLeftToast: (name) => `${name} ប្រញាប់ចេញទៅហើយ — ជួបគ្នាពេលក្រោយ!`,
  missedGuestsRow: 'ចេញមុន',
  tryAgainBtn: 'សាកម្តងទៀត',
  soCloseHeadline: 'ជិតដល់ហើយ — ដុតធ្យូងសាកម្តងទៀត!',
  oneStarGoalLine: (coins) => `គោលដៅ 1★: ${coins}¢`,
  extraPatienceLabel: 'បន្ថែមពេលអត់ធ្មត់',
  extraPatienceHint: 'ជំនួយបន្ថែម (+45% ពេលភ្ញៀវរង់ចាំ) សម្រាប់វគ្គនេះ',
  mapBtn: 'ផែនទី',
  mapTitle: 'ផែនទីភ្នំពេញ',
  mapSub: '៥ តំបន់ · ៣០ វគ្គ · លេងឡើងវិញយក ៣ ផ្កាយបាន',
  mapPlayLevel: (level) => `លេង ${level}`,
  mapLockedHint: 'បញ្ចប់វគ្គមុនសិនដើម្បីបើក',
  mapProgressLabel: (unlocked, total, stars) => `បើក ${unlocked}/${total} · ${stars}★`,
  nextLevelBtn: (level) => `វគ្គបន្ទាប់ ${level}`,
  retryBtn: 'លេងឡើងវិញ',
  feverBanner: 'ទុកទុកហ្វីវើ · កាក់ ២×!',
  feverShort: 'ហ្វីវើ ២×',
  feverMeterLabel: 'ទុកទុកហ្វីវើ',
  quickComboBadge: (count) => `រហ័ស ${count}×`,
  feverRowLabel: 'ទុកទុកហ្វីវើ',
  quickBestRowLabel: 'បម្រើរហ័សជាប់គ្នា',
  starMilestoneBanner: (stars) =>
    stars === 3 ? 'សម្រេចបាន ៣ ផ្កាយ!' : stars === 2 ? 'សម្រេចបាន ២ ផ្កាយ!' : 'សម្រេចបាន ១ ផ្កាយ!',
  nextStarHint: (needed, nextStars) => `ថែម +${needed}¢ ដើម្បីបាន ${nextStars}★`,
  shopReadyTag: 'ទិញបាន',
  shopUpgradeNudge: 'ទិញឧបករណ៍ថ្មី',
  upgradeYourCartBadge: 'ទិញឧបករណ៍ថ្មី!',
  mapCookBtn: 'ចាប់ផ្តើមចម្អិន!',
  mapGoalsProgress: (done, total) => `គោលដៅ ${done}/${total}`,
  monsoonPillShort: 'ភ្លៀង +40%',
  patienceUrgentAria: 'ភ្ញៀវរង់ចាំយូរហើយ',
};

export function getUi(lang: LanguageCode): UiStrings {
  return lang === 'km' ? KM : EN;
}

/** Translates live next-step guide instructions cleanly into Khmer when lang === 'km'. */
export function localizeGuideInstruction(english: string, lang: LanguageCode): string {
  if (lang === 'en') return english;

  const exactMap: Record<string, string> = {
    'Tap golden pork to pull it!': 'ចុចសាច់ជ្រូក ដើម្បីដកចេញ!',
    'Tap toasted bread to pull it!': 'ចុចនំប៉័ងអាំង ដើម្បីដកចេញ!',
    'Tap crispy egg to pull it!': 'ចុចពងមាន់ចៀន ដើម្បីដកចេញ!',
    'Cooking to golden…': 'កំពុងអាំងឱ្យឈ្ងុយមាស…',
    'Tap board to restock': 'ចុចជ្រុញ ដើម្បីបំពេញបន្ថែម',
    'Wrong drink — tap Bin to clear': 'ភេសជ្ជៈខុស — ចុចធុងដើម្បីធ្វើថ្មី',
    'Wrong dish — tap Bin to clear': 'ចានខុស — ចុចធុងដើម្បីធ្វើថ្មី',
    'No Ice order — tap Bin to clear': 'មិនយកទឹកកក — ចុចធុងដើម្បីធ្វើថ្មី',
    'Kettle steeping — almost ready…': 'កំសៀវកំពុងឆុង — ជិតរួចហើយ…',
    'Tap Kettle to steep red tea': 'ចុចកំសៀវ ដើម្បីឆុងតែក្រហម',
    'Tap Kettle to brew coffee': 'ចុចកំសៀវ ដើម្បីឆុងកាហ្វេ',
    'Tap Glasses to set a glass': 'ចុចកែវ ដើម្បីដាក់លើកន្ទេល',
    'Tap Syrup to pour': 'ចុចទឹកស្ករ ដើម្បីចាក់',
    'Tap Milk to pour': 'ចុចទឹកដោះគោ ដើម្បីចាក់',
    'Tap Ice to add crushed ice': 'ចុចធុងទឹកកក ដើម្បីដាក់ទឹកកក',
    'Tap Red Tea to pour': 'ចុច តែក្រហម ដើម្បីចាក់តែ',
    'Tap Coffee to pour': 'ចុច កាហ្វេ ដើម្បីចាក់កាហ្វេ',
    'Tap Lime to squeeze': 'ចុចក្រូចឆ្មារ ដើម្បីច្របាច់',
    'Tap guest to serve Lime Tea!': 'ចុចភ្ញៀវ ដើម្បីបម្រើតែក្រូចឆ្មារ!',
    'Tap guest to serve Coffee!': 'ចុចភ្ញៀវ ដើម្បីបម្រើកាហ្វេ!',
    'Tap Bread': 'ចុច នំប៉័ង',
    'Tap Pâté': 'ចុច ប៉ាតេ',
    'Tap Pork': 'ចុច សាច់',
    'Tap Veggies': 'ចុច បន្លែ',
    'Tap bread on rack to plate it': 'ចុចនំប៉័ងលើរនាំង ដាក់លើជ្រុញ',
    'Tap Bread to toast on grill': 'ចុចនំប៉័ង ដើម្បីអាំងលើចង្ក្រាន',
    'Grill pork while bread toasts': 'អាំងសាច់ ពេលកំពុងអាំងនំប៉័ង',
    'Tap Glaze to brush the pork': 'ចុចទឹកឃ្មុំ លាបលើសាច់',
    'Tap bread on board to slice': 'ចុចនំប៉័ងលើជ្រុញ ដើម្បីកាត់',
    'Tap Pâté to spread': 'ចុចប៉ាតេ ដើម្បីលាប',
    'Tap warm pork on rack to add': 'ចុចសាច់លើរនាំង ដើម្បីដាក់',
    'Tap Pork to grill': 'ចុចសាច់ ដើម្បីអាំង',
    'Tap egg on rack to add': 'ចុចពងលើរនាំង ដើម្បីដាក់',
    'Tap Egg to fry on grill': 'ចុចពង ដើម្បីចៀន',
    'Tap Egg to fry beside pork': 'ចុចពង ដើម្បីចៀនជាមួយសាច់',
    'Tap Pickles to add': 'ចុចជ្រក់ ដើម្បីដាក់ជ្រក់ល្ហុង',
    'Tap Herbs to add greens': 'ចុចជី ដើម្បីដាក់ត្រសក់ និងជី',
    'Tap Chili to add': 'ចុចម្ទេស ដើម្បីដាក់ម្ទេសស្រស់',
    'Tap Sauce to drizzle': 'ចុចទឹកត្រី ដើម្បីស្រោច',
    'Tap Wrap to fold Num Pang': 'ចុចក្រដាសខ្ចប់ ដើម្បីខ្ចប់នំប៉័ង',
    'Tap guest to serve Num Pang!': 'ចុចភ្ញៀវ ដើម្បីបម្រើនំប៉័ង!',
    'Tap Leaf Bowl to set on board': 'ចុចចានស្លឹកចេក ដាក់លើជ្រុញ',
    'Tap Steamer to scoop rice': 'ចុចឆ្នាំងចំហុយ ដើម្បីដួសបាយ',
    'Rice steaming — almost ready…': 'បាយកំពុងចំហុយ — ជិតឆ្អិនហើយ…',
    'Tap Steamer to steam rice': 'ចុចឆ្នាំងចំហុយ ដើម្បីចំហុយបាយ',
    'Tap Mango to add': 'ចុចស្វាយ ដើម្បីដាក់ស្វាយទុំ',
    'Tap Coconut to drizzle cream': 'ចុចខ្ទិះដូង ដើម្បីស្រោច',
    'Tap guest to serve Mango Rice!': 'ចុចភ្ញៀវ បម្រើបាយដំណើបស្វាយ!',
    'Tap Rice Plate to set on board': 'ចុចចានបាយ ដាក់លើជ្រុញ',
    'Tap guest to serve Pork Rice!': 'ចុចភ្ញៀវ បម្រើបាយសាច់ជ្រូក!',
    'Tap Noodle Bowl to set on board': 'ចុចចាននំបញ្ចុក ដាក់លើជ្រុញ',
    'Tap Noodles to add rice noodles': 'ចុចកន្ត្រកនំបញ្ចុក ដើម្បីដាក់',
    'Tap Veg & Herbs to add': 'ចុចថាសបន្លែ ដើម្បីដាក់បន្លែ និងជី',
    'Tap Gravy Pot to simmer curry': 'ចុចឆ្នាំងសម្ល ដើម្បីរម្ងាស់សម្ល',
    'Gravy simmering — almost ready…': 'សម្លកំពុងរម្ងាស់ — ជិតក្តៅហើយ…',
    'Tap Gravy Pot to ladle': 'ចុចឆ្នាំងសម្ល ដើម្បីដួសស្រោច',
    'Tap guest to serve Num Banh Chok!': 'ចុចភ្ញៀវ បម្រើនំបញ្ចុក!',
    'Tap Pickles to remove': 'ចុចជ្រក់ ដើម្បីដកចេញ',
    'Tap Herbs to remove': 'ចុចជី ដើម្បីដកចេញ',
    'Tap Chili to remove': 'ចុចម្ទេស ដើម្បីដកចេញ',
    'Tap Cane Press to pour juice': 'ចុចម៉ាស៊ីនគាបអំពៅ ដើម្បីចាក់ទឹកអំពៅ',
    'Tap guest to serve Sugarcane!': 'ចុចភ្ញៀវ ដើម្បីបម្រើទឹកអំពៅ!',
  };

  if (exactMap[english]) return exactMap[english];
  if (english.startsWith('Tap Board ')) {
    return 'ចុចជ្រុញ ដើម្បីបន្តរៀបចំ';
  }
  return english;
}

export type CustomerSpeechKind =
  | 'arrival'
  | 'returning'
  | 'friend'
  | 'bestFriend'
  | 'festival'
  | 'praise'
  | 'critique';

interface BilingualSpeechSet {
  en: Record<'arrival' | 'returning' | 'praise' | 'critique', string[]>;
  km: Record<'arrival' | 'returning' | 'praise' | 'critique', string[]>;
}

const CUSTOMER_SPEECH: Record<string, BilingualSpeechSet> = {
  sovann: {
    en: {
      arrival: ['Smells like charcoal heaven!', 'Studio break — ready to eat!', 'Evening, chef!'],
      returning: ['Back for my usual!', 'Best corner in Phnom Penh!'],
      praise: ['Crisp, smoky perfection!', 'Pure studio fuel — thanks!', 'See you tomorrow, chef!'],
      critique: ['A bit off, still thanks!', 'Catch you next time!'],
    },
    km: {
      arrival: ['ក្លិនធ្យូងឈ្ងុយណាស់!', 'សម្រាកបន្តិច មកញ៉ាំ!', 'សួស្តីចុងភៅ!'],
      returning: ['មកយកមុខប្រចាំ!', 'កន្លែងឆ្ងាញ់ជាងគេ!'],
      praise: ['ស្រួយ ឈ្ងុយ ឥតខ្ចោះ!', 'ឆ្ងាញ់ខ្លាំងណាស់ អរគុណ!', 'ជួបគ្នាថ្ងៃស្អែក!'],
      critique: ['រាងខ្វះបន្តិច តែអរគុណ!', 'ជួបគ្នាលើកក្រោយ!'],
    },
  },
  sok: {
    en: {
      arrival: ['Good evening, young chef!', 'Fresh off the grill, please.', 'Warm glow tonight!'],
      returning: ['My favorite evening stop!', 'Always worth the walk.'],
      praise: ['Just like old Phnom Penh!', 'Wonderful craft — thank you!', 'Bless your hands, chef!'],
      critique: ['Almost right — keep it up!', 'Good effort, see you soon.'],
    },
    km: {
      arrival: ['សួស្តីពេលល្ងាច ចុងភៅ!', 'សុំក្តៅៗពីចង្ក្រានណា!', 'ល្ងាចនេះភ្លឺស្អាតណាស់!'],
      returning: ['កន្លែងប្រចាំល្ងាចរបស់ខ្ញុំ!', 'ដើរមកទិញរាល់ថ្ងៃ!'],
      praise: ['រសជាតិភ្នំពេញពិតៗ!', 'ឆ្ងាញ់ណាស់ អរគុណ!', 'ស្នាដៃល្អណាស់!'],
      critique: ['ជិតត្រូវហើយ បន្តទៀតណា!', 'អរគុណ ជួបគ្នាថ្ងៃក្រោយ!'],
    },
  },
  dara: {
    en: {
      arrival: ['Parked right outside!', 'Long ride — need fuel!', 'Hey chef, smell that pork!'],
      returning: ['Tuk-tuk crew approves!', 'Back for another round!'],
      praise: ['Hits the spot — thanks!', 'Fast and delicious!', 'Back on the road — cheers!'],
      critique: ['Next ride I hope it’s sharper!', 'Thanks anyway, chef!'],
    },
    km: {
      arrival: ['ចតទុកទុកនៅខាងក្រៅហើយ!', 'បើកយូរហើយ ឃ្លានណាស់!', 'ឈ្ងុយសាច់អាំងណាស់!'],
      returning: ['ក្រុមទុកទុកសរសើររហូត!', 'មកទិញម្តងទៀតហើយ!'],
      praise: ['ត្រូវចិត្តណាស់ អរគុណ!', 'លឿនហើយឆ្ងាញ់ទៀត!', 'ទៅបន្តហើយ អរគុណ!'],
      critique: ['លើកក្រោយសុំឱ្យពេញដៃណា!', 'អរគុណហើយចុងភៅ!'],
    },
  },
  maly: {
    en: {
      arrival: ['Quick bite before my meeting!', 'Love the aromas here.', 'Hello chef!'],
      returning: ['My daily ritual!', 'Always brightens my evening.'],
      praise: ['So crisp and balanced!', 'Lovely work — thank you!', 'Have a great evening!'],
      critique: ['A little rushed, thank you.', 'Hope tomorrow’s sharper!'],
    },
    km: {
      arrival: ['សុំរហ័សបន្តិច មុនប្រជុំ!', 'ឈ្ងុយខ្លាំងណាស់!', 'សួស្តីចុងភៅ!'],
      returning: ['មកទិញរាល់ល្ងាច!', 'ញ៉ាំហើយស្រស់ស្រាយណាស់!'],
      praise: ['រសជាតិល្មមឆ្ងាញ់ណាស់!', 'ល្អឥតខ្ចោះ អរគុណ!', 'លាហើយ សំណាងល្អ!'],
      critique: ['រាងប្រញាប់បន្តិច តែអរគុណ!', 'សង្ឃឹមថាថ្ងៃស្អែកកាន់តែល្អ!'],
    },
  },
  bora: {
    en: {
      arrival: ['Yo chef, save me one!', 'Golden hour perfection!', 'That roast smells fire!'],
      returning: ['Never miss this cart!', 'Best spot on the block!'],
      praise: ['Five-star street food!', 'So good — catch ya!', 'Pure flavor, chef!'],
      critique: ['Missing a kick, still cool!', 'See ya next shift!'],
    },
    km: {
      arrival: ['ចុងភៅ សុំមួយឈុត!', 'ល្ងាចនេះបរិយាកាសល្អណាស់!', 'ឈ្ងុយកាហ្វេខ្លាំងណាស់!'],
      returning: ['មិនដែលខានរទេះនេះទេ!', 'កន្លែងឆ្ងាញ់បំផុត!'],
      praise: ['ម្ហូបផ្លូវលំដាប់ផ្កាយប្រាំ!', 'ឆ្ងាញ់ណាស់ លាហើយ!', 'រសជាតិខ្លាំងណាស់!'],
      critique: ['ខ្វះរសជាតិបន្តិច តែអរគុណ!', 'ជួបគ្នាវេនក្រោយ!'],
    },
  },
  sreymom: {
    en: {
      arrival: ['Fresh from the riverfront!', 'That pandan smells sweet.', 'Hello, dear chef!'],
      returning: ['Back again, my friend!', 'Always tastes like home.'],
      praise: ['Warm and fragrant — lovely!', 'Thank you so much!', 'Take care, dear chef!'],
      critique: ['Needs a little more care!', 'Thank you, see you soon!'],
    },
    km: {
      arrival: ['ទើបមកពីមាត់ទន្លេ!', 'ឈ្ងុយស្លឹកតើយណាស់!', 'សួស្តីចុងភៅ!'],
      returning: ['មកម្តងទៀតហើយ!', 'រសជាតិដូចនៅផ្ទះ!'],
      praise: ['ក្តៅឈ្ងុយឆ្ងាញ់ណាស់!', 'អរគុណច្រើនណាស់!', 'ថែខ្លួនផង ចុងភៅ!'],
      critique: ['ត្រូវការប្រយ័ត្នបន្តិចទៀត!', 'អរគុណ ជួបគ្នាឆាប់ៗ!'],
    },
  },
  rithy: {
    en: {
      arrival: ['Hungry after editing all day!', 'Hook me up, chef!', 'Smells incredible here.'],
      returning: ['Back for my late-day fix!', 'You never miss, chef!'],
      praise: ['Chef’s kiss — thanks!', 'Worth every riel!', 'Catch you tomorrow!'],
      critique: ['Close one — thanks though!', 'Next time, full spice!'],
    },
    km: {
      arrival: ['ឃ្លានណាស់ ទើបចេញពីធ្វើការ!', 'សុំមួយឈុត ចុងភៅ!', 'ឈ្ងុយអស្ចារ្យណាស់!'],
      returning: ['មករករសជាតិប្រចាំថ្ងៃ!', 'ចុងភៅធ្វើមិនដែលខុសទេ!'],
      praise: ['ឆ្ងាញ់ជាប់មាត់ អរគុណ!', 'សមតម្លៃពិតៗ!', 'ជួបគ្នាថ្ងៃស្អែក!'],
      critique: ['ជិតពេញលេញហើយ អរគុណ!', 'លើកក្រោយសុំហឹរពេញ!'],
    },
  },
  lina: {
    en: {
      arrival: ['Just closed my flower stall!', 'Something fresh, please!', 'Smells so good tonight!'],
      returning: ['My favorite evening treat!', 'Always so cozy here.'],
      praise: ['Sweet, bright & delicious!', 'Thank you, chef!', 'Have a lovely night!'],
      critique: ['A little shy today — thanks!', 'See you tomorrow evening!'],
    },
    km: {
      arrival: ['ទើបបិទតូបផ្កាហើយ!', 'សុំស្រស់ៗមួយណា!', 'ល្ងាចនេះឈ្ងុយណាស់!'],
      returning: ['អាហារពេលល្ងាចសំណព្វចិត្ត!', 'កក់ក្តៅណាស់នៅទីនេះ!'],
      praise: ['ផ្អែមស្រស់ ឆ្ងាញ់ណាស់!', 'អរគុណចុងភៅ!', 'រាត្រីសួស្តី!'],
      critique: ['ខ្វះបន្តិចថ្ងៃនេះ អរគុណ!', 'ជួបគ្នាល្ងាចស្អែក!'],
    },
  },
  chenda: {
    en: {
      arrival: ['Evening rehearsal just ended!', 'Craving fresh Kampot lime.', 'Lovely lantern glow!'],
      returning: ['Back for my cool lime tea!', 'Nothing beats this corner.'],
      praise: ['Bright, crisp & fragrant!', 'Graceful balance, chef!', 'Pure Kampot sunshine!'],
      critique: ['Could use brighter lime!', 'Still lovely, thank you!'],
    },
    km: {
      arrival: ['ទើបចប់ការហាត់រាំល្ងាច!', 'ឃ្លានតែក្រូចឆ្មារកំពតណាស់!', 'ចង្កៀងភ្លឺស្អាតណាស់!'],
      returning: ['មកយកតែក្រូចឆ្មារប្រចាំ!', 'គ្មានកន្លែងណាដូចទីនេះទេ!'],
      praise: ['ស្រស់ ឈ្ងុយ ត្រជាក់ចិត្ត!', 'រសជាតិល្មមឥតខ្ចោះ!', 'អរគុណច្រើន ចុងភៅ!'],
      critique: ['សុំក្រូចឆ្មារច្រើនបន្តិចទៀត!', 'នៅតែឆ្ងាញ់ អរគុណ!'],
    },
  },
  vannak: {
    en: {
      arrival: ['Just cleared a long shift!', 'Need something hearty tonight.', 'Good evening, chef!'],
      returning: ['Back on my dinner break!', 'Best medicine in Phnom Penh.'],
      praise: ['Best meal of my week!', 'Rich glaze & perfect sear!', 'See you next shift, chef!'],
      critique: ['Could use extra care next time.', 'Appreciate the hot meal!'],
    },
    km: {
      arrival: ['ទើបចប់វេនការងារយូរ!', 'ត្រូវការម្ហូបឆ្អែតៗល្ងាចនេះ!', 'សួស្តីពេលល្ងាច ចុងភៅ!'],
      returning: ['មកសម្រាកញ៉ាំអាហារល្ងាច!', 'ឆ្ងាញ់ជាងគេនៅភ្នំពេញ!'],
      praise: ['អាហារឆ្ងាញ់បំផុតក្នុងសប្តាហ៍!', 'សាច់អាំងឆ្ងាញ់ឥតខ្ចោះ!', 'ជួបគ្នាវេនក្រោយ ចុងភៅ!'],
      critique: ['លើកក្រោយប្រយ័ត្នបន្តិចណា!', 'អរគុណសម្រាប់អាហារក្តៅៗ!'],
    },
  },
};

const FRIEND_SPEECH: Record<'en' | 'km', Record<'friend' | 'bestFriend' | 'festival', string[]>> = {
  en: {
    friend: [
      'Always happy to see you, chef!',
      'My favorite cart on the whole street!',
      'Good evening, my friend!',
      'I brought a bigger tip tonight!',
    ],
    bestFriend: [
      'Chef, you’re like family to me!',
      'No meal beats your cart, best friend!',
      'Always saving my appetite for you!',
      'Keep shining — best food in Phnom Penh!',
    ],
    festival: [
      'Happy Khmer New Year, chef!',
      'Sousdey Chnam Thmey — warm blessings!',
      'Wishing your cart joy & prosperity!',
      'Celebrating New Year with your cooking!',
    ],
  },
  km: {
    friend: [
      'សប្បាយចិត្តណាស់ដែលបានជួបចុងភៅ!',
      'រទេះសំណព្វចិត្តខ្ញុំនៅផ្លូវនេះ!',
      'សួស្តីពេលល្ងាច មិត្តសម្លាញ់!',
      'ល្ងាចនេះខ្ញុំដាក់ធីបបន្ថែមជូន!',
    ],
    bestFriend: [
      'ចុងភៅដូចជាគ្រួសាររបស់ខ្ញុំអ៊ីចឹង!',
      'គ្មានអាហារណាឈ្នះរទេះមិត្តល្អទេ!',
      'រក្សាក្រពះមកញ៉ាំតែនៅទីនេះ!',
      'រទេះឆ្ងាញ់ជាងគេនៅភ្នំពេញ!',
    ],
    festival: [
      'សួស្តីឆ្នាំថ្មី ចុងភៅ!',
      'ជូនពរឱ្យលក់ដាច់ និងសំណាងល្អ!',
      'សូមឱ្យរទេះរីកចម្រើនពេញមួយឆ្នាំ!',
      'អបអរឆ្នាំថ្មីជាមួយម្ហូបឆ្ងាញ់ៗ!',
    ],
  },
};

export function getCustomerSpeechLine(
  charId: string,
  kind: CustomerSpeechKind,
  seed: number,
  lang: LanguageCode
): string {
  if (kind === 'friend' || kind === 'bestFriend' || kind === 'festival') {
    const pool = FRIEND_SPEECH[lang][kind];
    return pool[Math.abs(seed) % pool.length];
  }
  const entry = CUSTOMER_SPEECH[charId] || CUSTOMER_SPEECH.sovann;
  const list = entry[lang][kind];
  if (!list || list.length === 0) return '';
  return list[Math.abs(seed) % list.length];
}

