# Act 1 finale: the stitched ones (working script)

A draft to argue with. Nothing here is in the game yet.
**[N]** = Nicolas's idea, fixed. **[?]** = a suggestion: keep it, change it or bin it.

## 1. The shape of it

| When | What happens |
|---|---|
| Mr. Grenkov's ranks, then two free days | **[N]** Free roam, as now |
| Day 1 | **[N]** I, the Magician. Story event |
| Day 2 | **[N]** II, the High Priestess. Story event |
| Day 3 | **[N]** III, the Empress. Story event |
| Day 4 | **[N]** IV, the Emperor. Story event, then the meeting at Blanche's: **free investigation** opens |
| Days 5 to 20 | **[N]** V to XX, a new one every morning. One guess per period of the day |
| Day 21 | **[N]** XXI, the World: game over |

That gives the player 16 days, so up to 48 guesses. The first guess can be made on the morning of V.
The free party is allowed all the way through **[N]**. The last fight is you, Blanche and Mr. Grenkov, at full power **[N]**.

### What the game has already planted (all of it is in there today)
- Chapter 3 is called **Fool's Errand**, and the girl is the Fool.
- Somebody has been **opening graves** in the old cemetery since chapter 3, and nobody knows who. That's where the parts come from **[?]**.
- A book in Mr. Grenkov's library has **several chapters missing, "torn out, neatly"**. Only somebody who had been in that library could have done it: an exorcist **[?]**.
- Blanche called the girl's stitches **the neatest she's ever seen**.
- Mr. Grenkov and Blanche feel like they're **holding back**. The last fight is where they stop.
- This chapter is called **Foundations**, and it turns on the Emperor, the card of order and foundations.

## 2. The rules

**The secret stays secret.** Until it's solved, no menu, name, objective or achievement says "tarot", "arcana" or a card's name. In fights they're all "???"; the Codex uses plain names (section 5). Once it's solved, the names change to the real ones.

**The tally [?].** Each one has a small ring of black thread hidden somewhere on it, with stitches across it. The Magician has one, the High Priestess two, and so on. The girl's ring has none: she's *zero*. That's why every hit on her did nothing. It tells the player "these are numbered, and it's a set", without saying which set.

**Going to see one.**
- From V on, each new one is a pin on the map for that day. It takes one period.
- You look, you get its hint, and you fight it.
- If you don't go, the next morning's news gives a vaguer hint, so nobody gets stuck by missing a day.
- From the Magician on they can be hurt, but nobody can read their principle.
- Beaten, they stop like a clock, and go to Blanche's. They're tough, but don't grow stronger each day **[N]**.

**Guessing [N].** A button on the map: **"I think I know what this is."** It opens a text box, once per period, and takes no time.
- Right if it contains `tarot`, `major arcana`, `major arcanas`, `arcana` or `arcanas`, in any capitals, anywhere in a sentence. One wrong letter ("tarrot", "arcanna") should count too **[?]**.
- Close answers get a nudge, not a win (section 6).

**Missions [N].** A finished mission *may* turn up a clue. Suggested: 40%, and 100% if the last two gave nothing **[?]**.

**The villain [N].** Weakest on day 5, stronger with every new one. Suggested: +6% health and attack per card, and a new move at X, XV and XX **[?]**. On day 20 he'd be about twice as strong as on day 5.

**The World [N].** Game over. The game keeps a copy of the save from the night of the Emperor, so "Try again" goes back there and never to a dead save **[?]**.

## 3. The four scripted days

Lines marked *(party)* are said by whoever is with you; if you're alone, they're skipped.

### Day 1. The Magician
**Home, morning. The phone.**

> **Blanche:** Sweetheart, are you dressed? Get dressed. There's another one.
> **Marshall:** Another what?
> **Blanche:** Stitches, darling. The same hand. I'd know that needlework anywhere by now.
> **Marshall:** ...Where?
> **Blanche:** The market. He's put up a table.
> **Marshall:** He's *selling* something?
> **Blanche:** I didn't stay to ask. Take whoever you like, but take somebody.

**The market. A crowd, clapping. A man in a red coat behind a folding table.**

> *On the table: a cup, a knife, a stick and a coin. He keeps putting them in a row, and the row keeps changing.*
> *One arm points at the sky. The other points at the ground. There are stitches at both wrists, and the hands don't match.*
> **Marshall:** (They think it's a show.)
> **Winnie** *(party)*: Ooh, he's good! ...Oh. Oh, no. He's not doing a trick, is he?
> **Kaz** *(party)*: Mm. Sorry, everyone. Show's over. Mind the step.
> **Isabella** *(party)*: Clear the street. Now, please.
> **John** *(party)*: That is not a man.
> *He looks up. He picks up the knife, and it's a coin. He picks up the coin, and it's burning.*

**Fight.** He uses a different object each round: cup (heals), knife (cuts), stick (hits hard), coin (shields). What he'll use next shows on the table.

**After, at Blanche's.**

> **Blanche:** Four people. At least. The hands are from two different ones.
> **Blanche:** And this was under the collar. A little ring of black thread, with one stitch across it.
> **Marshall:** Like a signature?
> **Blanche:** I thought so. So I went back and looked at our girl. She has the ring, behind her ear.
> **Marshall:** And the stitch?
> **Blanche:** No stitch. Just the ring.

### Day 2. The High Priestess
**Blanche's back room, morning. The girl is awake, sitting on the edge of the bed. She has never spoken.**

> **Blanche:** She woke up at four and hasn't moved since. She's looking at that wall.
> **Marshall:** What's behind the wall?
> **Blanche:** Eleven miles of city, darling.
> *Purrsec texts: "library on Quill Street. everyone inside stopped talking an hour ago. not a normal amount of quiet."*

**The reading room.** *(Quill Street is a new name [?])*

> *Forty people, all sitting, all silent, all alive. At the far end, between two pillars, one black and one white, a woman in blue sits with a scroll in her lap.*
> **Marshall:** Hello?
> *Your mouth moves. Nothing comes out.*
> *She rolls up the scroll before you can read it, as if you'd been rude.*

**Fight.** Everyone on your side is silenced: no oath skills until one of the pillars is broken. She does very little herself; she writes down what you do, and does it back.

> **Marshall:** (Finally. Sound.)
> **Isabella** *(party)*: She was guarding something. There is nothing here to guard.
> **John** *(party)*: I did not mind the quiet.
> **Blanche** *(phone)*: Let me guess. A ring, and two stitches.
> **Marshall:** Inside her sleeve. How did you know?
> **Blanche:** Because I can count, sweetheart, and I don't like where it's going.

### Day 3. The Empress
**The park, in the wrong season. Wheat, waist high, where there was grass last night.**

> **Marshall:** This was a car park on Tuesday.
> **Kaz** *(party)*: Mm. It's quite nice, really. That's what worries me.
> *In the middle, on a sofa somebody threw out, sits a woman in a crown of little lights. Things are growing out of the cushions.*
> *She smiles at you the way Blanche does. That's the worst part.*

**Fight.** She heals and grows helpers out of the wheat. Fire clears the wheat. The longer it takes, the more of it there is.

> **Blanche:** Three stitches. In the hem.
> **Blanche:** I keep thinking about who sews like this. It isn't cruel work. It's *careful*. Whoever it is, they're proud of them.

### Day 4. The Emperor
**Grenkov's door. For once, he comes out.**

> **Marshall:** You're outside.
> **Grenkov:** I am aware of it. I do not care for it.
> **Grenkov:** There is a man sitting in the middle of the Vellgate. He has told the trains to stop. They have stopped.

**The great hall. Every passenger stands in neat rows. On a throne made of luggage: an old man in armour, a ram's head on each arm of the chair.**

> **Marshall:** What does he want?
> **Grenkov:** Order. Look at them. It is very tidy.
> **Winnie** *(party)*: I hate it! Somebody untidy something!
> *He lifts one finger. Forty people take one step towards you, all with the same foot.*

**Fight.** He doesn't leave the throne. Each round he gives an order ("Stand", "Kneel", "Strike") that you can see coming: Block, or break it by staggering him.

**That night. Blanche's office. Four of them under sheets, and the girl, awake, in the corner. Everyone is there.**

> **Blanche:** Four stitches. So. One a day, and they're numbered.
> **Isabella:** Five, with the girl.
> **Blanche:** Five with the girl. And she's *nothing*. She's where the counting starts.
> **Winnie:** So somebody's making a set! What's it a set OF?
> **John:** That is the question.
> **Kaz:** Mm. And how many are in it?
> *Nobody has an answer to that one.*
> **Grenkov:** The seams. Show me the seams.
> *He bends over the old man's hand for a long time. When he stands up again he looks every year of his age.*
> **Grenkov:** This is a witch's work. But the hand was taught by one of us.
> **Marshall:** An exorcist did this?
> **Grenkov:** Somebody who used to be one. **(his story: to be written, section 7)**
> **Blanche:** Every one he finishes, I can feel it, like a door opening a bit more. He's getting stronger, Grigori.
> **Grenkov:** Yes. Then we do not wait for the last one.
> **Grenkov:** Apprentice. You have seen all of them, and you have the freshest eyes. Work. Look. When you believe you know what this is, say so. If you are wrong, we lose a little pride. If you are silent, we lose the city.

**On screen:** the objective becomes *What are they?*, with the row of stitches so far. The guess button appears.

## 4. V to XX, and the World

One each morning. The place always fits the card, so once it's solved you can work out **where the next one will be**, and that's how you catch him **[?]**.

| Day | Card | Codex name until solved | Where | What you see (the hint) | The fight |
|---|---|---|---|---|---|
| 5 | V Hierophant | The Man with the Keys | A church in Old Town | A robed man, two crossed keys, two fingers raised. Two men kneel to him and won't get up. | The kneeling two take his hits for him. Get them out of the way first. |
| 6 | VI Lovers | The Pair | The canal bridge | Two people holding hands, stitched together at the palm. A paper angel hangs over them. They're sorry about this. | Two at once. If one falls and the other doesn't within a round, it gets up. |
| 7 | VII Chariot | The Driver | The ring road | A man standing in a car with no roof, pulled by one black dog and one white. No reins. | Very fast. Winds up a charge: Block, or stop a dog. |
| 8 | VIII Strength | The Gentle One | The closed zoo | A woman holding a lion's jaws shut with her bare hands. Neither of them is trying hard. | Leave the woman alone and the lion is loose. Hit her, and she lets go. |
| 9 | IX Hermit | The Old Man with the Lamp | The rail tunnels | A grey cloak, a stick, a lamp with a star in it. He walks away from everybody. | Dark: most hits miss unless you put out his lamp, or he lifts it. |
| 10 | X Wheel of Fortune | The Wheel | The old funfair | A big wheel turning by itself, with creatures riding it. Whoever's on top is laughing. | It spins each round: good for you, bad for you, or it swaps your health bars' order. |
| 11 | XI Justice | The Judge | The courthouse steps | A crowned woman, a sword in one hand, scales in the other. She isn't blindfolded. | Gives back exactly what you do to her. Small hits, or a very good Block. |
| 12 | XII Hanged Man | The Calm One | A tree in the park | Hanging upside down by one foot, one leg crossed over. A light round his head. He looks happy. | Does nothing for three rounds, then everything at once. |
| 13 | XIII Death | The Rider | The old cemetery | A rider in black armour on a white horse, a white rose on the flag. The clocks have all stopped. | Marks someone, and in three rounds they fall. Beat her or take the mark off. |
| 14 | XIV Temperance | The Pourer | The waterworks | Someone with wings, one foot in the water, pouring from one cup into another. Not a drop falls. | Evens out everybody's health, over and over. Burst damage. |
| 15 | XV Devil | The Landlord | A nightclub cellar | A horned man on a block, and two people on long chains. The chains are loose. They could leave. | Turns a companion against you for a round. |
| 16 | XVI Tower | The Falling Ones | The unfinished high-rise | Lightning strikes the top, out of a clear sky. Two figures fall from it. Then they climb back up. | A timer: the building comes down in six rounds. |
| 17 | XVII Star | The Girl with the Jugs | The reservoir, at night | She kneels, pouring one jug into the water and one on the ground. One big light above her, and seven small. | Heals everyone, you too. She doesn't want to fight. |
| 18 | XVIII Moon | The Howling | The river path | A dog, a wolf, and something with claws coming up out of the water, all looking up. | Nobody is who they look like: names and faces are swapped. |
| 19 | XIX Sun | The Child on the Horse | The sunflower field by the ring road | A small child on a white horse, waving a red flag. It's four in the morning, and it's noon. | So bright that everybody burns a little each round. |
| 20 | XX Judgement | The Trumpet | The old cemetery, again | Somebody blows a horn, and every grave that was opened answers. | Waves of the dead, then the one with the horn. |
| **21** | **XXI World** | | **Everywhere** | **Game over** | |

**Two notes**
- There's already an enemy called **Hanged Man** (the eidolon on Hollin Road). It could be a cheeky red herring. I'd keep it, since the new one is "The Calm One" until it's solved.
- The Sun is a child, so I'd have that one *not* be a fight: you talk it down from the horse **[?]**. The same could work for the Star.

### If you didn't go: the morning after
- **Radio:** "...and police have no explanation for the car found on the ring road, with no engine, no driver, and two very tired dogs."
- **Wren (text):** "A MAN HUNG UPSIDE DOWN IN THE PARK ALL DAY AND WHEN THEY GOT HIM DOWN HE SAID THANK YOU. I'm on it!!"
- **Blanche:** "Eleven stitches, darling. I've started to dread arithmetic."

(One per card, to be written once the list is settled.)

## 5. Clues from missions

Found in any order. The first ones are about *numbers and a set*, the later ones about *cards*. None of them says the word.

1. **A receipt**, in a dead man's coat: black thread, twenty-two reels.
2. **A gravedigger:** "Took his time, whoever it was. Left the flowers how he found them."
3. **A witch**, beaten: "He doesn't come to our parties. He says we've no *discipline*."
4. **A page torn neatly from a book**, in Mr. Grenkov's handwriting: "...the traveller begins with nothing, and at the end he has the world."
5. **Gus:** "Fella at the bar laid his drinks in a row. Said he was putting them in order. There were twenty-one, and an empty glass at the front."
6. **A sketch** of the girl from the school. She's at the edge of a cliff, with a little dog. She has never owned a dog.
7. **Odette:** "My gran used to tell people's futures at the kitchen table. Half of it was pictures. She never liked it when the tower came up."
8. **An empty box**, long and narrow, the size of a hand, lined with purple silk. Something flat was kept in it.
9. **A child's drawing:** all the strange people in town, each in its own rectangle, with a number at the top.
10. **Purrsec:** "someone bought a very old deck at auction. paid too much. 78 pieces, and he only wanted 22 of them. who does that."

Clue 10 is close to giving it away, so it only turns up from day 12 **[?]**.

## 6. Guessing

**The button:** *"I think I know what this is."* → *What are they?* → the player types → Blanche, on speaker, with Mr. Grenkov in the background.

**Wrong**
> **Blanche:** Hm. No, I don't think so, sweetheart. Keep looking.
> **Grenkov:** No.
> **Blanche:** He means "good try".
> **Grenkov:** I mean no.

> **Grenkov:** Write that one down, apprentice. So that you do not say it again.

> **Blanche:** I'd love that to be it. It would be so much *simpler*.

**Close**

| They typed | They get |
|---|---|
| cards, deck, card game | **Blanche:** Cards? ...What sort of cards, darling? |
| fortune, future, fortune teller | **Grenkov:** Told with what, apprentice? |
| numbers, a set, 21, 22 | **Blanche:** Yes, but a set of *what*? |
| zodiac, horoscope, astrology | **Grenkov:** You are in the right shop. It is the wrong shelf. |
| witch, exorcist | **Blanche:** That's who, sweetheart. We need *what*. |
| daemon, eidolon, teran | **Grenkov:** If it were so easy I would be at home. |
| fool, magician, or any card's name | **Blanche:** Say that again. Slowly. And then say the *rest* of them. |
| nothing at all | **Blanche:** Hello? Darling? You're breathing at me. |

**Right**
> **Marshall:** It's tarot. The major arcana. The girl's the Fool. She's zero.
> *Nobody says anything. On the other end, a cup is put down very slowly.*
> **Grenkov:** The Magician. The High Priestess. The Empress. The Emperor.
> **Blanche:** Oh, you clever, clever boy.
> **Marshall:** There are twenty-two. The last one's the World.
> **Grenkov:** Then we know what he is making. And we know what comes next.
> **Marshall:** *(the next card)*. So where would you put *(the next card)*?
> **Grenkov:** Where he will be tonight. Come to Blanche's, apprentice. Bring nobody.
> **Marshall:** Nobody? Shouldn't we bring *everybody*?
> **Blanche:** He's right, sweetheart. Not for this one. This one's ours.

The two bracketed lines change with the day. Solved on day 5, it's a stroke of genius and they say so. Solved on day 20, there's no time left for compliments.

## 7. The last night

**Where:** I'd suggest **the mausoleum in the old cemetery [?]**. It's where the graves were opened, and the picture and the fight place already exist.

> *A table, a lamp, and a very neat row of needles. He's sewing. He doesn't look up.*
> **Villain:** You've let your tea go cold, Grigori.
> **Grenkov:** I always do.
> **Villain:** Blanche. You look tired.
> **Blanche:** I've had four of your people on my table, and a frightened girl who doesn't know what she is. *Tired* isn't the word, darling.
> *You've never heard her say it like that.*
> **Villain:** **(why he left, what he wants: to be written)**
> **Marshall:** You tore the pages out of the book.
> **Villain:** Ah. So he reads, this one.

**The moment they stop holding back**

> **Grenkov:** Blanche.
> **Blanche:** I know. I've already sent the neighbours home.
> **Grenkov:** Apprentice. You once asked how many stars.
> *He takes off his coat, folds it, and puts it down somewhere clean.*
> **Grenkov:** Count.

- Their names change from ★★★+ to their true rank, the only time it's ever shown. **How many? You decide: four or five.**
- Their stats and skills get a "full power" version for this fight only.
- They must not win it for the player. Suggested: the villain always has one thing only Marshall can break, because he was never written into the set **[?]**.

**The ending:** open. See the questions below.

### The World (game over)

> *You wake up, and it's quiet. No traffic. No rain. The rain has stopped halfway down.*
> *Your phone has one message, from Blanche. It says "Sweetheart", and nothing after it.*
> *Outside, everyone in Raincourt stands in a ring, holding hands, all the way round the river. There's one gap.*
> *It's exactly your size.*

**GAME OVER · THE WORLD** · *Go back to the night of the Emperor* / *Main menu*

## 8. Art to ask for

**Needed for the story**
1. The villain: sheet, faces, splash
2. I to IV: a fight sprite each, and a scene picture each (the Magician at his table matters most)
3. The girl, awake
4. Grenkov and Blanche at full power: one splash each
5. The World: one picture

**Nice to have**
6. V to XX: a fight sprite each. Sixteen is a lot, so they could come in batches; a day without art can use text and the place's picture until then
7. New places: market, library reading room, wheat field. Everything else can borrow a place the game already has
8. The twenty-two cards themselves, for the Codex once it's solved

## 9. What I need from you
1. **The villain:** name, why he left, what the World would give him, and what he was to Grenkov and Blanche.
2. **The girl:** what happens to the Fool at the end? She's zero, the only one who isn't on his side. She could be the key to beating him.
3. **The true ranks** of Grenkov and Blanche.
4. **The tally of stitches:** in or out? It makes the mystery fairer, and easier.
