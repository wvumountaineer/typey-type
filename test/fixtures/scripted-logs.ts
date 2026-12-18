// Keystroke logs captured from a browser with the same key handling as the game: [key, ms since the first press].

import type { Keystroke } from '../../src/shared/typing';

/** Typed by Playwright with a fixed delay between keys, keyed by passage id. */
export const SCRIPTED_120_MS: Keystroke[] = [["s",0],["a",123],["d",245],[" ",370],["l",492],["a",616],["d",739],[";",862],[" ",984],["a",1106],[" ",1229],["f",1352],["l",1475],["a",1598],["s",1721],["k",1844],[";",1968],[" ",2091],["d",2213],["a",2336],["d",2459],[" ",2582],["a",2706],["s",2829],["k",2951],["s",3073]];

/** The same script with a 5 ms delay: faster than anyone can type. */
export const SCRIPTED_5_MS: Keystroke[] = [["s",0],["a",6],["d",28],[" ",34],["l",40],["a",46],["d",52],[";",58],[" ",64],["a",70],[" ",76],["f",82],["l",88],["a",94],["s",100],["k",106],[";",112],[" ",118],["d",124],["a",130],["d",136],[" ",142],["a",148],["s",154],["k",160],["s",166]];

/** The same script with a 700 ms delay: about the 17 words a minute of `beginner-most-even` in recordings-beginners.ts. */
export const SCRIPTED_700_MS: Keystroke[] = [["s",0],["a",708],["d",1410],[" ",2113],["l",2816],["a",3518],["d",4221],[";",4923],[" ",5626],["a",6329],[" ",7033],["f",7735],["l",8437],["a",9140],["s",9843],["k",10546],[";",11248],[" ",11951],["d",12654],["a",13357],["d",14060],[" ",14763],["a",15466],["s",16169],["k",16872],["s",17575]];
