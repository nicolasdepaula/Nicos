// Downtown Exorcist · js/game/bonds10.js
// SPOILERS. Ten hearts: what happens then, from the user's ideas. NOT IN THE GAME YET: hearts six to ten open later in the story (tenOpen(), city.js), and nothing calls bondTen() but the tests.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// Still to come, from the user: Purrsec, Wren, Billy, Winnie, John and Sayu, what each one earns you, and the pictures (these are cards: tools/build_placeholders.py).
const TEN_ART = { grenkov: 'aff10_grenkov', isabella: 'aff10_isabella', blanche: 'aff10_blanche', kaz: 'aff10_kaz' };
P.affTen = {
  // Mr. Grenkov: a film, and the trouble with tickets
  grenkov: () => [[
    ['narr', '', `The old cinema on the square is showing a film with sword fights in it. You knock at 9 Lantern Row and ask Mr. Grenkov if he'd like to go.`],
    ['grenkov', 'calm', `I would like to very much. I cannot.`],
    ['hero', 'stern', `You're busy?`],
    ['grenkov', 'stern', `There are tickets.`],
    ['narr', '', `He says it the way other people say "there are wolves".`],
    ['hero', 'smile', `I'll buy yours. Like the teaset.`],
    ['grenkov', 'calm', `The teaset I look after. Nobody can look after a ticket. They tear it in half at the door. For the length of the film, I would own a seat.`],
    ['hero', 'shock', `You can't own a SEAT?`],
    ['grenkov', 'calm', `Films. Trains. The museum, except on the first Sunday of the month. If there is an admission to pay, it is not for me. I have seen a great many first Sundays.`],
    ['narr', '', `You walk down to the square anyway, just to look at the posters.`, () => setArt(TEN_ART.grenkov, 900)],
  ], { ask: 'What do you say?', opts: [
    [`That's a really tricky oath.`, 'stern', [['grenkov', 'grin', `Yes. It is supposed to be.`]]],
    [`Couldn't you have sworn something easier?`, 'grin', [['grenkov', 'stern', `Of course. I could have given up turnips.`]]],
    [`When did you last see a film?`, 'stern', [['grenkov', 'calm', `It had no sound. I understand they have fixed that.`]]],
  ] }, [
    ['grenkov', 'calm', `The tougher the oath, the stronger the exorcist. An oath that costs you nothing gives you nothing back.`],
    ['hero', 'stern', `So you're this strong because you can't go to the cinema.`],
    ['grenkov', 'calm', `Among other things.`],
    ['narr', '', `You both look at the poster. A man with a sword is swinging from a chandelier. Mr. Grenkov looks at it for rather a long time.`],
    ['hero', 'stern', `...So the problem's the paying. Not the film.`],
    ['grenkov', 'squint', `Correct.`],
    ['hero', 'grin', `And there's a fire door round the back.`],
    ['narr', '', `Mr. Grenkov looks at the box office. He looks at the alley. He buttons up his good coat.`],
    ['grenkov', 'calm', `I did not hear you say that, apprentice. Walk faster.`],
    ['narr', '', `The fire door is locked. Then he puts his hand on it, and the wall next to it isn't quite where it was.`, () => sfx('thud')],
    ['narr', '', `Back row. The dark, the dust, somebody else's popcorn. On the screen, a door flies open and nine men draw their swords.`],
    ['grenkov', 'squint', `His feet are wrong.`],
    ['hero', 'stern', `Shh.`],
    ['grenkov', 'stern', `He would be dead. They would all be dead.`],
    ['narr', '', `A torch comes on at the far end of the aisle, and starts up it towards the noise. Halfway there, it finds a brick wall. The usher stands in front of it for a while. He's fairly sure it wasn't there yesterday.`],
    ['hero', 'grin', `(One of the strongest exorcists alive, and THAT'S what he's using it for.)`],
    ['narr', '', `When the lights come up, he stays in his seat until the very last name has gone by. He says that somebody went to the trouble of writing them down.`],
    ['grenkov', 'grin', `The chandelier was very good. There is another one next week, I believe.`],
  ]],
  // Isabella: the gym, and what all of it is for
  isabella: () => [[
    ['narr', '', `Isabella's message: "The gym on Mercer Street. Seven. Bring a towel. Bring two."`],
    ['narr', '', `It's all iron and chalk in there. She's on her fourth set of something you'd need a crane for. Her hairclips haven't moved.`, () => setArt(TEN_ART.isabella, 900)],
    ['isabella', 'calm', `You're on time. Take that end.`],
    ['narr', '', `Forty minutes later you're lying on a bench with a bar across your chest, reconsidering your life. She lifts it off you with one hand.`],
    ['isabella', 'stern', `Better than last time. Breathe.`],
    ['narr', '', `Two men by the mirrors are watching her. One of them says something about the big sister, and the other one nods as if he knew.`],
    ['hero', 'stern', `...They know who you are?`],
    ['isabella', 'squint', `They know the name. Everyone does. And everyone has decided why I'm here.`],
  ], { ask: 'What do you say?', opts: [
    [`To beat your sister?`, 'stern', [['isabella', 'calm', `That's the one. At least you said it to my face.`]]],
    [`Because you like it?`, 'smile', [['isabella', 'shock', `...Nobody ever guesses that. Yes. That too.`]]],
    [`(Drink your water and wait.)`, '', [['isabella', 'calm', `...You've learned to do that. Good.`]]],
  ] }, [
    ['isabella', 'calm', `They think I want to be as strong as Maria. Or stronger. My teachers think it. Our own people think it. They say it as if it's a compliment.`],
    ['hero', 'stern', `And you don't?`],
    ['isabella', 'stern', `No. I have never wanted to beat her.`],
    ['narr', '', `She sits down on the end of the bench. She turns the chalk over in her hand a few times.`],
    ['isabella', 'calm', `She's the head of the house. Every decision, every letter, every funeral. She answers the telephone in the middle of the night, and says she was awake. She usually was.`],
    ['isabella', 'calm', `She'd never tell me it's too much. She tells me to eat properly.`],
    ['isabella', 'stern', `I don't want her place. I want to be strong enough to carry half.`],
    ['hero', 'smile', `...Have you told her that?`],
    ['isabella', 'squint', `No.`],
    ['hero', 'smile', `You could.`],
    ['isabella', 'calm', `When I can carry it. If I say it before that, it's only one more person for her to worry about.`],
    ['hero', 'stern', `Isabella. You just picked up that bar with one hand.`],
    ['narr', '', `She looks at the bar. Then at her hand, as if it might have been somebody else's.`],
    ['isabella', 'smile', `...One more set. And then I may ring her.`],
    ['isabella', 'stern', `One more set for you as well. Why are you still lying down?`],
  ]],
  // Blanche: what's kept her away. Lizzie: the user hasn't told who she is yet, so nobody explains her here
  blanche: () => [[
    ['narr', '', `A message from Blanche. No "sweetheart", no "darling", no kisses: "Could you come to the office? I'd like some company."`],
    ['narr', '', `The blinds are down. There's a lemon tart on the desk, a whole one, and she hasn't touched it.`, () => setArt(TEN_ART.blanche, 900)],
    ['hero', 'shock', `Blanche. The tart.`],
    ['blanche', 'calm', `I know, darling. Sit down. I'm all right. I'm just tired, and I've been keeping something to myself for longer than I like.`],
    ['blanche', 'calm', `I was examining Will. All of him. Everybody he was made of. It was late, and I was talking to myself, the way I do.`],
    ['blanche', 'gasp', `And somebody answered.`],
    ['hero', 'shock', `...Will?`],
    ['blanche', 'calm', `No. Behind me. Lizzie had woken up.`],
  ], { ask: 'What do you say?', opts: [
    [`What did you do?`, 'stern', [['blanche', 'smile', `I screamed, sweetheart. Then I made her a cup of tea.`]]],
    [`Were you scared?`, 'stern', [['blanche', 'calm', `Yes. For about as long as it took to see that she was, too.`]]],
    [`Is she okay?`, 'shock', [['blanche', 'smile', `...That's the right thing to ask. You'd be surprised how few people would have asked it first.`]]],
  ] }, [
    ['blanche', 'stern', `She wanted to know why she was cold. That was the first thing. And I had to decide, there and then, what kind of answer she was going to get.`],
    ['blanche', 'calm', `I could have said nothing. Shut the door, rung Grigori, and called it caution. And one day she'd have found out what was done to bring her back. By herself. With nobody holding her hand.`],
    ['hero', 'stern', `And then what?`],
    ['blanche', 'stern', `I don't know. Nobody does. That's what frightens me. I think it's better for her if she hears it from me. And I think it's a great deal better for everybody else alive.`],
    ['blanche', 'calm', `So I told her. All of it, a little at a time, as gently as I could. That's where I've been.`],
    ['hero', 'stern', `How did she take it?`],
    ['blanche', 'smile', `She asked if she could have the window open.`],
    ['narr', '', `She laughs a little, and then has to look for a handkerchief. You find it for her. It's in her other pocket.`],
    ['blanche', 'calm', `It goes round and round, you know. One pair of hands, and then the next. It's been going round since before anybody wrote it down, and every time, we've got there afterwards. To count.`],
    ['blanche', 'stern', `This time I'm there first. I've got a real chance of ending it, sweetheart. This whole cursed cycle. For good.`],
    ['hero', 'smile', `Then you will.`],
    ['blanche', 'happy', `...Listen to you! When did you get so sure of things?`],
    ['narr', '', `She pulls the tart towards her, cuts it exactly down the middle, and pushes your half across the desk.`],
    ['blanche', 'smile', `Eat. All of it. I've got planning to do.`],
  ]],
  // Kaz: the batting cages, and Sayu. He's calm even about this
  kaz: () => [[
    ['narr', '', `Ten at night. Kaz puts his head round your door, with a bat over his shoulder. "Mm. Not for work," he says. "Do you want to come?"`],
    ['narr', '', `The batting cages under the flyover are open until midnight. Nobody else is there. The machine coughs, and Kaz hits the ball so far that you never hear it land.`, () => setArt(TEN_ART.kaz, 900)],
    ['hero', 'shock', `Who was THAT one?`],
    ['kaz', 'calm', `Nobody. ...Sorry. That's not true.`],
    ['kaz', 'smile', `There was something I didn't get round to, that night in the queue. Why it's hard, being Sayu's brother.`],
    ['kaz', 'calm', `I could now. If you like.`],
  ], { ask: 'What do you say?', opts: [
    [`I'm listening.`, 'smile', [['kaz', 'smile', `Mm. You usually are.`]]],
    [`You don't have to.`, 'stern', [['kaz', 'calm', `I know. That's why I can.`]]],
    [`Did she eat your dinner again?`, 'grin', [['kaz', 'calm', `And yours. Sorry. I should have opened with that.`]]],
  ] }, [
    ['kaz', 'calm', `I love her. I want to say that first, so the rest of it comes out right. There's nobody I love more. There's nobody close.`],
    ['kaz', 'smile', `But she's a lot. She wakes up at full volume. She's got a song for brushing her teeth. Some days I stand in the hall for a minute before I open the door, just to have had a minute.`],
    ['hero', 'smile', `I've heard the song.`],
    ['kaz', 'calm', `Everyone's heard the song.`],
    ['narr', '', `The machine throws another one. He lets it go by.`],
    ['kaz', 'calm', `And she's so good. We started on the same day. Same teacher, same books. I practised every night, and I was proud of it. She'd watch me do something once, with her mouth full, and then she'd do it better.`],
    ['kaz', 'stern', `She was never mean about it. She'd clap for me. That was nearly worse.`],
    ['kaz', 'stern', `I get a little envious. Of my own sister. I'm not very proud of that.`],
  ], { ask: 'What do you tell him?', opts: [
    [`That's just being a brother.`, 'smile', [['kaz', 'shock', `...Is it?`], ['hero', 'smile', `I'm guessing. It's only ever been me.`], ['kaz', 'smile', `It's a good guess.`]]],
    [`She'd fall over without you. She says so.`, 'smile', [['kaz', 'shock', `She says that?`], ['hero', 'grin', `With her mouth full.`], ['kaz', 'smile', `...Mm. That sounds like her.`]]],
    [`You hit that ball into next week.`, 'grin', [['kaz', 'smile', `It was a slow ball. ...Thanks, though.`]]],
  ] }, [
    ['narr', '', `He turns the bat round in his hands, and sets his feet again. He's not smiling now, but he looks lighter than he did.`],
    ['kaz', 'calm', `I'm not going to stop, that's all. I'll train harder. I'll catch up to her.`],
    ['hero', 'stern', `And if she keeps getting better?`],
    ['kaz', 'calm', `Then it'll take me longer.`],
    ['narr', '', `The machine coughs. This time you do hear it land: a long way off, on something with a car alarm.`, () => sfx('crit')],
    ['kaz', 'shock', `...Oh, no. Sorry. We should go.`],
  ]],
};
// plays one, from wherever you are, and leaves everything as it was
async function bondTen(who) {
  menu('', []);
  const d = await blackIn(1200); mapOff();
  clearStage('room', { art: null }); setArt(null, 1); log(`With ${MATE_NAME[who]}.`, true);
  blackOut(d, 1400, false); await sleep(900);
  await playParts(P.affTen[who]()); vnHide(); menu('', []);
}
