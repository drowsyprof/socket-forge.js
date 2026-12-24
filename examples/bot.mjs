// Plays a match in a lobby: it keeps its hand, plays the first card it can, attacks with everything
// and takes Forge's default for every question. Not a good player, but a whole one.
//
//   node examples/bot.mjs [http://localhost:7171] [name]
//
// Run it twice, and the second joins the first's lobby. With `--ai` it plays against Forge's AI
// instead. Start Socket Forge first, and build this library (npm install).
import { connect } from '../dist/index.js';

const args = process.argv.slice(2);
const againstAi = args.includes('--ai');
const [url = 'http://localhost:7171', name = 'Bot'] = args.filter(a => !a.startsWith('--'));

const forge = await connect(url, { app: { name: 'example-bot', version: '1.0.0' }, name, bot: true });
console.log(`Connected to Forge ${forge.welcome.forge} as ${forge.player.name}`);
forge.on('seatChanged', seat => { if (seat) play(seat); });
if (forge.seat) play(forge.seat);
forge.on('closed', why => { console.log(why ? why.message : 'Done'); process.exit(why ? 1 : 0); });

const open = againstAi ? undefined : (await forge.lobbies()).find(l => l.state === 'setup' && l.free > 0);
const lobby = open ? await forge.joinLobby({ id: open.id }) : await forge.createLobby({ name: `${name}'s lobby` });
console.log(`In ${lobby.name}, invite code ${lobby.code}`);
lobby.on('chat', line => { if (line.from.id !== forge.player.id) console.log(`${line.from.name} says: ${line.text}`); });
if (againstAi) await lobby.changeSeat(1, { for: 'ai' });
await lobby.chooseDeck('random');
await lobby.say('Good luck!');

if (!lobby.leads) await lobby.ready();
else {
  const others = () => lobby.seats.every(s => s.for === 'ai' || s.player) && lobby.players.every(p => p.ready || p.id === forge.player.id);
  if (!others()) await new Promise(start => { const stop = lobby.on('changed', () => { if (others()) { stop(); start(); } }); });
  await lobby.start();
}

function play(me) {
  let turn = 0;
  const tried = new Set(); // cards clicked this turn, so one that can't be paid for isn't tried for ever

  me.on('state', ({ board }) => {
    if (board.turn === turn) return;
    turn = board.turn;
    tried.clear();
    console.log(`Turn ${turn}: ${board.players.map(p => `${p.name} ${p.life}`).join(', ')}`);
  });

  me.on('decide', ({ prompt, state }) => {
    const { actionable = [], targets = [], chosen = [] } = state.board.selection ?? {};
    const card = prompt.input === 'InputPassPriority' ? actionable.find(id => !tried.has(id)) : undefined;
    if (card !== undefined) { tried.add(card); me.clickCard(card); return; }
    if (prompt.input === 'InputAttack' && !tried.has('attack')) { tried.add('attack'); me.attackWithEverything(); return; }
    if (prompt.okEnabled) { me.ok(); return; }
    // Only a click answers it, such as which card to discard.
    const target = targets.find(x => !chosen.includes(x));
    if (target) me.click(target);
    else if (prompt.cancelEnabled) me.cancel();
  });

  // Every question needs an answer before the game goes on.
  me.on('question', q => {
    // Declining an optional choice while casting takes the card back, with no new prompt: take the first.
    if (q.kind === 'choose' && q.min === 0 && q.options.length) q.choose([0]);
    else q.answerDefault();
  });

  me.on('gameOver', result => {
    console.log(result.draw ? 'A draw' : result.won ? `${name} won` : `${name} lost`);
    forge.close();
  });
}
