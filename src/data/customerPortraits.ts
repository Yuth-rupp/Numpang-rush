import custBora from '../assets/images/glossy/cust_bora.webp';
import custChenda from '../assets/images/glossy/cust_chenda.webp';
import custDara from '../assets/images/glossy/cust_dara.webp';
import custLina from '../assets/images/glossy/cust_lina.webp';
import custMaly from '../assets/images/glossy/cust_maly.webp';
import custRithy from '../assets/images/glossy/cust_rithy.webp';
import custSok from '../assets/images/glossy/cust_sok.webp';
import custSovann from '../assets/images/glossy/cust_sovann.webp';
import custSreymom from '../assets/images/glossy/cust_sreymom.webp';
import custVannak from '../assets/images/glossy/cust_vannak.webp';

/**
 * Bright, glossy, hand-painted 2.5D waist-up transparent WebP portraits
 * for all 10 Phnom Penh street-food regulars.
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
