// Common, kid-safe words and phrases. Each round draws only those its taught keys can spell.
const BASE_WORDS = `a ad add adds ah aha alas all as ash ask asks dad dads dash fad fall falls flag flags flash flask
flasks gala gas glad glass had half hall halls has hash jag lad lads lass salad salads saga sad sag salsa sash shall
slash

aide dig dial did dish disk egg eel elf fed feed feel fig fish file fill field gel geese hedge hide hike hill
idea if is isle jade jail jig kid kiss lake leaf led leg lid like lilies sail sea seal see seed she shed shelf shield
side ski sled slide safe sale sell desk deal feel kite

are ear air dear deer fur fire fair rail rake read red ride ruler rug rush rule raise rider girl gear hare hair
herd hurry dusk jug hug dug sure user suds rug red rudder rags ladder

art ate at day eat fly hat hit it jet kit kitty sat say sit sky stay stir tail tea try tray tree trail treat tidy
fruit truth dirty duty yes yet they this that stars start still lady early year just true turtle gift lift salt
silly sister little

wade wait wall wash water way we week well wet wild wish with wood wool word work world wow who how low owl two
tow yo you yellow show slow sow saw jaw row old oak oil gold goat good food foot took look wolf hood road toad
tool joy toy out our hour four door flow grow glow swirl sweet follow owls howl

apple paper pear peas peg pet pie pig pilot pipe play plus pool pop poppy potato puddle puppy pup pal park path
paw pay paws plate pretty quail quake quill quilt quiet quit quite quest queue squad squid squirt aqua equal
jeep keep sleep sheep ship skip help lip drip trip step stop top tap hop hope pot port sport spot wipe ripe
peel peep pile pale page pair pirate party proud`
  .split(/\s+/);

/** Words that need at least one bottom-row letter (v m b n c x z): chapter 3. */
const BOTTOM_ROW = `can cab cub cup cut cat car cap cow cry cave cake coin come cone cool corn cozy city clap clean
clear climb cloud clock coat cloth crab crane crown candy camel carry chair chick child
man map mat mix mom mud mug may met me my men milk mile mice move mind mine moon more most much music mouse melon
monkey money mother muffin marble market meadow mitten
bad big bat bed bee bell bike bird blue boat boot book boy bun bus but buy bag ball band bark barn base bean bear
beat been best bite blow bone bowl bump busy bush butter bubble basket blanket bridge brown brush bread
can nap net new nice nine nest nose note nut now not nap name near neck need next noon north nurse noodle number
fan van ran run sun son ten tin win wing wind wink wonder onion lemon melon pony
vase vest vine visit voice vet very view van vowel velvet violin village
box fox six wax mix fix next exit extra taxi relax
zoo zip zap zero zone zebra lazy dizzy jazz zigzag zesty zing zinc size
buzz bunny bump zipper zebras blizzard
hum hug him ham jam dim bin pin pan pen bun nun sub tub rub rib ribs crib comb dumb
vivid invent event even every river seven never silver over oven under cover clever
move mix next minute mountain mailbox magic maze mango making mind
cabin cactus camera candle canoe carpet carrot castle cookie copper corner cousin cotton
bunch bench branch brave bring broom brook breeze bounce bundle button bucket bamboo`
  .split(/\s+/);

/** Names, sentence starts and words with a mark. Each needs a key of chapter 3 (. ,) or 4 (a capital, ? ! '). */
const CAPITALS_AND_MARKS = `Dad Mom Mia Ben Sam Ann Zoe Tom Max Kim Leo Ava Eli Amy Joe Ian Ned Pip Roy Sue Val Jan Meg Rex Zed
Ada Bo Cy Di Ed Jo Al Vi
I'm I'll It's We're He's She's Don't Can't Won't Isn't Let's That's There's Here's
it. no. go. up. ok. so. hi, yes, no, ok, so? no? ok? why? who? yes. big. fun. hot. now. hop.
Anna Bella Cora Dana Emma Fred Gina Hank Iris Jack Kate Liam Mark Nina Owen Paul Quinn Rosa Sara Tess Uma
Vera Will Xavi Yuri Zack Zara Nick Mike Jill Rick Dave Carl Beth Greg Nora Olga Pete Ruth Sean Todd Walt
Monday Tuesday Friday Saturday Sunday June July March April August
Hello Please Thanks Today Maybe Never Always Every Under Over After Before When Where What Which
Morning Evening Winter Summer Spring Autumn Pond River Lake Forest Garden Market Castle
Ben's Mia's Sam's Dad's Mom's Zoe's Leo's Max's
Yes! Wow! Go! No! Hey! Hi! Yay! Hooray! Stop! Look! Run! Help! Wait! Whoa! Great! Super! Oh! Ha! Hurry!
yay! wow! go! stop! look! run! wait! help! hurry! hooray! hey! boo!
apple. banana, carrot? dinner. morning, evening? window. basket, bridge? yellow. zebra, blanket?
what? when? where? which? how? can? did? is? are? will? and? then? done? ready? really? Ben? Mia? Dad? Mom? Sam? right? nice? here?`
  .split(/\s+/);

export const WORDS = [...BASE_WORDS, ...BOTTOM_ROW, ...CAPITALS_AND_MARKS]
  // Some words sit in two of the groups above.
  .filter((word, index, all) => all.indexOf(word) === index);

/** Lower-case phrases without marks, then sentences with capitals and marks (chapter 4). */
export const PHRASES = [
  'our red kite flew up high today',
  'the little fish hid at the edge of the lake',
  'dad will fry eggs for the whole party',
  'the girls tried to ride a yellow toy jeep',
  'a tall tree shades the quiet pool',
  'she kept a pretty pet turtle at her house',
  'the proud puppy likes to play outside',
  'we ate sweet apple pie at the fair',
  'please keep the water out of the shed',
  'you should read the story to your sister',
  'they spotted a squid as the tide rose',
  'four geese paddle past the reeds at dusk',
  'our jolly old pal drew a whale with a tail',
  'the hare hopped up the path for a treat',
  'Our red kite flew up high today.',
  'Dad will fry eggs for the whole party.',
  'Where did the little fish go?',
  'Mia and Ben ride a yellow bike.',
  'We ate apple pie, and it was sweet.',
  "I'm sure that it's a pretty turtle.",
  'Can you read the story to Sam?',
  'Zoe kept a jar of fireflies, but let them go.',
  'The hare hopped up the path for a treat.',
  "Don't forget the water, Mom.",
  'What a quiet pond this is.',
  'Max, Leo and Ava play outside on Friday.',
  'Is the puppy proud of its new collar?',
  "Let's climb the hill, then rest.",
  'Nina saw a squid, a whale and a seal.',
  'A tall tree shades the pool in June.',
  'Look out for the big dog!',
  'Hooray, we won the game!',
  'Wow, what a tall tree!',
  "Stop, Max, and wait for me!",
];
