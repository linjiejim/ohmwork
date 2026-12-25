import type { SiteConfig } from "jim-learn/kit/config"

/*
 * Everything that names Ohmwork. jim-learn/kit (the shell, pages, account, build and scripts) reads its brand,
 * addresses and storage keys from here. Storage keys keep the "ohmwork" prefix they always had: ohmwork:done,
 * ohmwork:token, ohmwork.film.captions, ohmwork:language-hint…
 *
 * vite.config.ts and the kit's Node scripts load it directly, so it imports nothing but a type.
 */
export const SITE = {
  name: "Ohmwork",
  /** Where the built site lives. No trailing slash. */
  origin: "https://ohmwork.linjiejim.com",
  title: "Ohmwork · 交互式电子电路学堂",
  description: "Ohmwork：用可以动手拨弄的仿真和动画学电子电路。从电压电流到传感器、电机、射频与 PCB 设计，循序渐进。",
  en: {
    title: "Ohmwork · Learn electronics by nudging circuits",
    description: "Ohmwork teaches electronics with simulations and animations you can drag and tune: from voltage and current to sensors, motors, radio and PCB design, one step at a time.",
  },
  /** 1200 × 630, made by `npx jim-learn-og site` */
  image: "/og.png",
  imageEn: "/og-en.png",
  storageKey: "ohmwork",
  /** This site's id in the shared account service (jim-learn's courses.ts). */
  accountApp: "ohmwork",
  repo: "https://github.com/linjiejim/ohmwork",
  author: { name: "Jim Lin", url: "https://jimlin.me" },
  /** The brand mark's stroke (a wave through a resistor's zigzag), drawn on a filled 24 × 24 rounded square. */
  mark: "M3.5 12H7L8.5 7.5L11.5 16.5L14.5 7.5L16 12H20.5",
  devPort: 5273,
  published: { en: true },
} satisfies SiteConfig
