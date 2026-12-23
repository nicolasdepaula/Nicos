# Act 1 finale: the stitched ones (working script)

The script the game follows. What's built is in section 10; the secrets behind it are in LORE.md.
**[N]** = Nicolas's idea, fixed. **[?]** = a suggestion: keep it, change it or bin it.

## 1. The shape of it

| When | What happens |
|---|---|
| Mr. Grenkov's ranks, then two free days | **[N]** Free roam, as now |
| Day 1 | **[N]** I, the Magician. Story event |
| Day 2 | **[N]** II, the High Priestess. Story event |
| Day 3 | **[N]** III, the Empress. Story event |
| Day 4 | **[N]** IV, the Emperor. Story event, at the Town Hall, with Sayu |
| Day 5, morning | **[N]** The warning. Shops cost no time, and the save can be copied. Going home starts it, the same day |
| Days 5 to 20 | **[N]** V to XX, one a day: notes, an answer, a call, a fight, a clue, Blanche's, home |
| Day 21 | **[N]** XXI, the World: game over |

That gives the player 16 answers, one each morning. The party is free all the way through, picked after leaving home each day **[N]**. The last fight is you, Blanche and Mr. Grenkov, at full power **[N]**.

### What the game has already planted (all of it is in there today)
- Chapter 3 is called **The Fool's Errand**, and the girl is the Fool.
- Somebody has been **opening graves** in the old cemetery since chapter 3, and nobody knows who. That's where the parts come from **[?]**.
- A book in Mr. Grenkov's library has **several chapters missing, "torn out, neatly"**. Only somebody who had been in that library could have done it: an exorcist, years ago, when he was still welcome **[?]**.
- Blanche called the girl's stitches **the neatest she's ever seen**.
- Mr. Grenkov and Blanche feel like they're **holding back**. The last fight is where they stop.
- Marshall asked **John** if the people he buries stay buried. John said: "Sometimes."
- This chapter is called **The World on a String**: the last card, and the thread. With chapter 3's "The Fool's Errand", the two titles are the first and the last of the twenty-two.

## 2. The rules

**The secret stays secret.** Until it's solved, no menu, name, objective or achievement says "tarot", "arcana" or a card's name. In fights they're all "???"; the Codex uses plain names (section 5). Once it's solved, the names change to the real ones.

**No numbers on them [N].** Nothing on the creatures says they're numbered. The clues are what they look like, the order they come in, and what he notices after each fight. Marshall only realises the girl is *zero*, the reason nothing could hurt her, when the player gets it right.

**A day of it [N].** `arcDay()` in story-act1.js.
1. Home. "Open the notebook" (the ☰ menu works here, and it's a safe place to stop).
2. His notes: everything he knows so far, the list of places, and the last three things he noticed.
3. The line to type on. Right if it contains `tarot`, `major arcana(s)` or `arcana(s)`, in any capitals, anywhere in a sentence, with one letter wrong at most. A close answer (cards, a deck, pictures, copying, poses, a set, the objects...) gets a thought and one more clue (section 5). One answer a day.
4. Not it: somebody rings about today's. Any of the seven, never the same one twice running, and everybody gets a turn. Mr. Grenkov has no phone, so he uses Kaz's, Winnie's or Blanche's, and scares the life out of Marshall.
5. Out of the door, and the party gets picked. The place is always somewhere we've been, with nobody in the picture, and it suits the card.
6. The fight. Then he notices something: what they hold, how they stand, that it was all set out to be looked at. Those get clearer as the days go by.
7. Blanche's, with the body (everyone is healed), and home.

No map, shops or missions until it's solved.

**The villain [N].** Weakest on day 5, stronger with every day: +8% health and attack each (`arcPower()`), so 220% on day 20 **[?]**, to be tuned once his fight exists.

**The World [N].** Game over. "Go back" returns to the morning of day 5, before the shopping **[?]**.

## 3. The four scripted days

Lines marked *(party)* are said by whoever is with you; if you're alone, they're skipped.

### Day 1. The Magician
**Built, from the user's own script [N].** The lines are in `ARC_STORY[1]` (story-act1.js).

1. **Home, morning.** Purrsec calls about something odd: a man who owes her forty dollars, and died a few months ago, is doing magic tricks at the street fair downtown. Marshall is shocked that she can see infernal creatures at all. She scoffs. But that isn't the strange part: *everyone* can see this one.
2. **Who's coming with you?** The party gets picked.
3. **The fair, full of people** (`market_crowd`). Everybody is drifting the same way.
4. **Purrsec in the crowd** (`purr_wave`). She has an awful feeling about what comes next, and pulls you through.
5. **The show** (`market_show`). She tells you about him: magic tricks and gambling outside her shop, forty dollars till Friday, and then people said the mafia had killed him. She'd think he lied, but... look at him properly.
6. **Up close** (`showman`). White skin, neat stitches, the girl's eyes.
7. **The distraction.** Purrsec sends every phone in the street a message: everything free at Billy's bakery, first fifty people. The street empties.
8. **The fight** (`market`). The girl's white light, the same nothing where his principle should be. But he can be hurt, and they say so.
9. **After.** Purrsec comes out from behind the phone cases and asks what that was all about. "It's a 'dunno' from the finest minds in the business." She takes exactly forty dollars out of his hat.
10. **Blanche's office,** short: four people at least, no principle, and why could *he* be hurt? John knows a knot like this one.

**Fight [N]: he has lots of things and uses them all the time, and you win by exhausting them.** Every turn he uses two: a cup (heals) and a knife (bleeds), then a burning coin (halves damage) and a stick (hits hard, stuns). What he'll use next and how many are left show under his name. A weak-spot hit or a critical knocks one off the table, once a round for each of you. While he has a cup, he won't stay down. When it's all gone he loses a turn looking for more, and from then on every blow does three times as much.

### Day 2. The High Priestess (built, to the user's script [N])
- **The night before:** he writes down what he saw, and tells everybody what happened.
- **Morning:** Blanche rings. Irene, who got her through medical school, was seen wandering the library. She died five years ago, and Blanche wrote her obituary. Blanche has to come along; the player picks one other.
- **The library:** empty, every lamp lit. Blanche, behind you: did you see anything? No. "Then... who is that person behind you?" The chair between the pillars isn't empty any more. "Oh... Irene..." She nearly cries, and snaps out of it.
- **The fight:** "The Lady". At 25% she counts her stitches and heals completely, every time. Finish her first, or daze or silence her.
- **After:** black, then Blanche carrying her out. No examination: a proper burial, in case her soul is being tortured. Blanche is away for the rest of the day.
- **That night:** Blanche rings, still sad. Mr. Grenkov is stepping in to help with the searches, and will let every exorcist know if he finds anything.

### Day 3. The Empress (built, to the user's script [N])
- **Morning:** nobody rings. Marshall looks for a pattern, walking through the commercial district. The only clue: they look *arranged* (the user wanted no more than that).
- **Kaz rings:** everybody to Mr. Grenkov's. Isabella went out to investigate and hasn't been back; John is out of reach (neither can join that day). Sayu: Kaz says she beats to her own drum, Winnie says she'll show up when you least expect it and most need it. Marshall remembers the prologue.
- **Mr. Grenkov's report:** Central Raincourt Park. A very tall stitched-up woman on a bench, people round her waiting for orders. He provoked her and she wouldn't move, so he put up a barrier between her and them. She tried to control him and couldn't. One step out of the park she "died", for no reason. He brought back a corpse, again.
- **After:** Blanche stays to examine it; the others spread out. **No fight.** The rest of the day is free.
- **That night:** notes. They were most likely *placed* there.

### Day 4. The Emperor (built, to the user's script [N])
- **The day:** alone, all over the city, looking for clues. Nothing.
- **Night, heavy rain:** the Town Hall, shut. He turns to go. The picture of him walking off comes in thirds, slowly, and the last third is what's behind him. "Wha-"
- **Sayu's kick.** She teases him: he's full of principles now. This time she isn't holding back.
- **The fight:** Marshall and Sayu, whom the player controls, against "The Patriarch". He hits very hard, and that's all he does. She explains each of her four skills.
- **After:** she's vague about where she's been, and joins. From here on she can come along, and she's in free battle. Four of them now, and this was the strongest by far. To Blanche's, and home.

### Who they look like
**[N]** Most of the first four look like somebody one of you knows. The scenes are in `js/game/story-act1.js`; the details are suggestions **[?]**.

| Card | Known to | Who it looks like | Why the card fits |
|---|---|---|---|
| Magician | Purrsec | **[N]** The man who did magic tricks and gambled outside her shop, and borrowed forty dollars. A few months ago people said the mafia had killed him. She takes the forty out of his hat | Tricks at a folding table |
| High Priestess | Blanche | **[N]** Irene, a dear colleague who helped her through medical school. Died five years ago; Blanche wrote the obituary | She sits between the two pillars, and says nothing |
| Empress | Nobody | **[N]** A tall blonde woman in a dress covered in roses. Mr. Grenkov found her in the park | People do what she wants |
| Emperor | Nobody | A huge old man in armour and a red coat, with an axe | He waits by the pillars |

It was chance, the villain didn't choose them **[N]**.

## 4. V to XX, and the World

The place suits the card, out of the ones we already have.

| Day | Card | Called, until solved | Where | What you see | Its one trick |
|---|---|---|---|---|---|
| 5 | the Hierophant | The Vicar | The old chapel, behind the cemetery | A priest in black and red in front of an altar nobody uses, with a golden staff as tall as he is. Two men were kneeling in front of him, listening. | He knocks on the floor, and mends a little. |
| 6 | the Lovers | The Pair | Lantern Row, Old Town | A man and a woman hand in hand, stitched together at the fingers. Between the two of them they had one pair of red wings: his on one side, hers on the other. | They hit one after the other, hand in hand. |
| 7 | the Chariot | The Racer | The avenue, downtown | A young woman in leather and goggles, leaning on a big motorbike in the middle of an empty avenue. She looked as if she'd already won. | Very fast. She revs it, and next round she runs you down: Block. |
| 8 | Strength | The Tamer | The garden on Hollin Road | A boy in a red scarf, with one hand on the head of a lion. Neither of them was afraid of the other. | The lion bites (bleeding), and roars (you hit less hard). |
| 9 | the Hermit | The Hiker | The empty house on Hollin Road | An old man in a white hood, alone in an empty house, with a rucksack, a crooked stick and a big torch. He seemed to be looking for somebody. | His torch gets in your eyes. |
| 10 | the Wheel of Fortune | The Spinner | The great hall of the Vellgate | A woman in red and gold, spinning a golden wheel on one hand, under the station clock. Sometimes it was good for you, sometimes it wasn't. She didn't seem to mind which. | The wheel decides: a tap, a blow, a terrible blow, or luck for you or for her. Even she doesn't know. |
| 11 | Justice | The Headmistress | The Gryphon Quarter, at St. Cassian's | A stern woman in a dark red dress at the end of a school corridor, one hand on a golden sword. A pair of scales was embroidered on her skirt. | The more you've hurt her since her last turn, the harder she hits. |
| 12 | the Hanged Man | The Acrobat | The Chainer Street site | A man in striped trousers, hanging upside down from the scaffolding on a rope, with his arms out. He was having a lovely time. | He swings back, and next round he lands it: Block. |
| 13 | Death | The Constable | The old cemetery | A mounted policeman in black riot gear, on a white horse, riding round and round the graves. There was only a skull under the visor. Every clock nearby had stopped. | Slow, and every blow is a big one. |
| 14 | Temperance | The Sommelier | The Drowned Rat | A handsome blond man in a gold and black coat, behind the bar, pouring from one golden cup into another and back again. He never spilled a drop. | Mends himself a little, every round, unless he's silenced. |
| 15 | the Devil | The Landlord | The cellar on Hollin Road | A big, cheerful man in a fur coat, in a cellar, holding two people on gold chains. The collars were so loose that they could have slipped out of them. They didn't. | He gets into your head: your hands shake, and your blows go soft. |
| 16 | the Tower | The Stoker | The Town Hall | A man as big as a building, not moving, holding somebody up in the air at arm's length. The one he was holding was on fire, and never burned down. | He hits everybody at once. |
| 17 | the Star | The Swimmer | The square outside the Vellgate | A woman with long fair hair and a black swimsuit covered in stars, standing in the puddles outside the station at night. Everybody who saw her felt better. | She heals everybody, herself and you. She barely fights back. |
| 18 | the Moon | The Dog Walker | The back alleys, by the old arch | A round-faced man in a flat cap, grinning in the dark between a black dog and a white one. You could never be sure he was standing where you saw him. | Hard to hit, unless he's dazed. |
| 19 | the Sun | The Birthday Boy | The market, downtown | A small boy on a tricycle, waving a red flag twice his size, having the best day of his life. It was four in the morning, and it was noon. | **Nobody hurts him:** you play until he falls asleep. It gets hotter every round. |
| 20 | Judgement | The Bugler | The opened graves, in the old cemetery | A soldier in a red parade uniform, with a white flag with a red cross on his back, playing one long note over the old cemetery. Every opened grave was getting up to answer. | He takes a breath, and the next note hits everybody. The strongest since the Patriarch. |
| **21** | **the World** | | **Everywhere** | | **Game over** |

**From V on they're much simpler [N].** One figure each and one trick each. Nobody knows them. **All sixteen are in, from the user's three sheets**, with their fights; the words match the pictures.

**Two notes**
- There's already an enemy called **Hanged Man** (the eidolon on Hollin Road). A cheeky red herring: the new one is "The Acrobat" until it's solved.
- The Sun is a child, so nobody hurts him: the fight is a game, and at the end he's asleep on the handlebars (`gentle` in his data) **[?]**.

The morning after each of them, the radio, Wren or Blanche has something to say about it (`next` in `ARC`).

## 5. Clues from close answers

Each kind of near miss reminds him of one of these (`ARC_NEAR`, `ARC_CLUES`); a second try of the same kind gives another. None of them says the word.

1. **A receipt**, in a dead man's coat: black thread, twenty-two reels.
2. **A gravedigger:** "Took his time, whoever it was. Left the flowers how he found them."
3. **A witch**, beaten: "He doesn't come to our parties. He says we've no *discipline*. He folds his coat before he does anything."
4. **A page torn neatly from a book**, in Mr. Grenkov's handwriting: "...the traveller begins with nothing, and at the end he has the world."
5. **Gus:** "Fella at the bar laid his drinks in a row. Said he was putting them in order. There were twenty-one, and an empty glass at the front."
6. **A sketch** of the girl from the school. She's at the edge of a cliff, with a little dog. She has never owned a dog.
7. **Odette:** "My gran used to tell people's futures at the kitchen table. Half of it was pictures. She never liked it when the tower came up."
8. **An empty box**, long and narrow, the size of a hand, lined with purple silk. Something flat was kept in it.
9. **A child's drawing:** all the strange people in town, each one drawn in its own tall rectangle, like a window.
10. **Purrsec:** "someone bought a very old deck at auction. paid too much. 78 pieces, and he only wanted 22 of them. who does that."


## 6. Guessing

He types it himself, at home; the wrong and the close answers are his own thoughts (`ARC_NO`, `ARC_NEAR`). When it's right, he rings Blanche.

**Right:** he doesn't ring anybody. He runs to 9 Lantern Row (section 7).

## 7. The day he works it out (built, to the user's script [N], as far as it goes)

`js/game/story-last.js`. It happens **by day**, the same morning he gets it right. The party is Marshall, Mr. Grenkov and Blanche; whoever was along before is back afterwards.

**Who he is [N]: Will Parris.** An exorcist Blanche and Mr. Grenkov thought had died in the Confluence. (He was John's mentor: John says so himself, right at the end.) A witch used him in her ritual; she failed, and he was given this deformed life to do it again. (She's Winnie's sister: he only says "a witch".) He won't explain his plans. He only wanted as many corpses as he needed; now he'll make some more.

1. **The news [N].** Mr. Grenkov and Blanche, stuck (`stuck`). Marshall at the door. The empty room, the three of them talking: the four suits, the girl who is zero, and **the latest two he's met** (`LAST_WHY`: it changes with the day). Blanche is impressed; Mr. Grenkov is already thinking how to use it.
2. **The place [N].** School for a Fool, Town Hall for an Emperor, so: where would today's go? One for each (`LAST_PLACE`):

| | | | |
|---|---|---|---|
| V St. Aldric's, the old seminary | VI the registry office | VII the old racecourse | VIII the lion house |
| IX the lighthouse | X the fairground pier (the wheel) | XI the courthouse | XII Gallows Green |
| XIII the crematorium | XIV the old Temperance Hall | XV the Black Goat, a nightclub | XVI the old radio tower |
| XVII the observatory | XVIII the greyhound track | XIX the Palm House | XX the war memorial |

3. **The car, the hiding, the count of three [N]** (`cityday`, `river`, `river_man`), and his face, slowly (`will_face`). His eyes. The Confluence, said out loud for the first time, with the red miasma for a second.
4. **The first half [N]:** beams of the white light. He's **Metanoia**: strong against Mr. Grenkov, neutral against Blanche (no principle beats both of theirs). The easier of the two.
5. **Enough [N]** (`will_down`), and then his eyes (`will_eyes`).
6. **The second half [N]:** no principle, two dead who get up again as long as he stands, beams, the ground opening, a wall of the dead. From round 3 (sooner if it goes badly) **Mr. Grenkov and Blanche stop holding back**. Until that moment nobody can lose, and he can't go down.
7. **Four stars [N]** (`full_pair`, over the fight). The two of them talk: how much stronger they've got since the Confluence, and that it's time to show Will, and Marshall, what a four-star exorcist can do. Blanche says Mr. Grenkov is a candidate for a fifth.
8. **The rest of the fight [N].** They are different characters from here on (`grenkov_full` and `blanche_full`, with their own sheets and ★★★★): everybody is healed, Will's blows and the dead's land about half as hard, and the two of them get 5 SP back a round.
   - **Mr. Grenkov:** a wall in front of anyone (always resisted, three rounds), two walls that close on an enemy, unsteady ground (they miss more).
   - **Blanche:** takes the damage out of a friend or an enemy and carries it, gives it back harder to one or to all of them, and "Sharing the Burden" (everybody's faster).
9. **Will's last words [N]** (`will_dead`, the colour going out of it; his portrait is `will_last`): witchcraft for power, how foolish; the two most talented exorcists he ever saw are stronger still; and say hello to John.
10. **John [N]** (`avenue`, `john_street`, `john_rain1`, `john_rain2`, `john_photo`, `john_smile`): a little rain, John down the street, beckoning. The Confluence, and his mentor. The photo. "Thank you." Slow fade, end of chapter 4 and of act 1. The days are the player's again.

How strong he is grows with every day it took (`arcPower()`, 8% a day). Measured on Normal: somebody who uses the new skills well wins the second half whatever the day; somebody who hits whoever's nearest wins it in the first days, and mostly loses it after day 12.

**Will before the finale [N].** People mention him all through the story: Mr. Grenkov in chapter 2 (pointing at windows from a street corner), Winnie before the witches (good at hunting them), John and Isabella at the school (he'd have found the creature in the blink of an eye), John on his walk (his mentor), Blanche and Mr. Grenkov on day 3.

**The girl** inherits the ritual **[N]**. Nobody in the story knows, and nothing shows it: that's for act 2.

### The World (game over)

(The user's words and pictures. Built: `arcWorld()`)

> *The next morning does not come.*
> *The sky is as dark as it was at midnight. Intense rain, and a light blue miasma taking over the entire city.*
> *People go outside in despair, wondering what's happening. Soon, they see something rising into the sky.* (`world_rise`: the camera goes up with it, to its eyes)
> *Nobody knows what it is. A person? An angel? A daemon? A god?*
> *Soon, the entire sky has been taken by that figure.* (`world_sky`)
> *(black)* *Soon, all infernal creatures were purged from Raincourt. Together with the city itself, and all its inhabitants.*

**GAME OVER** (the card's name isn't said: he hasn't seen the pattern) · *Go back to the morning before it started* / *Main menu*

## 8. Art to ask for

Five at a time, in story order: ART-REQUESTS.md.

## 9. Still open
1. **Names**, for V. and for Winnie's sister. Not yet **[N]**.

## 10. What's built
Everything can be played (`js/game/story-act1.js`; the title screen's "Preview: end of act 1" jumps into it): the four scripted days, the morning to get ready, and days 5 to 20 one after the other, with the World and its way back.

All of it: days 1 to 20 (day 3 has no fight), the day he works it out, both halves of the fight, Will's death and John. Not written yet: the real names in the Codex, and act 2.
