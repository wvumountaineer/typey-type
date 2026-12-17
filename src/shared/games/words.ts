// Common, kid-safe words and phrases. Each round draws only those its taught keys can spell.
export const WORDS = `a ad add adds ah aha alas all as ash ask asks dad dads dash fad fall falls flag flags flash flask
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
  .split(/\s+/)
  // Some words sit in two of the groups above.
  .filter((word, index, all) => all.indexOf(word) === index);

/** Lower-case phrases without marks: capitals and punctuation come in a later chapter. */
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
];
