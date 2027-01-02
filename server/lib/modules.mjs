// Which modules this installation has, from the MODULES setting (public/modules.js, wrangler.jsonc).
import { MODULES, parseModules } from "../../public/modules.js";

export const ownedModules = () => parseModules(process.env.MODULES);

// True when any of `ids` (one id or a list) is included, or when there are none to need.
export function hasModule(ids) {
  const need = [ids ?? []].flat();
  if (!need.length) return true;
  const owned = ownedModules();
  return need.some((id) => owned.includes(id));
}

export const moduleName = (ids) => MODULES.find((m) => m.id === [ids].flat()[0])?.name ?? "This";
export const missingMessage = (ids) => `${moduleName(ids)} isn't included in this app`;
