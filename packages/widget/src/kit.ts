// RouterHouse Kit: the swap parts beside <routerhouse-swap>, sharing one token set (@routerhouse/widget/theme).
// `import '@routerhouse/widget/kit'` (or the routerhouse-kit.js script) defines every element.
import { RouterHouseTokenPickerElement } from './kit/token-picker.js';
import { RouterHouseChainPickerElement } from './kit/chain-picker.js';
import { RouterHouseRouteElement } from './kit/route.js';
import { RouterHouseOrderStatusElement } from './kit/order-status.js';
import { RouterHouseFeeElement } from './kit/fee.js';

export { RouterHouseTokenPickerElement, RouterHouseChainPickerElement, RouterHouseRouteElement, RouterHouseOrderStatusElement, RouterHouseFeeElement };
export * from './kit/logic.js';
export { configureIcons, resetIcons, tokenIconUrl, venueIconUrl, chainIconUrl, safeIconUrl } from './token-icons.js';
export type { TokenIconResolver, VenueIconResolver, ChainIconResolver } from './token-icons.js';

export const KIT_TAGS = {
  'routerhouse-token-picker': RouterHouseTokenPickerElement,
  'routerhouse-chain-picker': RouterHouseChainPickerElement,
  'routerhouse-route': RouterHouseRouteElement,
  'routerhouse-order-status': RouterHouseOrderStatusElement,
  'routerhouse-fee': RouterHouseFeeElement,
} as const;

/** Defines every Kit element (safe to call twice; does nothing on a server). */
export function defineRouterHouseKit() {
  if (typeof customElements === 'undefined') return;
  for (const [tag, C] of Object.entries(KIT_TAGS)) if (!customElements.get(tag)) customElements.define(tag, C as unknown as CustomElementConstructor);
}
defineRouterHouseKit();
