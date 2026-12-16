// Keystroke logs captured from a browser with the same key handling as the game: [key, ms since the first press].

import type { Keystroke } from '../../src/shared/typing';

/** Typed by Playwright with a fixed delay between keys, keyed by passage id. */
export const SCRIPTED_120_MS: Keystroke[] = [["s",0],["a",123],["d",245],[" ",370],["l",492],["a",616],["d",739],[";",862],[" ",984],["a",1106],[" ",1229],["f",1352],["l",1475],["a",1598],["s",1721],["k",1844],[";",1968],[" ",2091],["d",2213],["a",2336],["d",2459],[" ",2582],["a",2706],["s",2829],["k",2951],["s",3073]];

/** The same script with a 5 ms delay: faster than anyone can type. */
export const SCRIPTED_5_MS: Keystroke[] = [["s",0],["a",6],["d",28],[" ",34],["l",40],["a",46],["d",52],[";",58],[" ",64],["a",70],[" ",76],["f",82],["l",88],["a",94],["s",100],["k",106],[";",112],[" ",118],["d",124],["a",130],["d",136],[" ",142],["a",148],["s",154],["k",160],["s",166]];
