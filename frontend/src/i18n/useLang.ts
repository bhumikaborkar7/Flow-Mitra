import { useEffect, useState } from "react";
import type { Lang } from "./translations";

export function useLang(): Lang {
  const [lang, setLang] = useState<Lang>(
    () => (localStorage.getItem("lang") as Lang) || "en"
  );

  useEffect(() => {
    const syncLang = () => {
      setLang(((localStorage.getItem("lang") as Lang) || "en"));
    };
    window.addEventListener("langchange", syncLang);
    return () => window.removeEventListener("langchange", syncLang);
  }, []);

  return lang;
}

const DIGRAPHS: [string, string][] = [
  ["sh", "श"], ["ch", "च"], ["th", "थ"], ["dh", "ध"], ["bh", "भ"],
  ["ph", "फ"], ["kh", "ख"], ["gh", "घ"], ["jh", "झ"], ["ng", "ंग"],
  ["aa", "आ"], ["ee", "ई"], ["oo", "ऊ"], ["ai", "ऐ"], ["au", "औ"],
];

const CHARS: Record<string, string> = {
  a: "अ", b: "ब", c: "क", d: "द", e: "ए", f: "फ", g: "ग", h: "ह",
  i: "इ", j: "ज", k: "क", l: "ल", m: "म", n: "न", o: "ओ", p: "प",
  q: "क", r: "र", s: "स", t: "त", u: "उ", v: "व", w: "व", x: "क्स",
  y: "य", z: "ज़",
};

const MATRAS: Record<string, string> = {
  a: "", aa: "ा", i: "ि", ee: "ी", u: "ु", oo: "ू", e: "े", ai: "ै", o: "ो", au: "ौ",
};

export function transliterateText(text: string | undefined, lang: Lang): string {
  if (!text || lang === "en") return text || "";
  return text.split(" ").map((word) => {
    const lower = word.toLowerCase();
    let out = "";
    let i = 0;
    let prevConsonant = false;
    while (i < lower.length) {
      const two = lower.slice(i, i + 2);
      if (two in MATRAS && prevConsonant) {
        out += MATRAS[two];
        prevConsonant = false;
        i += 2;
        continue;
      }
      const dg = DIGRAPHS.find(([k]) => k === two);
      if (dg) {
        out += dg[1];
        prevConsonant = !["aa", "ee", "oo", "ai", "au"].includes(two);
        i += 2;
        continue;
      }
      const ch = lower[i];
      if (ch in MATRAS && prevConsonant) {
        out += MATRAS[ch];
        prevConsonant = false;
      } else if (ch in CHARS) {
        out += CHARS[ch];
        prevConsonant = !["a", "e", "i", "o", "u"].includes(ch);
      } else {
        out += word[i];
        prevConsonant = false;
      }
      i += 1;
    }
    return out;
  }).join(" ");
}
