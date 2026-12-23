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

**Right**
> **Marshall:** It's tarot. The major arcana. The girl's the Fool. She's zero.
> *Nobody says anything. On the other end, a cup is put down very slowly.*
> **Grenkov:** The Magician. The High Priestess. The Empress. The Emperor.
> **Blanche:** Oh, you clever, clever boy.
> **Marshall:** There are twenty-two. The last one's the World.
> **Grenkov:** Then we know what he is making. And we know what comes next.
> **Marshall:** *(the next card)*. So where would you put *(the next card)*?
> **Grenkov:** Where he will be tonight. Come to Blanche's, apprentice. Bring nobody. And say nothing to John.
> **Marshall:** Why not John?
> **Blanche:** Because if we're wrong, he never needs to know we thought it. And if we're right... This one's ours, sweetheart.

The two bracketed lines change with the day. Solved on day 5, it's a stroke of genius and they say so. Solved on day 20, there's no time left for compliments.

## 7. The last night

**Who he is [N]:** an exorcist Blanche and Mr. Grenkov thought had died ten years ago. He was **John's mentor**. He's stitched up too. No name yet: he's **V.** below.

**What he wants [N]:** he believes the ritual will make him powerful enough to destroy every infernal creature in the world. He isn't cruel. He watched every exorcist in Raincourt die, and he wants it never to happen again, whatever it costs.

**No hooks yet [N].** Nothing in act 1 hints at who stitched him, or that the ritual is older than he is (LORE.md).

**Where:** I'd suggest **the mausoleum in the old cemetery [?]**. It's where the graves were opened, and the picture and the fight place already exist.

> *A lamp. A table. A coat, folded, on the only clean stone. A man with his back to you, sewing. He doesn't look up.*
> **V.:** You've let your tea go cold, Grigori.
> **Grenkov:** I always do.
> **V.:** And Blanche. You look tired.
> **Blanche:** We buried you.
> **V.:** You buried a coat. It was a good coat. I was sorry to lose it.
> *He turns round. The seams start at his collar and go all the way up. They're the same stitches. They're just older.*
> **Marshall:** (Him too.)
> **Grenkov:** Ten years.
> **V.:** Is it? I stopped counting years. I had other things to count.
> **Blanche:** John *watched you die*.
> *For the first time, the needle stops.*
> **V.:** ...How is he?
> **Grenkov:** He walks.
> **V.:** Yes. He would.
> **Blanche:** Those were *people*.
> **V.:** They were dead. I never took anybody who wasn't.
> **Blanche:** That's not a no, is it? That's what you tell yourself.
> **V.:** How many are there now, Grigori? Down there, in the streets. Every night. You lay one to rest, and two get up.
> **Grenkov:** I do not count them.
> **V.:** I do. When this is finished I'll be strong enough to end them. Not here. Not tonight. *Everywhere*. Every last one, all over the world, and nobody will ever have to stand in a room and watch again.
> *He means it. That's what makes the room so cold.*
> **Marshall:** And the city? Everybody in the ring?
> **V.:** ...Twenty-two, boy. And then nobody, ever again. I did the sum. You would, too.
> **Grenkov:** We taught you that sum. It was wrong then.
> **Marshall:** You tore the pages out of the book.
> **V.:** Ah. This one reads. How long has he been sworn, Grigori?
> *Mr. Grenkov doesn't answer.*
> **V.:** And still alive. Well done, boy.

That last line echoes Mr. Grenkov's whisper from the rank scene. It isn't explained, only repeated. The *word* "Confluence" isn't said either: "ten years" is enough for now **[?]**.

**The moment they stop holding back**

> **Grenkov:** Blanche.
> **Blanche:** I know. I've already sent the neighbours home.
> **Grenkov:** Apprentice. You once asked me how many more than three.
> *He takes off his coat, folds it, and puts it down somewhere clean. Exactly the way the other coat is folded.* **[?]**
> **Grenkov:** Count.

- Both names change to **★★★★ [N]**. It's the only time in act 1 their real rank shows. Mr. Grenkov is applying for his fifth.
- Their stats and skills get a "full power" version for this fight only.
- They must not win it for the player. Suggested: Marshall is the one person V. never planned for, so only he can cut the thread that keeps pulling V. back together **[?]**.

**He falls**

> *The thread goes, all at once, from the collar down.*
> **V.:** Not finished.
> **Grenkov:** No.
> *He looks almost relieved.*
> **V.:** Tell John I'm... no. Don't tell him anything.

**Blanche's office, the same moment.** Nobody is there except the girl.

> *She's asleep. The lamps all lean towards her. (They did that in the school corridor, too.)*
> *Every seam on her lights up, white, one after another, until there's no dark left in the room.*
> *Then it goes out. She opens her eyes.*
> *She sits up, and looks at her own hands as if somebody had just given them to her.*

The Fool **inherits the ritual [N]**. Nobody in the story knows yet; only the player does. She's kept for act 2 **[N]**. *(Does showing this count as a hook? If so it goes, and the act ends on John.)* **[?]**

**Last scene [?].** Morning, outside 9 Lantern Row. John is standing by the green door, where Marshall first met him.

> **John:** You went somewhere last night.
> **Marshall:** ...Yeah.
> **John:** Without me.
> *You've never wanted to lie to somebody less.*
> **Marshall:** John...
> **John:** I know the knot.
> *He puts up his collar.*
> **John:** Good morning.
> *He walks. This time, you don't follow him.*

**END OF ACT 1**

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
2. Whether the girl's last scene (section 7) stays in act 1.

## 10. What's built
Everything up to the right answer can be played (`js/game/story-act1.js`; the title screen's "Preview: end of act 1" jumps into it): the four scripted days, the morning to get ready, and days 5 to 20 one after the other, with the World and its way back.

Days 1 to 20 are complete, with their pictures and fights (day 3 has none). Not built yet: the last night, the ending, the game over picture, and the real names in the Codex. They wait for the art.
