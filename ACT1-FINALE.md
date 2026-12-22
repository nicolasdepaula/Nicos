# Act 1 finale: the stitched ones (working script)

A draft to argue with. Nothing here is in the game yet. The secrets behind it are in LORE.md.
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
- Chapter 3 is called **The Fool's Errand**, and the girl is the Fool.
- Somebody has been **opening graves** in the old cemetery since chapter 3, and nobody knows who. That's where the parts come from **[?]**.
- A book in Mr. Grenkov's library has **several chapters missing, "torn out, neatly"**. Only somebody who had been in that library could have done it: an exorcist, years ago, when he was still welcome **[?]**.
- Blanche called the girl's stitches **the neatest she's ever seen**.
- Mr. Grenkov and Blanche feel like they're **holding back**. The last fight is where they stop.
- Marshall asked **John** if the people he buries stay buried. John said: "Sometimes."
- This chapter is called **The World on a String**: the last card, and the thread. With chapter 3's "The Fool's Errand", the two titles are the first and the last of the twenty-two.

## 2. The rules

**The secret stays secret.** Until it's solved, no menu, name, objective or achievement says "tarot", "arcana" or a card's name. In fights they're all "???"; the Codex uses plain names (section 5). Once it's solved, the names change to the real ones.

**No numbers on them [N].** Nothing on the creatures says they're numbered. The clues are what they look like, the order they come in, and what missions turn up. Marshall only realises the girl is *zero*, the reason nothing could hurt her, when the player gets it right.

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

### Day 3. The Empress
**Built, to the user's script [N], up to where he left off:** Marshall tries to find the pattern by himself (a very vague clue: they look arranged, like a small picture you'd hold). Kaz rings in the commercial district: everyone to Mr. Grenkov's. Isabella went out to investigate and hasn't been back; John is out of reach (neither can join that day). Why is Sayu never around? Kaz: she beats to her own drum. Winnie: she'll show up when you least expect it and most need it. Marshall remembers the prologue. **The rest is still to come;** for now Mr. Grenkov only says that the next one is in the park, which leads into the older draft below.

**The park, in the wrong season. Wheat, waist high, where there was grass last night.**

> **Marshall:** This was a car park on Tuesday.
> **Kaz** *(party)*: Mm. It's quite nice, really. That's what worries me.
> *In the middle, on a sofa somebody threw out, sits a woman in a crown of little lights. Things are growing out of the cushions.*
> *She smiles at you the way Blanche does. That's the worst part.*

**Fight.** She heals and grows helpers out of the wheat. Fire clears the wheat. The longer it takes, the more of it there is.

> **Blanche:** Three, now. All different, and all the same.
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

> **Blanche:** One a day. Four days, four of them.
> **Isabella:** Five, with the girl.
> **Blanche:** Five with the girl. And not one of them like another.
> **Winnie:** A showman, a librarian, a lady with a garden, and a grumpy king. It's like the start of a joke!
> **Marshall:** One of us knew every one of them. Purrsec, Blanche, Mr. Grenkov. Me.
> **Grenkov:** It is an old city, apprentice. If you stay in it long enough, you know its dead.
> **John:** The faces are chance. The rest is not.
> **Kaz:** Mm. No. Somebody's making them in order.
> **Isabella:** Then there is an end to it.
> *Nobody likes the sound of that.*
> **Grenkov:** The seams. Show me the seams.
> *He bends over the old man's hand for a long time. Blanche looks too. Then they look at each other, and something goes across the room between them that you're not meant to see.*
> **Grenkov:** This is a witch's work. But the hand was taught by one of us.
> **Marshall:** An exorcist did this?
> **Grenkov:** Somebody who used to be one.
> **Winnie:** Who?
> **Blanche:** Nobody, darling. Nobody living.
> *She says it to Winnie, but she's looking at John. John is looking at the hand.* **[?]**
> **Blanche:** Every one he finishes, I can feel it, like a door opening a bit more. He's getting stronger, Grigori.
> **Grenkov:** Yes. Then we do not wait for the last one.
> **Grenkov:** Apprentice. You have seen all of them, and you have the freshest eyes. Work. Look. When you believe you know what this is, say so. If you are wrong, we lose a little pride. If you are silent, we lose the city.

**On screen:** the objective becomes *What are they?*, with a picture of each one found so far. The guess button appears.

**Built, with the user's pictures:** I (the Showman). At half health he hides which things are next, but never how many are left. The rest still show a card where the fight goes.

### Who they look like
**[N]** Most of the first four look like somebody one of you knows. The scenes are in `js/game/story-act1.js`; the details are suggestions **[?]**.

| Card | Known to | Who it looks like | Why the card fits |
|---|---|---|---|
| Magician | Purrsec | **[N]** The man who did magic tricks and gambled outside her shop, and borrowed forty dollars. A few months ago people said the mafia had killed him. She takes the forty out of his hat | Tricks at a folding table |
| High Priestess | Blanche | **[N]** Irene, a dear colleague who helped her through medical school. Died five years ago; Blanche wrote the obituary | She sits between the two pillars, and says nothing |
| Empress | Mr. Grenkov | The woman who fed the whole street, and gave him the teapot (the "old friend" from his bond scene) | She looked after everybody |
| Emperor | Marshall | His old boss, from whichever job the player picked at the start. Same face, a different memory for each job | Rules, order, and no thanks |

From day 3 on Mr. Grenkov is out searching **[N]**: he calls everybody to his place on day 3, and fetches Marshall himself on day 4.
At the meeting Marshall notices that one of them knew every one. Mr. Grenkov says it's an old city. He's right: **it was chance, the villain didn't choose them [N]**.

## 4. V to XX, and the World

One each morning. The place always fits the card, so once it's solved you can work out **where the next one will be**, and that's how you catch him **[?]**.

| Day | Card | Codex name until solved | Where | What you see (the hint) | The fight |
|---|---|---|---|---|---|
| 5 | V Hierophant | The Man with the Keys | A church in Old Town | A robed man, two crossed keys, two fingers raised. Two men kneel to him and won't get up. | His two listeners take the first hits for him. |
| 6 | VI Lovers | The Pair | The canal bridge | Two people holding hands, stitched together at the palm. A paper angel hangs over them. They're sorry about this. | Two at once: beat them in the same round, or the first gets up again. |
| 7 | VII Chariot | The Driver | The ring road | A man standing in a car with no roof, pulled by one black dog and one white. No reins. | Always goes first. Every third round he charges: Block it. |
| 8 | VIII Strength | The Gentle One | The closed zoo | A woman holding a lion's jaws shut with her bare hands. Neither of them is trying hard. | Hits very hard, but only if she was hit the round before. |
| 9 | IX Hermit | The Old Man with the Lamp | The rail tunnels | A grey cloak, a stick, a lamp with a star in it. He walks away from everybody. | Hard to hit while his lamp is lit. |
| 10 | X Wheel of Fortune | The Wheel | The old funfair | A big wheel turning by itself, with creatures riding it. Whoever's on top is laughing. | Each round it lands on good luck or bad, for everybody. |
| 11 | XI Justice | The Judge | The courthouse steps | A crowned woman, a sword in one hand, scales in the other. She isn't blindfolded. | Gives back half of what she takes. Small hits, or Block. |
| 12 | XII Hanged Man | The Calm One | A tree in the park | Hanging upside down by one foot, one leg crossed over. A light round his head. He looks happy. | Does nothing for two rounds, then hits everybody. |
| 13 | XIII Death | The Rider | The old cemetery | A rider in black armour on a white horse, a white rose on the flag. The clocks have all stopped. | Marks one of you. Two rounds later, a very big blow lands on them. |
| 14 | XIV Temperance | The Pourer | The waterworks | Someone with wings, one foot in the water, pouring from one cup into another. Not a drop falls. | Heals a little every round. |
| 15 | XV Devil | The Landlord | A nightclub cellar | A horned man on a block, and two people on long chains. The chains are loose. They could leave. | One of yours can lose a turn, staring. |
| 16 | XVI Tower | The Falling Ones | The unfinished high-rise | Lightning strikes the top, out of a clear sky. Two figures fall from it. Then they climb back up. | Hits everybody, a little harder every round. |
| 17 | XVII Star | The Girl with the Jugs | The reservoir, at night | She kneels, pouring one jug into the water and one on the ground. One big light above her, and seven small. | Heals everybody a little, you too. Barely fights back. |
| 18 | XVIII Moon | The Howling | The river path | A dog, a wolf, and something with claws coming up out of the water, all looking up. | Your blows can land on somebody else. |
| 19 | XIX Sun | The Child on the Horse | The sunflower field by the ring road | A small child on a white horse, waving a red flag. It's four in the morning, and it's noon. | So bright that everybody burns a little each round. |
| 20 | XX Judgement | The Trumpet | The old cemetery, again | Somebody blows a horn, and every grave that was opened answers. | Calls up one of the dead, once, then fights beside it. |
| **21** | **XXI World** | | **Everywhere** | **Game over** | |

**From V on they're much simpler [N].** One figure each and one trick each. Nobody knows them, and they need no picture of a place: a sheet is enough. Anything bigger round them (the lion, the dogs, the wheel, the tower) is told in the words, not drawn.

**Two notes**
- There's already an enemy called **Hanged Man** (the eidolon on Hollin Road). It could be a cheeky red herring. I'd keep it, since the new one is "The Calm One" until it's solved.
- The Sun is a child, so I'd have that one *not* be a fight: you talk it down from the horse **[?]**. The same could work for the Star.

### If you didn't go: the morning after
- **Radio:** "...and police have no explanation for the car found on the ring road, with no engine, no driver, and two very tired dogs."
- **Wren (text):** "A MAN HUNG UPSIDE DOWN IN THE PARK ALL DAY AND WHEN THEY GOT HIM DOWN HE SAID THANK YOU. I'm on it!!"
- **Blanche:** "That's another bed gone, darling. I'm putting them in the corridor."

(One per card, to be written once the list is settled.)

## 5. Clues from missions

Found in any order. The first ones are about *numbers and a set*, the later ones about *cards*. None of them says the word.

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

> *You wake up, and it's quiet. No traffic. No rain. The rain has stopped halfway down.*
> *Your phone has one message, from Blanche. It says "Sweetheart", and nothing after it.*
> *Outside, everyone in Raincourt stands in a ring, holding hands, all the way round the river. There's one gap.*
> *It's exactly your size.*

**GAME OVER · THE WORLD** · *Go back to the night of the Emperor* / *Main menu*

## 8. Art to ask for

Five at a time, in story order: ART-REQUESTS.md.

## 9. Still open
1. **Names**, for V. and for Winnie's sister. Not yet **[N]**.
2. Whether the girl's last scene (section 7) stays in act 1.

## 10. What's built
Everything up to the right answer can be played (`js/game/story-act1.js`; the title screen's "Preview: end of act 1" jumps into it): the four scripted days, the meeting at Blanche's, V to XX on the map with their hints and the morning-after news, the guess box, the clues, and the World with its way back. It's in the game like everything else: the whole of act 1 goes out together when it's done.

Days 1 and 2 are complete, with their pictures and fights. Days 3 and 4 are still my drafts. Not built yet: the other fights (each shows a card with its idea, and you win), the last night, the ending, and the real names in the Codex. They wait for the art.
