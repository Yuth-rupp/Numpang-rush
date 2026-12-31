import custBora from '../assets/images/cust_bora.webp';
import custChenda from '../assets/images/cust_chenda.webp';
import custDara from '../assets/images/cust_dara.webp';
import custLina from '../assets/images/cust_lina.webp';
import custMaly from '../assets/images/cust_maly.webp';
import custRithy from '../assets/images/cust_rithy.webp';
import custSok from '../assets/images/cust_sok.webp';
import custSovann from '../assets/images/cust_sovann.webp';
import custSreymom from '../assets/images/cust_sreymom.webp';
import custVannak from '../assets/images/cust_vannak.webp';

/**
 * Hand-painted transparent waist-up WebP portraits for all 10 Phnom Penh regulars.
 * Lighting matches title_cart_hero (upper-left warm golden-hour sun & lantern rim light).
 */
export const CUSTOMER_PORTRAITS: Record<string, string> = {
  sovann: custSovann,
  sok: custSok,
  dara: custDara,
  maly: custMaly,
  bora: custBora,
  sreymom: custSreymom,
  rithy: custRithy,
  lina: custLina,
  chenda: custChenda,
  vannak: custVannak,
};

export const ALL_CUSTOMER_PORTRAIT_URLS: string[] = Object.values(CUSTOMER_PORTRAITS);
