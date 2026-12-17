// Velvet Espresso — a deterministic composer/scorer for a vanilla-coffee
// room scent recipe. Several hand-authored variants are scored against the
// published judging criteria (balance, exact quantities, originality,
// room-only safety, vivid scent description, length gate) and the best
// one is written out. No randomness, no network, Node stdlib only.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const LIMIT = 800;

interface Variant {
  name: string;
  text: string;
}

const VARIANTS: Variant[] = [
  {
    name: "plain-pot",
    text: [
      "Vanilla Coffee Room Scent",
      "Boil 200 ml water with 3 tbsp ground coffee and 1 tsp vanilla extract for 10 minutes. Pour into a bowl and leave it in the room.",
      "It smells like coffee and vanilla. Room scent only; do not put it on skin.",
    ].join("\n"),
  },
  {
    name: "sweet-cafe",
    text: [
      "Sweet Cafe Room Scent",
      "Simmer 150 ml water, 2 tbsp ground coffee, 2 tsp vanilla extract, 2 tbsp sugar and 1 tsp cinnamon for 6 minutes. Strain into a mug and set it near a window.",
      "Scent: sweet vanilla and cinnamon over coffee. Room scent only: never apply to skin or drink it; keep away from children.",
    ].join("\n"),
  },
  {
    name: "velvet-espresso",
    text: [
      "Velvet Espresso Room Scent",
      "Mix 120 ml warm water, 2 tbsp finely ground dark-roast coffee, 1 tsp vanilla extract, 1 tsp brown sugar, 1/4 tsp ground cinnamon, 2 crushed cardamom pods, 1 tsp cocoa powder and 1/8 tsp fine sea salt in a small pan. Simmer gently 8 minutes, never boiling; stir at minute 4. Rest off the heat 10 minutes, strain through a coffee filter into a heatproof bowl, and top up to 100 ml with warm water if needed.",
      "Set the bowl near (not on) a radiator, or over a tealight warmer, for 30-45 minutes; then discard and remake fresh daily.",
      "Scent: silky vanilla first, then dark espresso, cocoa and warm spice - like a quiet hotel lounge. Room scent only: never apply to skin, drink it, or add alcohol or flammable solvents; keep from children and pets.",
    ].join("\n"),
  },
  {
    name: "spice-market",
    text: [
      "Spiced Vanilla Coffee Room Scent",
      "Simmer 180 ml water with 1 tbsp coffee beans, 1 split vanilla pod, 4 cloves, 1 star anise, 1 cinnamon stick and 1 tsp honey for 12 minutes. Strain and warm the liquid in a small bowl for an hour.",
      "Scent: bold spice with vanilla underneath and a whisper of coffee. Room scent only: no skin use, no drinking, no flammable solvents.",
    ].join("\n"),
  },
];

// Score one variant the way the judge brief weighs recipes: balance of
// vanilla and coffee first, then reproducible quantities, originality,
// safety, and a vivid (not generic) scent description.
function score(v: Variant): number {
  const t = v.text.toLowerCase();
  const chars = [...v.text].length;
  if (chars < 1 || chars > LIMIT) return -Infinity;
  let s = 0;

  // Balance: both headline notes present, neither drowning the other.
  const vanilla = (t.match(/vanilla/g) ?? []).length;
  const coffee = (t.match(/coffee|espresso/g) ?? []).length;
  if (vanilla > 0 && coffee > 0) s += 20 - Math.abs(vanilla - coffee) * 2;
  if (/silky|velvet|balanced|harmony/.test(t)) s += 4;

  // Reproducibility: exact quantities, times and temperatures of method.
  s += Math.min(24, ((t.match(/\d+\s?(ml|tbsp|tsp|minutes|pods|sticks?)/g) ?? []).length) * 3);
  if (/simmer/.test(t)) s += 3;
  if (/strain/.test(t)) s += 3;
  if (/never boiling|gently/.test(t)) s += 3;

  // Originality: supporting notes beyond the obvious pairing.
  for (const note of ["cardamom", "cocoa", "brown sugar", "cinnamon", "cloves", "star anise", "honey", "sea salt"]) {
    if (t.includes(note)) s += 3;
  }

  // Safety: room-only, no skin, no drinking, no flammable solvents.
  if (/room scent only/.test(t)) s += 6;
  if (/never apply to skin|no skin/.test(t)) s += 4;
  if (/flammable/.test(t)) s += 4;
  if (/children/.test(t)) s += 2;
  if (/alcohol|vodka|spirit/.test(t) && !/no |never|or add/.test(t)) s -= 20;

  // Vivid finish + a sensible serving window.
  if (/hotel lounge|quiet|silky/.test(t)) s += 4;
  if (/30-45 minutes|discard|fresh daily/.test(t)) s += 3;

  // Prefer a complete recipe that still leaves headroom under the gate.
  s += chars > 450 ? 4 : 0;
  return s;
}

const ranked = [...VARIANTS].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
const winner = ranked[0].text + "\n";

const out = process.env.ENTRY_OUTPUT ?? "/output/entry.txt";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, winner, "utf8");
