// Content for chapters 5 and 6. It lives apart from words.ts because a word added there changes what
// chapters 1 to 4 deal for a seed, which the recorded rounds in the tests depend on.

/**
 * Chapter 5: common whole words of 3 to 8 letters, lowercase letters only. Every key was taught before the
 * chapter, so what the chapter adds is typing a word as one flowing shape.
 */
export const WHOLE_WORDS = `
the and you was are for not but all can had her one our out day get has him his how man new now old see two way
who boy did its let put say she too use any big end far few got hot lot run sun top yes yet bed cup dog eat fun
hat job kid leg map pen red sit ten wet zoo

that with have this will your from they know want been good much some time very when come here just like long
make many more only over such take than them well were what also back call came each even find give hand high
keep last late left life line live look made most move must name need next once open part play read same seem
show side tell turn used walk week went word work year home help hope love mind moon rain rest ride road room
safe snow song star stay stop talk tree true wait warm wash wind wish wood yard zero

about after again along begin below black bring build carry catch child clean clear climb close could cover
early every first found great green group happy heard house large learn light little money music never 
other paper party place plant point quick reach right round scene shall short small smile sound space speak
spend stand start story sweet teach thank their there these thing think three today under until water where
which while white whole world would write young apple beach bread brown chair dream field floor fresh 
heart horse lemon lunch maybe mouse ocean pencil river sleep stone storm table tiger train voice

always animal around before better beyond bridge castle circle cookie corner family farmer finger flower
forest friend garden gentle ground guitar happen heavy island jungle kitten ladder listen little market minute
mother nature number orange pepper pillow planet pocket pretty rabbit rocket school second simple summer sunset
turtle window winter wonder yellow bounce branch breeze bubble candle carpet cheese collect dinner doctor
dragon engine finish follow forget gather moment monkey mirror number people please remind secret shadow silver
spring strong travel wander

because between chicken morning thought through another balloon dolphin evening monster picture trouble
wonderful together everyone favorite journey kitchen library message mountain neighbor outside playing
pumpkin rainbow science teacher thunder weather whisper
`
  .trim()
  .split(/\s+/)
  .filter((word, index, all) => all.indexOf(word) === index);

/** One mark each in most of these short sentences, which Memory Flash shows and Rooftop Swing offers as hooks. */
export const CLAUSES = `
Yes, please.
No, thanks.
Well, okay.
Oh, wow!
Hi, Mom!
Hi, Dad!
Hey, Mia!
Look, Ben!
Wait, Sam!
Go, Zoe!
Run, Leo!
Stop, Max!
Okay, Ava.
Hello, Eli.
Sure, Amy.
Yes, Ian.
Please, Ned.
Thanks, Roy.
Sorry, Sue.
Good, Val.
Hurry, Jan!
Come, Meg!
Quick, Rex!
Listen, Kim.
Right, Tom.
Hey, you!
Oh, no!
Oh, dear.
Yes, sir.
Bye, Dad.
It is warm.
We ran home.
Dad is here.
Mom is out.
I like jam.
The sun set.
A cat sat.
Birds sing.
Rain fell.
We can go.
Ben ate pie.
Sam can swim.
Look at me.
Come with me.
The dog ran.
Fish swim.
Ants dig.
I am glad.
Kim hums.
Amy sang.
Frogs hop.
Bees buzz.
It is late.
We are home.
Pip sleeps.
Nina draws.
Joe waves.
I'm glad.
It's me!
I'll go.
We're here.
He's up.
She's back.
Don't go!
Can't stop.
Won't fall.
Isn't it?
Let's play!
That's mine.
There's a bug.
Here's Ben.
Mom's home.
Dad's here.
Ben's hat.
Sam's dog.
Zoe's kite.
Max's bike.
Leo's cap.
Mia's pie.
You're kind.
They're here.
What's up?
Who's there?
Where's Mom?
How's Dad?
Didn't see.
Aren't you?
Who is it?
Why not?
Can I go?
Is it far?
Where is Mom?
What is that?
Do you know?
Are you here?
Will it rain?
Who has it?
How are you?
Can we play?
May I help?
Is Dad in?
Did you eat?
Which one?
When is it?
Is it ten?
Who is Zoe?
Is it Ben?
Can Mia come?
Was it fun?
Do we go?
Is this it?
How far?
Why so sad?
Wow!
Look!
Hooray!
Yippee!
Hurry up!
Well done!
Stop it!
Catch it!
Great job!
Super!
Watch out!
It's a bug!
We won!
Ha ha!
Come on!
Not yet!
Help me!
Happy day!
Yay, Zoe!
Hi, Mia!
Jump!
Hold on!
So fun!
Nice one!
Here we go!
Be quick!
Well, well!
Amazing!
Oh my!
Run, run!
`
  .trim()
  .split('\n');

/**
 * Chapter 6: whole sentences of 25 to 48 characters with a capital, commas, apostrophes and a mark at the end.
 * Toy Dash joins one to three of them; Jump Run climbs one line for each.
 */
export const SENTENCES = `
Our red kite flew over the old barn.
We shared apples, cheese and warm bread.
Where did the little fish go?
Mia's puppy chased the ball down the hill.
I can't wait to see the new baby goat!
Dad made soup, and we ate it all.
Is it time to walk to the park yet?
The moon was bright, so we stayed outside.
Ben's grandma tells the best stories.
What a big, beautiful rainbow that is!
Zoe packed a snack, a book and a hat.
Don't forget to feed the cat, please.
The baker's bread smells warm and sweet.
Can you hear the birds in the tree?
Leo lost a boot, but he found it again.
We're going to build a fort this morning.
Sam's boat floated down the little river.
Hooray, the snow has finally come!
Who left the gate open, Mom?
It's cold, so wear your thick coat.
Ava drew a purple whale with a long tail.
The old owl hoots when the sun goes down.
Please pass the milk, and thank you.
Max can't believe how tall the tree grew!
We counted stars until we fell asleep.
Why is the sky so orange tonight?
Mom's garden has peas, beans and carrots.
Let's ride our bikes to the lake, Dad.
The clown juggled three red balls.
Is that a frog sitting on the log?
After lunch, we planted seeds in a pot.
Nina's turtle slowly crossed the road.
What's the name of your new puppy?
I'd like to try the lemon pie, please.
The wind blew, and my hat flew away!
Tom, Kim and Ned built a giant sandcastle.
She hid the surprise, but I found it.
Wow, look at those tiny yellow ducks!
Eli can't find his left mitten.
Where are we going on Saturday?
The brave mouse climbed up the tall clock.
Yes, we may play until the sun sets.
Jan's kitten naps on the warm windowsill.
Quick, the bus is coming around the corner!
`
  .trim()
  .split('\n');
