// lib/marvel-franchises.ts
//
// Movie series ("serie filmowe") for the Statistics tab: each groups 3+ movies from
// lib/marvel-watchlist-data.ts, and is ranked by the average of its movies' averages.
// Series with only two movies (Doctor Strange, Black Panther, The Amazing Spider-Man)
// are left out on purpose.

export interface Franchise {
  id: string;
  name: string;
  /** watchlist movie ids, in release order */
  itemIds: string[];
}

export const FRANCHISES: Franchise[] = [
  { id: "iron-man", name: "Iron Man", itemIds: ["mcu-iron-man-1", "mcu-iron-man-2", "mcu-iron-man-3"] },
  {
    id: "captain-america",
    name: "Kapitan Ameryka (trylogia Steve'a)",
    itemIds: ["mcu-cap-america-1", "mcu-cap-america-winter-soldier", "mcu-cap-america-civil-war"],
  },
  { id: "thor", name: "Thor", itemIds: ["mcu-thor-1", "mcu-thor-dark-world", "mcu-thor-ragnarok", "mcu-thor-love-thunder"] },
  { id: "guardians", name: "Strażnicy Galaktyki", itemIds: ["mcu-gotg-1", "mcu-gotg-2", "mcu-gotg-3"] },
  { id: "ant-man", name: "Ant-Man", itemIds: ["mcu-ant-man-1", "mcu-ant-man-wasp", "mcu-ant-man-quantumania"] },
  {
    id: "spider-man-mcu",
    name: "Spider-Man (MCU, Tom Holland)",
    itemIds: ["mcu-spiderman-homecoming", "mcu-spiderman-far-from-home", "mcu-spiderman-no-way-home", "mcu-spiderman-brand-new-day"],
  },
  {
    id: "avengers",
    name: "Avengers",
    itemIds: [
      "mcu-avengers-1",
      "mcu-avengers-age-of-ultron",
      "mcu-infinity-war",
      "mcu-endgame",
      "mcu-avengers-doomsday",
      "mcu-avengers-secret-wars",
    ],
  },
  { id: "spider-man-raimi", name: "Spider-Man (Sam Raimi, Tobey Maguire)", itemIds: ["sony-spiderman-1", "sony-spiderman-2", "sony-spiderman-3"] },
  { id: "x-men-original", name: "X-Men (oryginalna trylogia)", itemIds: ["fox-xmen", "fox-xmen-2", "fox-xmen-last-stand"] },
  {
    id: "x-men-prequels",
    name: "X-Men (prequele)",
    itemIds: ["fox-xmen-first-class", "fox-xmen-days-of-future-past", "fox-xmen-apocalypse", "fox-xmen-dark-phoenix"],
  },
  { id: "wolverine", name: "Wolverine", itemIds: ["fox-xmen-origins-wolverine", "fox-xmen-the-wolverine", "fox-xmen-logan"] },
  { id: "deadpool", name: "Deadpool", itemIds: ["fox-xmen-deadpool", "fox-xmen-deadpool-2", "mcu-deadpool-wolverine"] },
  { id: "venom", name: "Venom", itemIds: ["sony-verse-venom", "sony-verse-venom-let-there-be-carnage", "sony-verse-venom-last-dance"] },
];
