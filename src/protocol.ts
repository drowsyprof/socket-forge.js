// Written by scripts/protocol.mjs from Socket Forge's protocol/ folder. Change the files there, and run npm run protocol here.

/** The version of Socket Forge's protocol that these types are for. */
export const PROTOCOL = 1;

/** Your own number or text for this request. Its answer has the same one. */
export type Ref = string | number;

/** A player, as others see them. */
export type Player = {
  /** The player's id until the server stops. */
  id: string;
  name: string;
  /** A program makes this player's decisions. Clients say so themselves. Left out for a person. */
  bot?: true;
  /** That program uses generative AI. Always with `bot`. */
  llm?: true;
  /** Their picture, by its index in `welcome.portraits`. Left out without one. */
  portrait?: number;
};

/** A name of at most 40 characters. */
export type PlayerName = string;

/** The ways Forge's AI can play, for a seat's `aiProfile`. */
export type AiProfiles = string[];

/** Forge's Vanguard avatars. */
export type Vanguards = {
  name: string;
  /** Forge's AI can't play it well. */
  noAi?: true;
}[];

/** Forge's pictures for players: 100 by 100 PNGs. */
export type Portraits = {
  /** The number a seat's `portrait` takes. */
  index: number;
  url: string;
}[];

/** The server's settings. */
export type Settings = {
  /** Who can reach the server: programs on this computer only, or the network too. `network` needs `access`. */
  listen?: "this-computer" | "network";
  port?: number;
  /** What people on the network need to connect: the password, or nothing. Null while it isn't chosen. */
  access?: "password" | "open" | null;
  /** The password. It is kept when `access` changes. */
  password?: string | null;
  /** A folder of web files to serve at the server's address. */
  frontend?: string | null;
  /** Other websites whose pages may connect, such as `https://play.example.com`. Pages of this computer and of the server itself always may. */
  origins?: string[];
  /** Whether every player may see the decks saved on this computer. Otherwise they see Forge's precons. */
  shareSavedDecks?: boolean;
  /** Whether everyone may create a lobby, or only the admin. */
  playersCanCreateLobbies?: boolean;
  /** How many games to keep (Saved games). 0 saves none. */
  savedGames?: number;
  /** What the server does at most at once. */
  limits?: {
    /** Open connections, not counting the admin's. */
    connections?: number;
    /** Lobbies. */
    lobbies?: number;
    /** Games that lobbies play. A tournament has one for each match of a round. The admin's own game doesn't count. */
    games?: number;
    /** Forge AI players in those games. They take most of the computer's work. */
    aiPlayers?: number;
  };
};

/** Forge's rules for a game. */
export type Rules = {
  mulligan?: "London" | "Vancouver" | "Paris" | "Original" | "Houston";
  /** How much a person may undo. */
  undo?: "Free" | "Single step" | "Off";
  /** Forge deals each player two opening hands and keeps the one whose number of lands is nearer the deck's average. */
  filteredHands?: boolean;
  /** Between the games of a match, Forge's AI sideboards, keeps its deck, or has a person do it. */
  aiSideboarding?: "AI" | "Off" | "Human For AI";
  /** A Forge AI whose profile cheats may rig its shuffles. */
  aiCheats?: boolean;
  /** The most seconds Forge's AI takes over one decision. One of `ruleChoices.aiTimeout`. */
  aiTimeout?: number;
};

/** The lobby's id. */
export type LobbyId = string;

/** The lobby's name. */
export type LobbyName = string;

/** Who may join besides people. Both are true unless changed. It counts for players who join from then on. */
export type Allow = {
  /** Programs that play. False keeps out LLMs too. */
  bots?: boolean;
  /** Programs that use generative AI. */
  llms?: boolean;
};

/** The game a lobby plays. What is left out stays as it is, and in a new lobby is what the text says. */
export type LobbySetup = {
  /** What `startGame` starts: a match for two to six players, a booster draft for two to eight (Drafts), or a tournament for three to sixteen (Tournaments). `game` unless given. */
  kind?: "game" | "draft" | "tournament";
  draft?: DraftSetup;
  tournament?: TournamentSetup;
  /** What is played: one of Forge's modes, or one that an extension adds (`welcome.modes`). A new mode starts with its own options, and can change the seats. */
  mode?: Mode;
  /** For an extension's mode: what the leader chose of its `options`, by their ids. */
  options?: Record<string, number | boolean | string | Record<string, unknown>>;
  /** Play even with decks that break the mode's deck rules. False unless given. */
  allowIllegal?: boolean;
  /** Two-Headed Giant, for exactly four players: the first two against the last two. */
  twoHeadedGiant?: boolean;
  /** When seats have a `team`: each team shares its life and turns. */
  sharedTeamTurns?: boolean;
  variants?: Variants;
  /** For `archenemy`: the archenemy's seat in the lobby. 0 unless given. */
  archenemy?: number;
  games?: MatchLength;
  timers?: Timers;
  /** Whether players sideboard between the games of a match. True unless given. Forge asks only where its rules allow it, which Commander's don't. */
  sideboarding?: boolean;
  /** The game's rules. In a new lobby they are as in Forge's settings. */
  rules?: Rules;
};

/** Someone in the lobby. */
export type LobbyPlayer = {
  id: string;
  name: string;
  /** A program makes this player's decisions. */
  bot?: true;
  /** That program uses generative AI. */
  llm?: true;
  portrait?: number;
  /** Whether they are connected now. */
  here: boolean;
  /** Whether they are ready to start. */
  ready: boolean;
  /** Their deck. Left out until they choose one. */
  deck?: LobbyDeck;
};

/** What everyone in a lobby sees of a deck. Its cards stay private. */
export type LobbyDeck = {
  name: string;
  /** Letters of `WUBRG`. Left out for a deck that is picked at random as the game starts. */
  colors?: string;
  /** Whether the mode allows it isn't known, since the mode's extension didn't answer. */
  unchecked?: true;
};

/** One seat of a lobby. */
export type LobbySeat = {
  /** Its number in the lobby, from 0. */
  seat: number;
  /** Who it is for: a player, Forge's AI, or nobody. */
  for: "player" | "ai" | "closed";
  /** The id of the player who has it. Left out while it is free. */
  player?: string;
  /** Its team, when it has one. */
  team?: number;
  /** For Forge's AI: the name it was given. */
  name?: string;
  /** For Forge's AI: how it plays. */
  aiProfile?: string;
  /** For Forge's AI: its deck. A player's is with the player. */
  deck?: LobbyDeck;
  /** During a game: its number there, as in `seats` and `seated`. Closed seats have none. */
  gameSeat?: number;
  /** During a draft: how many packs are waiting here, with the one being picked from. */
  packs?: number;
};

/** A lobby in the list. */
export type ListedLobby = {
  id: LobbyId;
  name: string;
  /** Whether anyone may join. The list has only open lobbies, but the admin sees the others too. */
  open: boolean;
  /** What it plays next, or is playing. */
  kind: "game" | "draft" | "tournament";
  mode: Mode;
  state: LobbyState;
  /** The leader's name. */
  leader: string;
  /** How many players are in it. */
  players: number;
  /** How many seats it has, without the closed ones. */
  seats: number;
  /** How many seats are free for a player. */
  free: number;
  /** How many players are Bots, LLMs among them. */
  bots: number;
  /** How many players are LLMs. */
  llms: number;
  /** How many seats are Forge's AI's. */
  ais: number;
};

/** `setup` until a game starts, `playing` during one, and `between` when a match has another game to come, or a tournament another round. A draft is `playing` too. */
export type LobbyState = "setup" | "playing" | "between";

/** The table's number. */
export type Table = number;

/** The game's id. Sorted as text, ids are in the order the games started. */
export type Game = string;

/** `constructed` (the default), `commander`, `draft`, `commanderDraft` or a format's code (Decks). It decides the starting life and the deck rules. */
export type Mode = string;

/** Forge's variants to add (Starting games). */
export type Variants = ("archenemy" | "rumble" | "planechase" | "vanguard" | "momir" | "mojhosto")[];

/** The match's length: the best of this many. 1 unless given. */
export type MatchLength = 1 | 3 | 5;

/** Anything the client wants to keep with the seat, at most 4,096 characters as JSON. The server gives it back in `seats`. */
export type SeatData = Record<string, unknown>;

/** One seat of a game to start. */
export type StartSeat = {
  /** A deck's id from `decks`. Or the deck itself, by its cards: a printing Forge doesn't have becomes another of the same card, and a card it doesn't have fails the start. Or `random`: one of Forge's precons, legal in the game's `mode`. Or a deck Forge makes or picks, where the mode has no deck rules: `random:generated`, `random:user` (one of the saved decks) or `random:favorite`. Or `none`. */
  deck: string | Decklist;
  /** Who plays it: whoever sits there, or Forge's AI (the default). */
  player?: "human" | "ai";
  /** The player's name in the game. Two seats can't have the same. Without one, a seat is named after its commander, or `nameDefault`, or `You`, `Player 2` and so on, and Forge's AI is `Forge`. */
  name?: string | null;
  /** For a person: the name when there is no `name` and no commander. */
  nameDefault?: string | null;
  /** For a person: the name of a card whose art is their picture when they have no commander. */
  avatar?: string | null;
  /** For a person: their picture, by its index in `welcome.portraits`. */
  portrait?: number | null;
  /** For Forge's AI: how it plays, from `welcome.aiProfiles`, or `random`. Without it, Forge's own setting. */
  aiProfile?: string | null;
  /** Whether the person is asked to sideboard between the games of a match. True unless given. */
  sideboarding?: boolean;
  data?: SeatData;
  /** The size of the opening hand, in place of the mode's. */
  startingHand?: number | null;
  /** The starting life, in place of the mode's. */
  startingLife?: number | null;
  /** Cards the seat starts with in its command zone, each `Name` or `Name|SET`. */
  commandCards?: string[];
  /** Cards it starts with on the battlefield, written the same way. */
  battlefieldCards?: string[];
  /** False keeps the seat's deck out of the mode's deck check. */
  checked?: boolean;
};

/** How long people and bots may think. Forge's AI isn't limited. When someone's time is up, Socket Forge makes the smallest move for them and sends a `notice`: a question gets Forge's default answer, and a prompt its first button. Without a limit here there is none. An empty object takes the limits away. */
export type Timers = {
  /** Seconds for one decision. */
  decision?: number;
  /** Seconds for all of a player's decisions in one turn, whoever's turn it is. */
  turn?: number;
};

/** A game to start. */
export type GameSetup = {
  seats: StartSeat[];
  mode?: Mode;
  /** Start even when a deck breaks the mode's deck rules. */
  allowIllegal?: boolean;
  /** Two-Headed Giant, for exactly four seats: the first two against the last two. */
  twoHeadedGiant?: boolean;
  /** A team number for each seat, for teams whose players have their own life and turns. */
  teams?: number[];
  /** With `teams`: each team shares its life and turns. */
  sharedTeamTurns?: boolean;
  variants?: Variants;
  /** The archenemy's seat. The first unless given. */
  archenemy?: number;
  /** For `vanguard`: each seat's avatar, from `welcome.vanguards`. Null or empty for its deck's own, or a random one. */
  avatars?: (string | null)[];
  games?: MatchLength;
  timers?: Timers;
  /** Whether players sideboard between the games of a match. True unless given. Forge asks only where its rules allow it, which Commander's don't. */
  sideboarding?: boolean;
  /** The game's rules. What is left out is as in Forge's settings. */
  rules?: Rules;
};

/** One seat of a game that is being played. */
export type Seat = {
  seat: number;
  name?: string;
  player: "human" | "ai";
  /** The name of the deck. */
  deck?: string;
  /** For a person's seat: whether someone is connected on it. */
  connected?: boolean;
  aiProfile?: string;
  data?: SeatData;
};

/** A place cards can be. */
export type Zone = "Library" | "Hand" | "Battlefield" | "Graveyard" | "Exile" | "Command";

/** A card in a game. */
export type Card = {
  /** The card's id in the game. It stays the same while the card is in public zones. */
  id: number;
  /** You may not see this card. It then has only where and whose it is. */
  hidden: boolean;
  tapped: boolean;
  /** A player's id. */
  controller?: number;
  /** A player's id. */
  owner?: number;
  /** Where it is: `Battlefield`, `Hand` and so on. */
  zone?: string;
  /** The id of the card it is attached to. */
  attachedTo?: number;
  /** Why an exiled card waits to come back or be played: `suspend`, `adventure`, `foretold`, `plotted`, `warp` or `playable`. A card exiled for good has none. */
  exiledFor?: string;
  /** In the command zone, what it is: `commander`, `plane`, `phenomenon`, `scheme`, `ongoingScheme`, `avatar`, `planarDie`, `dungeon`, `emblem`, `effect`, `rules` (a card with an extension's rules) or `card`. */
  piece?: string;
  /** The name Forge shows: a printing's flavor name, where it has one. */
  name?: string;
  /** The card's real name, when `name` is a flavor name. */
  oracleName?: string;
  /** The mana cost, such as `{2}{G}`. Empty without one. */
  cost?: string;
  /** The type line. */
  type?: string;
  /** The rules text. */
  text?: string;
  /** The printing's set code. */
  set?: string;
  /** The printing's rarity: `Common`, `Uncommon`, `Rare`, `MythicRare`, `Special` or `BasicLand`. */
  rarity?: string;
  /** The key of its picture, for `/img?key=`. Add `&crop=1` for the art alone. Forge's placeholders for face-down cards (`t:morph` and such) have no picture there. */
  img?: string;
  /** The card's only picture is its art, with `&crop=1`: show its name, type and text yourself. Left out when it isn't so. */
  artOnly?: boolean;
  /** For a creature. */
  power?: number;
  /** For a creature. */
  toughness?: number;
  /** The printed power. */
  basePower?: number;
  /** The printed toughness. */
  baseToughness?: number;
  /** The keywords it has now. */
  keywords?: {
    name: string;
    /** Forge's reminder text, when it has any. */
    reminder?: string;
  }[];
  /** The damage on it. */
  damage?: number;
  /** Summoning sick. */
  sick?: boolean;
  /** Counters on it, by name. */
  counters?: Record<string, number>;
  token?: true;
  /** It is face down, and its other fields are those of its face-down side. */
  faceDown?: true;
  /** For a face-down card you may look at: the side it hides. */
  face?: {
    /** The name Forge shows: a printing's flavor name, where it has one. */
    name?: string;
    /** The card's real name, when `name` is a flavor name. */
    oracleName?: string;
    /** The mana cost, such as `{2}{G}`. Empty without one. */
    cost?: string;
    /** The type line. */
    type?: string;
    /** The rules text. */
    text?: string;
    /** The printing's set code. */
    set?: string;
    /** The printing's rarity: `Common`, `Uncommon`, `Rare`, `MythicRare`, `Special` or `BasicLand`. */
    rarity?: string;
    /** The key of its picture, for `/img?key=`. Add `&crop=1` for the art alone. Forge's placeholders for face-down cards (`t:morph` and such) have no picture there. */
    img?: string;
    /** The card's only picture is its art, with `&crop=1`: show its name, type and text yourself. Left out when it isn't so. */
    artOnly?: boolean;
    /** For a creature. */
    power?: number;
    /** For a creature. */
    toughness?: number;
    /** The printed power. */
    basePower?: number;
    /** The printed toughness. */
    baseToughness?: number;
    /** The keywords it has now. */
    keywords?: {
      name: string;
      /** Forge's reminder text, when it has any. */
      reminder?: string;
    }[];
  };
};

/** An amount of each type of mana, by `W`, `U`, `B`, `R`, `G` and `C` for colorless. Types with none are left out. */
export type Mana = Record<string, number>;

/** A player in a game. */
export type BoardPlayer = {
  /** The player's id in the game. It isn't the id a `player` has on the server. */
  id: number;
  name: string;
  /** Whether Forge's AI plays it. */
  ai: boolean;
  life: number;
  /** The address of their picture. */
  avatar?: string | null;
  /** The picture is pixel art: scale it without smoothing. */
  pixelArt?: true;
  /** The maximum hand size. Left out when there is none. */
  maxHand?: number;
  /** Whether Forge waits on them to act or pass. */
  priority: boolean;
  lost: boolean;
  /** Counters on the player, such as `Poison`, by name. Left out without any. */
  counters?: Record<string, number>;
  /** How many cards are in each zone: `Hand`, `Library`, `Battlefield`, `Graveyard`, `Exile`, `Command`, and `SchemeDeck` and `PlanarDeck` where they have one. */
  counts: Record<string, number>;
  /** The cards in each zone. `Library` has its top card when you may see it, and is empty otherwise. */
  zones: Record<string, Card[]>;
  mana: Mana;
  /** The ids of their opponents. Everyone else is a teammate. */
  opponents: number[];
  /** What a person is deciding now. It never tells what they are choosing from. */
  waiting?: {
    /** The kind of decision: `priority`, `mulligan`, `pay`, `targets`, `attack`, `block`, `choose`, `confirm`, `order`, `assign`, `scry`, `surveil`, `look` or `decide`. */
    for: string;
    /** How long it had taken when this was sent. */
    ms: number;
    /** The milliseconds left when this was sent, in a game with `timers`. */
    left?: number;
  };
  /** They are the archenemy. */
  archenemy?: true;
  /** The card ids of their commanders. */
  commanders?: number[];
  /** How often each commander was cast, by card id. */
  commanderCasts?: Record<string, number>;
  /** The commander damage they have taken, by the commander's card id. */
  commanderDamage?: Record<string, number>;
};

/** A spell or ability on the stack. */
export type StackItem = {
  id: number;
  text: string;
  kind: "spell" | "activated" | "triggered";
  /** A player's id. */
  controller?: number;
  source?: Card;
  /** `card:41` or `player:2`. */
  targets: string[];
  /** For an ability: its key for `autoYield`. */
  yieldKey?: string;
  /** You always pass on this ability. */
  autoYield?: true;
};

/** What your current prompt takes. */
export type Selection = {
  /** Everything a click would choose: `card:57` or `player:2`. */
  targets: string[];
  /** What is chosen already. While blocking, the attacker that is being blocked. */
  chosen: string[];
  /** The cards you can do something with now: spells to cast, lands to play, abilities to use. While paying, the cards that can pay. */
  actionable: number[];
  min?: number;
  max?: number;
  /** With priority: the cards you can tap for mana now, which `actionable` leaves out. */
  mana?: number[];
  /** With priority: Forge would undo your last action. */
  undo?: true;
};

/** A game's board, as one seat may see it. */
export type Board = {
  turn: number;
  /** The step. Null before the first. */
  phase: "UNTAP" | "UPKEEP" | "DRAW" | "MAIN1" | "COMBAT_BEGIN" | "COMBAT_DECLARE_ATTACKERS" | "COMBAT_DECLARE_BLOCKERS" | "COMBAT_FIRST_STRIKE_DAMAGE" | "COMBAT_DAMAGE" | "COMBAT_END" | "MAIN2" | "END_OF_TURN" | "CLEANUP" | null;
  /** Whose turn it is. */
  activePlayer: number | null;
  /** Everyone whose turn it is: more than one when a team shares its turns. Count stops and your own turn by this. */
  activeTeam: number[];
  gameOver: boolean;
  /** Players are still deciding on their opening hands. */
  mulligan: boolean;
  /** In Adventure: the address of the fight's backdrop. */
  background?: string;
  /** The game's variants. */
  variants?: string[];
  puzzle?: Puzzle;
  /** The players, in turn order. */
  players: BoardPlayer[];
  /** What waits to resolve. The first is on top. */
  stack: StackItem[];
  /** The combat, while there is one. */
  combat: {
    attackers: {
      card: number;
      /** What it attacks: `player:2` or `card:41`. */
      defender?: string;
      /** The cards that block it. While blockers are declared, those chosen so far. */
      blockers: number[];
    }[];
  };
  selection?: Selection;
  /** The newest 80 lines of Forge's game log, oldest first. */
  log?: string[];
  /** Only in `boards`: how many lines the whole log has by then. */
  logLength?: number;
};

/** A choice in a question. */
export type Option = {
  /** The option's index, which an answer names. */
  i: number;
  /** The option for a person. */
  label?: string | null;
  /** What it is on the board: `card:57` or `player:2`. */
  ref?: string;
  /** The card it is. Draw it from here: a card from a library or a hidden hand is nowhere on the board. In a question before a game it is a card as Decks describes it. */
  card?: Card | CardInfo;
  /** The ability it is, to draw as on the stack. */
  ability?: {
    text: string;
    /** Whether it is a spell's own ability. */
    spell: boolean;
    source?: Card;
  };
  /** For combat damage: how much is lethal to it. */
  lethal?: number;
  /** For an amount to divide: the most it can get. */
  max?: number;
};

/** One printing of a card in a deck that a client sends. */
export type CardLine = {
  /** The card's name as Forge has it. Not its flavor name. */
  name: string;
  /** Forge's code for the set of the printing. Left out, or a set Forge has no such card in: Forge's default printing. */
  set?: string;
  /** Which of the set's pictures of the card, from 1. Left out or 0: Forge's default one. It needs `set`. */
  art?: number;
  /** How many copies. */
  count: number;
};

/** A deck's cards as a client sends them. Any section can be left out, and no other section is allowed. The same card in two printings is two entries. A printing Forge doesn't have becomes another of the same card. A card Forge doesn't have is an error. */
export type Sections = {
  /** Its commanders. An Oathbreaker deck has both the oathbreaker and its signature spell here. */
  Commander?: CardLine[];
  /** The main deck, without the commanders. */
  Main?: CardLine[];
  /** The sideboard. */
  Sideboard?: CardLine[];
};

/** A whole deck that a client sends, instead of the id of a listed one. */
export type Decklist = {
  /** The deck's name. */
  name?: string;
  /** Its cards. */
  sections: Sections;
  /** The deck's Forge tags, which replace the ones it has. A tag can't be blank or hold a comma or a line break. What tags mean is up to you, but for one kind: `token:<script>=<set>|<number>` chooses the printing (`tokenPrintings`) that a game shows the deck's tokens of that kind in. Left out, a saved deck keeps its tags. */
  tags?: string[];
  /** The deck's Forge comment. `null` or empty clears it. Left out, a saved deck keeps its comment. */
  comment?: string | null;
  /** Names of the cards that a deck list shows the deck by. The first one the deck plays is its `keyCard`. A name can't be blank or hold a `;`. An empty list clears them. Left out, a saved deck keeps its key cards. */
  keyCards?: string[];
};

/** A printing of a card with what a deck editor shows of it. The last five fields are there only where they say. */
export type CardInfo = {
  /** The card's real name, which is what decks use. */
  name: string;
  /** Forge's code for the printing's set. */
  set: string;
  /** Which of the set's pictures of this card it is, from 1. */
  art: number;
  /** The name printed on it, for a printing with one, such as the Godzilla Series cards. Left out for others. */
  flavorName?: string;
  /** Its collector number. Left out when Forge has none. */
  number?: string;
  /** The key of its picture, for `GET /img?key=`. Encode it for the URL. */
  img: string;
  /** Its type line. */
  type: string;
  /** Its mana cost, such as `{2}{W}{U}`. Empty for a card with none. */
  cost: string;
  /** Its Oracle text, with both halves of a split card. Left out for a card with none. Show it where there is no picture. */
  text?: string;
  /** A creature's power and toughness (`2/2`), or a planeswalker's starting loyalty (`4`). Left out for others. */
  pt?: string;
  /** Its mana value. */
  mv: number;
  /** Its colors, as letters from `WUBRG`. Empty for a colorless card. */
  colors: string;
  /** Its color identity, as letters from `WUBRG`. */
  identity: string;
  /** Where a deck list puts it. A land that is also a creature is a `creature`. A card of several types is in the first that fits, in the order given here. */
  group: "land" | "creature" | "planeswalker" | "battle" | "instant" | "sorcery" | "artifact" | "enchantment" | "other";
  /** The printing's rarity. */
  rarity: "BasicLand" | "Common" | "Uncommon" | "Rare" | "MythicRare" | "Special" | "Token" | "Unknown";
  /** How many copies. Only in a deck. */
  count?: number;
  /** How many of the copies are in the main deck. Only in the question between a match's games. */
  main?: number;
  /** Its place in the pack or pile, from 0. Only in a pack. */
  i?: number;
  /** The set's name. Only in `printings`. */
  setName?: string;
  /** The day the set came out, as `2022-06-10`. Only in `printings`, and only when Forge knows it. */
  released?: string;
};

/** A deck's cards as Socket Forge sends them. Every section is there, empty or not. Each card has its `count`, and the same card in two printings is two entries. You can send it back as `sections`: fields of the cards that aren't needed are ignored. */
export type DeckCards = {
  /** Its commanders. */
  Commander: CardInfo[];
  /** The main deck. */
  Main: CardInfo[];
  /** The sideboard. */
  Sideboard: CardInfo[];
};

/** The Adventure save and character that a campaign deck belongs to. */
export type CampaignInfo = {
  /** The save: its world and its file without `.sav`. It is the `campaign` of `campaignCards`. */
  save: string;
  /** The deck's slot in the save, from 0. */
  index: number;
  /** The save for a person, such as `Slot 1 · Waste Map`. */
  label: string;
  /** The character's name. */
  character: string;
  /** The URL of the character's portrait, on this server. It is a PNG of 16 by 16 pixels, so scale it without smoothing. */
  portrait: string;
  /** Which version of the save this is. Send it back with `saveCampaignDeck`. Only in `deck` and `deckSaved`. */
  version?: number;
  /** Whether the Adventure that Socket Forge started is running. The save can't be changed until it is closed (`closeAdventure`). Only in `deck` and `deckSaved`. */
  adventureOpen?: boolean;
  /** How many of each card the character owns, by name. Only in `deck` and `deckSaved`. */
  owned?: Record<string, number>;
};

/** A deck in the deck list. */
export type ListedDeck = {
  /** The deck's id, for `getDeck` and for starting a game with it. What it starts with says where the deck is from: `mine:` (saved on this computer), `campaign:` (an Adventure save), `precon:` and `commander:` (Forge's precons). */
  id: string;
  /** The deck's name. */
  name: string;
  /** Where the deck is from, as a heading to group the list by: `My decks`, `Campaign`, `Forge precons` or `Forge Commander precons`. */
  source: string;
  /** `commander` for a deck with a commander or saved as a kind that has one, else `constructed`. */
  format: "constructed" | "commander";
  /** `true` for a deck saved on this computer, which can be saved over and deleted. Left out for others. */
  editable?: boolean;
  /** When its file was last written, in milliseconds since 1970. Only for a deck saved on this computer. */
  modified?: number;
  /** The save and character it belongs to. Only for a campaign deck. */
  campaign?: CampaignInfo;
  /** Codes of the formats it is legal in by Forge's own checks. The first is the deck's own kind when it meets that kind's rules: `constructed` (at least 60 cards, at most four copies) or `commander` (100 cards, its colors and ban list). */
  legal: string[];
  /** What the deck is for: the kind it is saved as, else its `format`. */
  formats: string[];
  /** The deck's Forge tags, in alphabetical order. */
  tags: string[];
  /** The colors of its commanders and main deck, as letters from `WUBRG` in that order. Empty for a colorless deck. */
  colors: string;
  /** How many cards its main deck and commanders have together. */
  cards: number;
  /** Its commanders' names. Left out when it has none. */
  commanders?: string[];
  /** The card to show for the deck: the first of its own key cards that it plays, else its commander, else its costliest creature. Left out when there is nothing to choose. */
  keyCard?: {
    /** The card's name. */
    name: string;
    /** Forge's code for the set of the printing the deck plays. */
    set: string;
  };
};

/** A token that a deck's cards make. */
export type DeckToken = {
  /** Forge's name for the token, for `tokenPrintings`. */
  script: string;
  /** Its name for a person. */
  name: string;
  /** The key of its default picture, for `GET /img?key=`. Left out when there is none. */
  img?: string;
};

/** Facts about a card, for a frontend with deck rules of its own. A fact that is false is left out. */
export type CardFacts = {
  /** A creature card's printed creature types. Left out for a card that isn't a creature. */
  creatureTypes?: string[];
  /** A face of it can be a creature. */
  creature?: boolean;
  /** It is a land. */
  land?: boolean;
  /** It is legendary. */
  legendary?: boolean;
  /** It is a basic land. */
  basic?: boolean;
  /** A face of it is an Equipment. */
  equipment?: boolean;
  /** It has reconfigure. */
  reconfigure?: boolean;
  /** It can be a Background commander. */
  background?: boolean;
  /** It has partner. */
  partner?: boolean;
  /** The card named by its "partner with". */
  partnerWith?: string;
  /** It has "Choose a Background". */
  chooseBackground?: boolean;
  /** A deck can have any number of it. */
  anyNumber?: boolean;
  /** It is a conspiracy. */
  conspiracy?: boolean;
  /** Its text mentions ante. */
  ante?: boolean;
  /** Forge allows it in Commander. */
  legalInCommander?: boolean;
  /** Each set and rarity it was printed at, as `[set, rarity, online]`: Forge's set code, a rarity letter (`L` basic land, `C`, `U`, `R`, `M`, `S` special) and `1` for a set that is only online, else `0`. */
  printings: ((string | number)[])[];
  /** Its color identity, as letters from `WUBRG`. Left out in the card list, where the card itself has it. */
  identity?: string;
};

/** What Forge knows of a deck, for a frontend with formats or deck rules of its own. Forge's checks here are only Forge's. */
export type DeckFacts = {
  /** The listed deck's id. For a deck that isn't listed it is only a label. */
  id: string;
  /** Changes whenever the deck's facts do. */
  hash: string;
  /** `commander` for a deck with a commander or saved as a kind that has one. */
  kind: "constructed" | "commander";
  /** The kind it is saved as. Only for a deck saved on this computer. */
  folder?: "constructed" | "commander" | "brawl" | "oathbreaker" | "tinyleaders";
  /** Its Forge tags. */
  tags: string[];
  /** Codes of what Forge checked it against: `constructed`, `commander` and every format code. */
  checked: string[];
  /** What Forge found wrong, by code, as text for a person. A code in `checked` that isn't here passed. */
  forge: Record<string, string>;
  /** Its cards by name. */
  cards: {
    /** Its commanders. */
    Commander: {
      /** The card's name. */
      name: string;
      /** How many copies, in any printing. */
      count: number;
    }[];
    /** The main deck. */
    Main: {
      /** The card's name. */
      name: string;
      /** How many copies, in any printing. */
      count: number;
    }[];
  };
  /** Facts about each of those cards, by name. */
  facts: Record<string, CardFacts>;
};

/** What a deck list shows of a deck. */
export type DeckLook = {
  /** The colors of its commanders and main deck, as letters from `WUBRG` in that order. Empty for a colorless deck. */
  colors: string;
  /** How many cards its main deck and commanders have together. */
  cards: number;
  /** Its commanders' names. Left out when it has none. */
  commanders?: string[];
  /** The card to show for the deck: the first of its own key cards that it plays, else its commander, else its costliest creature. Left out when there is nothing to choose. */
  keyCard?: {
    /** The card's name. */
    name: string;
    /** Forge's code for the set of the printing the deck plays. */
    set: string;
  };
};

/** One of Forge's tokens. */
export type Token = {
  /** Forge's name for the token, for `tokenPrintings`, and for card scripts that make it. */
  script: string;
  /** Its name for a person. Many tokens can have the same. */
  name: string;
  /** Its type line. */
  type: string;
  /** Its colors, as letters from `WUBRG`. Empty for a colorless token. */
  colors: string;
  /** A creature's power and toughness (`2/2`, or `*\/*` where they depend on what makes it). Left out for others. */
  pt?: string;
  /** Its rules text. Left out for a token with none. */
  text?: string;
  /** The key of its default picture, for `GET /img?key=`. */
  img: string;
};

/** Which cards a count or a download is about. */
export type ImageScope = {
  /** `all`: every printing Forge has. `format`: the printings of cards legal in one format. `sets`: every printing in some sets. `all` when left out. */
  kind?: "all" | "format" | "sets";
  /** With `format`: the format's name in `formats`. */
  format?: string;
  /** With `sets`: the sets' codes in `sets`. At least one. */
  sets?: string[];
};

/** A download of card images. */
export type ImageRun = {
  /** `preparing`: finding out which pictures are missing. The first time, that can take minutes. `done`: it went through them all, though some may not exist. */
  state: "preparing" | "downloading" | "done" | "cancelled" | "failed";
  /** How many pictures it has been through. */
  done: number;
  /** How many there are to fetch. 0 while `preparing`. */
  total: number;
  /** Forge's own line about the progress, or why it `failed`, for a person. It can be empty. */
  status: string;
  /** The cards it is about. */
  scope: ImageScope;
};

/** A block or set that can be drafted. */
export type DraftBlock = {
  /** Its name, which is the `product` to start it with. */
  name: string;
  /** How many packs each drafter opens. */
  packs: number;
  /** The sets a pack can be from, in Forge's order. */
  sets: {
    /** Its code, for `packs` in the setup. */
    code: string;
    /** Its name. A special booster of a block has its code here. */
    name: string;
    /** Scryfall's code for the set, for its symbol. Left out for a special booster. */
    icon?: string;
    /** The URL of a picture of its booster, on this server. Left out when Forge has none. */
    pack?: string;
  }[];
  /** When it has this, the packs must be one of these, such as `HOU/AKH/AKH`. Otherwise each pack can be any of `sets`. */
  combos?: string[];
  /** The day its newest set came out, as `2017-07-14`. */
  date?: string;
  /** What kind of set the first one is, such as `CORE`, `EXPANSION`, `DRAFT`, `REPRINT` or `ONLINE`. */
  kind?: string;
  /** Scryfall's code for its first set, for the symbol. */
  icon?: string;
  /** The URL of a picture of its booster, on this server. Left out when Forge has none. */
  pack?: string;
  /** A single set's own rule for how many cards are picked from a pack, as `picks` in the setup. `WHEN_POD_SIZE_IS_4` is `ALWAYS` with four drafters and else `NEVER`. */
  setPicks?: "NEVER" | "FIRST_PICK" | "WHEN_POD_SIZE_IS_4" | "ALWAYS";
};

/** For the kind `draft`: what to draft and how. A change replaces all of it. */
export type DraftSetup = {
  /** Where the cards come from. `Full`: every card. `Block`: a block or set. `FantasyBlock`: one of Forge's fantasy blocks. `Custom`: a cube or custom draft that Forge has. `Chaos`: a different set for each pack. `Import`: a cube from CubeCobra. */
  pool: "Full" | "Block" | "FantasyBlock" | "Custom" | "Chaos" | "Import";
  /** What to draft: the `name` in `draftChoices`, or a CubeCobra cube's id for `Import`. Needed for every pool but `Full`. */
  product?: string;
  /** For a block of several sets: the set of each pack, in the order they are opened, as many as its `packs`. Forge's first choice when left out. */
  packs?: string[];
  /** How many cards are picked from a pack. `NEVER`: one. `FIRST_PICK`: two from the first pack of each round. `ALWAYS`: two from every pack. `SET`: what the set says, which is also the default. */
  picks?: "NEVER" | "FIRST_PICK" | "ALWAYS" | "SET";
  /** How long someone has for a pick, 0 for no limit. 60 when left out. A player alone with Forge's AI has no limit. */
  pickSeconds?: number;
  /** How long to wait for someone whose connection drops, 0 for not at all. 120 when left out. */
  graceSeconds?: number;
};

/** For the kind `tournament`: how it is played. */
export type TournamentSetup = {
  /** `swiss` unless given. */
  system?: "elimination" | "swiss" | "roundRobin";
  /** For `swiss`: how many rounds, at most as many as a round robin has. Enough for one undefeated player, and at least three, unless given. */
  rounds?: number;
};

/** The lobby's tournament, while it is played and after it. */
export type Tournament = {
  system: "elimination" | "swiss" | "roundRobin";
  games: MatchLength;
  /** The round being played, from 1. */
  round: number;
  /** How many rounds there are. */
  rounds: number;
  /** Whether it has ended. */
  over: boolean;
  /** The winner's place in `players`. Left out until there is one. */
  champion?: number;
  /** Everyone who started it. The rest of the tournament names them by their place here, from 0. */
  players: {
    name: string;
    /** Their seat in the lobby. */
    seat: number;
    /** The player's id. Left out for Forge's AI. */
    player?: string;
    deck: LobbyDeck;
    /** They have left the tournament. */
    left?: true;
  }[];
  /** The matches of each round so far. */
  matches: {
    /** The two who meet, by their place in `players`. One alone has a bye. */
    players: number[];
    /** `between` while it waits for its players to be ready for the next game. */
    state: "playing" | "between" | "over";
    /** How many games each has won, in the order of `players`. */
    wins: number[];
    /** How many games were drawn. */
    draws: number;
    /** Who won it, by their place in `players`. Left out until it is over, and for a draw. */
    winner?: number;
    /** The id of its latest game. Forge's AIs' games have none. */
    game?: Game;
  }[][];
  /** The players by their place, best first. */
  standings: {
    /** Their place in `players`. */
    player: number;
    /** Their rank, from 1. Players who are level share one. */
    rank: number;
    points: number;
    /** Matches won, byes among them. */
    wins: number;
    losses: number;
    draws: number;
    byes: number;
    /** The first tiebreaker, in percent. The tiebreakers are left out until the player has a result. */
    opponentMatchWins?: number;
    /** The second. */
    gameWins?: number;
    /** The third. */
    opponentGameWins?: number;
    /** In `elimination`: the round they were knocked out in. */
    out?: number;
  }[];
};

/** A tournament that wasn't played to the end. */
export type SavedTournament = {
  /** Its id, for `resumeTournament`. */
  id: string;
  /** The name of the lobby it was played in. */
  name: string;
  /** When it was last saved, in milliseconds since 1970. */
  saved: number;
  mode: Mode;
  /** How it stood. Its players have no ids, and `seat` is their seat in a lobby that goes on with it. */
  tournament: Tournament;
};

/** A deck's cards, by section: `Main`, `Sideboard`, `Commander` and Forge's others. */
export type DeckList = Record<string, {
  name: string;
  set?: string;
  count: number;
}[]>;

/** Someone who played a saved game. */
export type SavedSeat = {
  /** Their seat in the game. */
  seat: number;
  name?: string;
  /** `ai` is Forge's AI. */
  player: "human" | "ai";
  /** Their deck's name. */
  deck?: string;
  aiProfile?: string;
  data?: SeatData;
  team?: number;
  /** Their deck as they played it. Only in `savedGame`. */
  cards?: DeckList;
};

/** How a game ended. */
export type GameResult = {
  /** The winner's name, or null. */
  winner?: string | null;
  /** The turn it ended in. */
  turn?: number;
  draw?: boolean;
  winningTeam?: number;
};

/** A saved game, without its boards. */
export type SavedGameInfo = {
  game: Game;
  /** When it started, in milliseconds since 1970. */
  started: number;
  /** When it ended. */
  ended: number;
  /** `constructed`, or its kind of Commander. */
  mode: string;
  /** The code of its format, when it has one (Decks). */
  format?: string;
  twoHeadedGiant?: true;
  /** Its variants (Starting games). */
  variants?: string[];
  /** The puzzle it was. */
  puzzle?: {
    id?: string;
    name?: string;
  };
  /** Who played it. */
  seats: SavedSeat[];
  result: GameResult;
  /** How many boards were saved. */
  boards: number;
};

/** The kind of event: a Sealed pool, a booster draft or a Winston draft. `questDraft` is the deck of the open quest's tournament, which `limitedEvents` doesn't list. */
export type LimitedKind = "sealed" | "draft" | "winston" | "questDraft";

/** A card, as one printing. */
export type LimitedCard = {
  /** The card's name, which decks use. */
  name: string;
  /** Forge's code of the set this printing is from. */
  set: string;
  /** Which of the set's pictures of the card this is, from 1. */
  art: number;
  /** The name printed on this printing, when it has one of its own (the Godzilla cards). */
  flavorName?: string;
  /** The collector number, when Forge has one. */
  number?: string;
  /** The key of the picture, for `GET /img?key=`. */
  img: string;
  /** The type line. */
  type: string;
  /** The mana cost (`{2}{W}{U}`). Empty for a card with none. */
  cost: string;
  /** The rules text, when the card has any. */
  text?: string;
  /** A creature's power and toughness (`2/2`) or a planeswalker's starting loyalty (`4`). */
  pt?: string;
  /** The mana value. */
  mv: number;
  /** Its colors, letters of `WUBRG`. Empty for a colorless card. */
  colors: string;
  /** Its color identity, letters of `WUBRG`. */
  identity: string;
  /** The group a deck list shows it in. A land that is also a creature is a `creature`. */
  group: "land" | "creature" | "planeswalker" | "battle" | "instant" | "sorcery" | "artifact" | "enchantment" | "other";
  /** The printing's rarity. */
  rarity: "Common" | "Uncommon" | "Rare" | "MythicRare" | "Special" | "BasicLand" | "Token" | "Unknown";
  /** How many of it, in a deck's sections. */
  count?: number;
  /** Its place in the pack, from 0, in a draft's `pack`. `draftPick` takes it. */
  i?: number;
  /** In `commanders`: it can be the commander without being in the pool. It can't go in the main deck. */
  free?: true;
  /** In `commanders`: it can have a second commander. */
  partner?: true;
  /** In `commanders`: the names of the ones it can be paired with. */
  partners?: string[];
};

/** A deck's three sections, each always there, each card with its `count`. */
export type LimitedSections = {
  /** The commander, or commanders. */
  Commander: LimitedCard[];
  /** The main deck. */
  Main: LimitedCard[];
  /** The sideboard. */
  Sideboard: LimitedCard[];
};

/** A card of a deck as you send it. */
export type LimitedDeckLine = {
  /** The card's name. */
  name: string;
  /** How many. 1 when left out. */
  count?: number;
};

/** A puzzle. */
export type Puzzle = {
  /** Names the puzzle, for `startPuzzle`. */
  id: string;
  /** Its name, to show. */
  name: string;
  /** What to do. `win`: win by the end of the turn limit. `survive`: still be in the game when the turn after the limit begins. `destroy`: get the named permanents off the battlefield. `play`: put the named permanent onto the battlefield. `control`: gain control of the named permanents. `winBeforeOpponentsTurn`: win before the opponent's next turn begins. */
  goal: "win" | "survive" | "destroy" | "play" | "control" | "winBeforeOpponentsTurn";
  /** The goal in Forge's words, to show. */
  goalText: string;
  /** The number of the turn the goal must be reached by. */
  turns: number;
  /** How hard it is, in Forge's words: `Common`, `Uncommon`, `Rare`, `Mythic` or `Special`. */
  difficulty?: string;
  /** What the puzzle says about itself, with line breaks. */
  description?: string;
  /** Where the puzzle comes from. */
  url?: string;
  /** The player makes the opponent's decisions too, in place of Forge's AI. */
  humanControl?: true;
  /** The player has solved it before. */
  completed: boolean;
  /** Up to six of its cards, to show as its picture: from your hand first, then your side of the board, then the opponent's. Tokens and basic lands are left out. */
  cards?: {
    /** The card's name. */
    name: string;
    /** Forge's code of the set, when the puzzle asks for a printing. */
    set?: string;
  }[];
};

/** Where an opponent's deck comes from. `CUSTOM_DECK` and `COMMANDER_DECK` are the player's own decks, `PRECONSTRUCTED_DECK` and `PRECON_COMMANDER_DECK` Forge's precons, and `QUEST_OPPONENT_DECK` the decks of Quest's duels. Forge builds the others: `COLOR_DECK`, `STANDARD_COLOR_DECK`, `MODERN_COLOR_DECK` and `RANDOM_COMMANDER_DECK` at random, `THEME_DECK` around a theme, and the `CARDGEN` ones after the decks people play in that format. */
export type GauntletDeckType = "CUSTOM_DECK" | "PRECONSTRUCTED_DECK" | "QUEST_OPPONENT_DECK" | "COLOR_DECK" | "STANDARD_COLOR_DECK" | "STANDARD_CARDGEN_DECK" | "MODERN_COLOR_DECK" | "PIONEER_CARDGEN_DECK" | "HISTORIC_CARDGEN_DECK" | "MODERN_CARDGEN_DECK" | "LEGACY_CARDGEN_DECK" | "VINTAGE_CARDGEN_DECK" | "PAUPER_CARDGEN_DECK" | "THEME_DECK" | "COMMANDER_DECK" | "PRECON_COMMANDER_DECK" | "RANDOM_COMMANDER_DECK";

/** One round of a gauntlet: an opponent. */
export type GauntletRound = {
  /** The opponent, to show: the round's name, or its deck's where Forge left it blank. It can be empty. */
  name: string;
  /** How many games the player won, once the round has been played. */
  won?: number;
  /** How many games the player lost, once the round has been played. */
  lost?: number;
};

/** A saved gauntlet, or one of Forge's contests. */
export type SavedGauntlet = {
  /** Names the gauntlet in requests. */
  name: string;
  /** The name to show: `name` without the `LOCKED_` that Forge puts before a contest's. */
  title: string;
  /** Whether it is played by Commander's rules. */
  kind: "gauntlet" | "commander";
  /** The name of the player's deck. A gauntlet can have none yet. */
  deck?: string;
  /** How many rounds have been won. */
  completed: number;
  /** How many rounds there are. */
  rounds: number;
  /** When it was last played, as Forge writes it. For people to read. */
  timestamp?: string;
  /** The opponents, in the order they are played. */
  events: GauntletRound[];
};

/** A card, as one printing. */
export type QuestCard = {
  /** The card's name, which decks use. */
  name: string;
  /** Forge's code of the set this printing is from. */
  set: string;
  /** Which of the set's pictures of the card this is, from 1. */
  art: number;
  /** The name printed on this printing, when it has one of its own (the Godzilla cards). */
  flavorName?: string;
  /** The collector number, when Forge has one. */
  number?: string;
  /** The key of the picture, for `GET /img?key=`. */
  img: string;
  /** The type line. */
  type: string;
  /** The mana cost (`{2}{W}{U}`). Empty for a card with none. */
  cost: string;
  /** The rules text, when the card has any. */
  text?: string;
  /** A creature's power and toughness (`2/2`) or a planeswalker's starting loyalty (`4`). */
  pt?: string;
  /** The mana value. */
  mv: number;
  /** Its colors, letters of `WUBRG`. Empty for a colorless card. */
  colors: string;
  /** Its color identity, letters of `WUBRG`. */
  identity: string;
  /** The group a deck list shows it in. A land that is also a creature is a `creature`. */
  group: "land" | "creature" | "planeswalker" | "battle" | "instant" | "sorcery" | "artifact" | "enchantment" | "other";
  /** The printing's rarity. */
  rarity: "Common" | "Uncommon" | "Rare" | "MythicRare" | "Special" | "BasicLand" | "Token" | "Unknown";
  /** How many of it. */
  count: number;
};

/** A deck's three sections, each always there, each card with its `count`. */
export type QuestSections = {
  /** The commander, or commanders. */
  Commander: QuestCard[];
  /** The main deck. */
  Main: QuestCard[];
  /** The sideboard. */
  Sideboard: QuestCard[];
};

/** A card of a deck as you send it. */
export type QuestDeckLine = {
  /** The card's name. */
  name: string;
  /** How many. 1 when left out. */
  count?: number;
};

/** How many tournaments the player finished first, second, third and fourth, in that order. */
export type QuestPlaces = number[];

/** Something in the shop, or a card the player owns. A card also has the fields every card has, from `art` to `rarity`. */
export type QuestItem = {
  /** Names the item, for `questBuy` and `questSell`. */
  key: string;
  /** What it is: a card, a booster, a tournament pack, a fat pack, a box of boosters, or a deck. `item` is anything else. */
  kind: "card" | "booster" | "tournament" | "fatpack" | "box" | "precon" | "item";
  /** Its name. */
  name: string;
  /** Forge's code of its set. A deck has none. */
  set?: string;
  /** Which of the set's pictures of the card this is, from 1. */
  art?: number;
  /** The name printed on this printing, when it has one of its own (the Godzilla cards). */
  flavorName?: string;
  /** The collector number, when Forge has one. */
  number?: string;
  /** The key of the picture, for `GET /img?key=`. */
  img?: string;
  /** The type line. */
  type?: string;
  /** The mana cost (`{2}{W}{U}`). Empty for a card with none. */
  cost?: string;
  /** The rules text, when the card has any. */
  text?: string;
  /** A creature's power and toughness (`2/2`) or a planeswalker's starting loyalty (`4`). */
  pt?: string;
  /** The mana value. */
  mv?: number;
  /** Its colors, letters of `WUBRG`. Empty for a colorless card. */
  colors?: string;
  /** Its color identity, letters of `WUBRG`. */
  identity?: string;
  /** The group a deck list shows it in. A land that is also a creature is a `creature`. */
  group?: "land" | "creature" | "planeswalker" | "battle" | "instant" | "sorcery" | "artifact" | "enchantment" | "other";
  /** The printing's rarity. */
  rarity?: "Common" | "Uncommon" | "Rare" | "MythicRare" | "Special" | "BasicLand" | "Token" | "Unknown";
  /** How many the shop has, or the player owns. */
  count: number;
  /** What one costs in the shop, or what the shop pays for one the player owns, in credits. */
  price: number;
  /** What is in a sealed product, or what Forge says of a deck. Null for a deck Forge says nothing of. */
  description?: string | null;
  /** A booster's picture: a path on this server. Left out when Forge has none. */
  image?: string;
  /** The card is a foil. */
  foil?: true;
  /** An owned card: how many of the quest's decks use it. Left out when none does. */
  decks?: number;
  /** An owned card: the player got it since the last match began. */
  new?: true;
};

/** An item to buy or sell. */
export type QuestItemCount = {
  /** The item's `key` in `questShop`. */
  key: string;
  /** How many. 1 when left out. */
  count?: number;
};

/** A duel the quest offers. */
export type QuestDuel = {
  /** Its place in the list, for `questPlay`. */
  i: number;
  /** Its name, to show. */
  title: string;
  /** The opponent's name, when it isn't the title. */
  opponent?: string;
  /** How hard the opponent is. */
  difficulty?: "easy" | "medium" | "hard" | "expert" | "wild";
  /** What Forge says about it. */
  description?: string;
  /** The name of the opponent's deck. */
  opponentDeck?: string;
  /** The names of the cards it gives. */
  rewards?: string[];
  /** The opponent is a surprise. */
  random?: true;
};

/** A challenge the quest offers. */
export type QuestChallenge = {
  /** Names the challenge, for `questPlay`. */
  id: string;
  /** Its name, to show. */
  title: string;
  /** The opponent's name, when it isn't the title. */
  opponent?: string;
  /** How hard the opponent is. */
  difficulty?: "easy" | "medium" | "hard" | "expert" | "wild";
  /** What Forge says about it. */
  description?: string;
  /** The name of the opponent's deck. */
  opponentDeck?: string;
  /** The names of the cards it gives. */
  rewards?: string[];
  /** The credits it gives. */
  credits: number;
  /** The opponent's starting life. */
  aiLife: number;
  /** The player's starting life, when the challenge sets it. */
  humanLife?: number;
  /** The name of the deck the player has to use, when the challenge gives one. */
  ownDeck?: string;
  /** It can be won more than once. */
  repeatable?: true;
  /** It stays on offer after it is lost. */
  persistent?: true;
};

/** One of the quest's decks. */
export type QuestDeckInfo = {
  /** The deck's name. */
  name: string;
  /** How many cards are in the main deck. */
  cards: number;
  /** The name of its commander, when it has one. */
  commander?: string;
  /** Why the deck can't be played, to show. */
  problem?: string;
};

/** A stall in the bazaar. */
export type QuestStall = {
  /** Names the stall, for `questBazaarBuy`. */
  name: string;
  /** Its name, to show. */
  title: string;
  /** What Forge says about it. */
  fluff: string;
  /** What it sells now. */
  items: {
    /** Its place in the stall, for `questBazaarBuy`. */
    i: number;
    /** Its name. */
    name: string;
    /** What it does. */
    description: string;
    /** What it costs, in credits. */
    price: number;
  }[];
};

/** A card, as one printing. */
export type ConquestCard = {
  /** The card's name, which decks use. */
  name: string;
  /** Forge's code of the set this printing is from. */
  set: string;
  /** Which of the set's pictures of the card this is, from 1. */
  art: number;
  /** The name printed on this printing, when it has one of its own (the Godzilla cards). */
  flavorName?: string;
  /** The collector number, when Forge has one. */
  number?: string;
  /** The key of the picture, for `GET /img?key=`. */
  img: string;
  /** The type line. */
  type: string;
  /** The mana cost (`{2}{W}{U}`). Empty for a card with none. */
  cost: string;
  /** The rules text, when the card has any. */
  text?: string;
  /** A creature's power and toughness (`2/2`) or a planeswalker's starting loyalty (`4`). */
  pt?: string;
  /** The mana value. */
  mv: number;
  /** Its colors, letters of `WUBRG`. Empty for a colorless card. */
  colors: string;
  /** Its color identity, letters of `WUBRG`. */
  identity: string;
  /** The group a deck list shows it in. A land that is also a creature is a `creature`. */
  group: "land" | "creature" | "planeswalker" | "battle" | "instant" | "sorcery" | "artifact" | "enchantment" | "other";
  /** The printing's rarity. */
  rarity: "Common" | "Uncommon" | "Rare" | "MythicRare" | "Special" | "BasicLand" | "Token" | "Unknown";
  /** How many of it, in a deck's sections. */
  count?: number;
  /** In `planeswalkers`: this is the current one. */
  selected?: true;
  /** In a booster won: the player already had the card, and got this many Aether shards for it instead. */
  shards?: number;
};

/** A card in the collection, as one printing. */
export type ConquestOwnedCard = {
  /** The card's name, which decks use. */
  name: string;
  /** Forge's code of the set this printing is from. */
  set: string;
  /** Which of the set's pictures of the card this is, from 1. */
  art: number;
  /** The name printed on this printing, when it has one of its own (the Godzilla cards). */
  flavorName?: string;
  /** The collector number, when Forge has one. */
  number?: string;
  /** The key of the picture, for `GET /img?key=`. */
  img: string;
  /** The type line. */
  type: string;
  /** The mana cost (`{2}{W}{U}`). Empty for a card with none. */
  cost: string;
  /** For a card in exile: the shards that retrieving it costs. */
  retrieveCost?: number;
  /** The rules text, when the card has any. */
  text?: string;
  /** A creature's power and toughness (`2/2`) or a planeswalker's starting loyalty (`4`). */
  pt?: string;
  /** The mana value. */
  mv: number;
  /** Its colors, letters of `WUBRG`. Empty for a colorless card. */
  colors: string;
  /** Its color identity, letters of `WUBRG`. */
  identity: string;
  /** The group a deck list shows it in. A land that is also a creature is a `creature`. */
  group: "land" | "creature" | "planeswalker" | "battle" | "instant" | "sorcery" | "artifact" | "enchantment" | "other";
  /** The printing's rarity. */
  rarity: "Common" | "Uncommon" | "Rare" | "MythicRare" | "Special" | "BasicLand" | "Token" | "Unknown";
  /** The shards that exiling it gives. Left out for a card in exile. */
  value?: number;
  /** It is in exile. */
  exiled?: true;
};

/** A deck's three sections, each always there, each card with its `count`. */
export type ConquestSections = {
  /** The commander, or commanders. */
  Commander: ConquestCard[];
  /** The main deck. */
  Main: ConquestCard[];
  /** The sideboard. */
  Sideboard: ConquestCard[];
};

/** A card of a deck as you send it. */
export type ConquestDeckLine = {
  /** The card's name. */
  name: string;
  /** How many. 1 when left out. */
  count?: number;
};

/** A square on the map. */
export type ConquestSquare = {
  /** The region, from 0. */
  region: number;
  /** The row in the region, from 0. */
  row: number;
  /** The column, from 0. */
  col: number;
};

/** A card in the collection. Without `set` and `art`, the first printing with that name. */
export type ConquestCardChoice = {
  /** The card's name. */
  name: string;
  /** Forge's code of the printing's set. */
  set?: string;
  /** The printing's `art`. */
  art?: number;
};

/** Which of the Aether's cards to look among. */
export type ConquestFilters = {
  /** Letters of `WUBRG`: cards whose color identity is within them. Empty for colorless cards. The selected commander's color identity when left out. */
  colors?: string;
  /** The kind of card. `CREATURE` when left out. */
  type?: "CREATURE" | "NONCREATURE_PERMANENT" | "INSTANT_SORCERY";
  /** The rarity to pull. A pull has a chance of a higher one. `COMMON` when left out. */
  rarity?: "COMMON" | "UNCOMMON" | "RARE" | "MYTHIC";
  /** The mana value: `CMC_LOW` 0 to 3, `CMC_LOW_MID` (when left out) 2 to 5, `CMC_MID_HIGH` 4 to 7, `CMC_HIGH` 6 or more. */
  cmc?: "CMC_LOW" | "CMC_LOW_MID" | "CMC_MID_HIGH" | "CMC_HIGH";
};

/** One thing a battle gave. Which fields it has goes by its `kind`. */
export type ConquestRewardStep = {
  /** `badge`: the event was conquered for the first time. `commander`: the whole region is conquered, which gives one of its commanders. `wheel`: the Chaos Wheel was spun, and what it gives follows. `booster`: a booster. `shards`: Aether shards. `emblems`: planeswalk emblems from the wheel. `allPlanes`: the wheel stopped at Planeswalk, but every plane is unlocked, so a chaos battle comes instead. `chaos`: a chaos battle waits, to start with `conquestBattle`. */
  kind: "badge" | "commander" | "wheel" | "booster" | "shards" | "emblems" | "allPlanes" | "chaos";
  /** `badge`: the tier that was conquered, from 0. */
  tier?: number;
  /** `badge`: how many planeswalk emblems it gave. */
  emblems?: number;
  /** `commander`: the region's name. */
  region?: string;
  /** `commander`: the commander. */
  card?: ConquestCard;
  /** `commander`: the player already had the commander, and got this many Aether shards instead. */
  shards?: number;
  /** `wheel`: where it stopped. */
  outcome?: "booster" | "double_booster" | "shards" | "double_shards" | "planeswalk" | "chaos";
  /** `wheel`: the angle it stopped at, in degrees, 0 to -360. */
  rotation?: number;
  /** `booster`: which one this is, from 1. */
  n?: number;
  /** `booster`: how many there are. */
  of?: number;
  /** `booster`: its cards. One the player already had has the `shards` given for it. */
  cards?: ConquestCard[];
  /** `shards` and `emblems`: how many. */
  amount?: number;
  /** `shards`: they are for the cards in the boosters before this that the player already had. */
  duplicates?: true;
};

/** An id: lowercase letters, digits and dashes, starting with a letter. */
export type ExtensionId = string;

/** Something the leader chooses about the mode. */
export type ModeOption = {
  id: ExtensionId;
  /** What to call it. */
  label: string;
  /** What it takes: a whole number, true or false, one of `choices`, a deck (its id, or its cards), text of at most 10,000 characters, such as a list of cards, a set with boosters by its `code` in `boosterSets`, or one of `welcome.banLists` by its id, where empty text means none. A deck with a card on that list is refused, unless the lobby has `allowIllegal`. */
  kind: "number" | "yesNo" | "choice" | "deck" | "text" | "set" | "banList";
  /** For `number`: the least. */
  min?: number;
  /** For `number`: the most. */
  max?: number;
  /** For `choice`: what there is to choose from. */
  choices?: {
    /** The value. */
    id: string;
    /** What to call it. */
    label: string;
  }[];
  /** Its value until the leader changes it. */
  default: number | boolean | string;
  /** A heading to show it under, with the others of the same group. Left out for one that is shown with no heading. */
  group?: string;
  /** Shown only while other options have these values, by their id. It counts all the same. */
  when?: Record<string, number | boolean | string>;
};

/** One seat of a mode whose seats are fixed. */
export type ModeSeat = {
  /** Who may have it: `player` for a player only, `any` for Forge's AI too. */
  for: "player" | "any";
  /** What the seat is called in the game. The player's own name unless given. */
  name?: string;
  /** The seat plays without a deck. Otherwise whoever has it chooses one. */
  deck?: "none";
  /** Cards in the opening hand. */
  startingHand?: number;
  /** Starting life. */
  startingLife?: number;
  /** Cards it starts with on the battlefield: a name, or `Name|SET`. */
  battlefieldCards?: string[];
  /** Cards it starts with in the command zone. */
  commandCards?: string[];
};

/** A mode an extension adds. */
export type ExtensionMode = {
  /** The mode's id, for a lobby's `setup.mode`. No other mode may have it. */
  id: ExtensionId;
  /** What to call it. */
  name: string;
  /** What it is, in a sentence or two. */
  description?: string;
  /** The mode of Forge's it is played as: its deck rules and starting life. Needed unless the mode is `like` another. */
  base?: "constructed" | "commander";
  /** The seats, when they are fixed. The lobby then has exactly these. */
  seats?: ModeSeat[];
  /** How many seats it can have, when they aren't fixed. 2 to 6 unless given. A mode whose program adds a seat of its own can be for 1. */
  players?: {
    min: number;
    max: number;
  };
  /** Whether Forge's AI may have a seat. True unless given. */
  forgeAi?: boolean;
  /** What a player's client must be able to show, by its `hello.supports`. */
  playersNeed?: ("notes" | "questions" | "status")[];
  /** What the leader can choose. */
  options?: ModeOption[];
  /** Whether it is always a single game, so there is no best of three. */
  oneGame?: boolean;
  /** Whether the program gives everyone their deck, so nobody chooses one. */
  dealsDecks?: boolean;
  /** Whether the program checks decks by itself, so Forge's deck rules for `base` aren't used. */
  ownDeckRules?: boolean;
  /** Whether a tournament can be played with it. Two players meet in each match, with the decks they chose, so it can't have `seats`, `dealsDecks` or `playersNeed`. The program's `uses` can only be `setOptions`, `checkDeck` and `prepareGame`, and it can't add seats. */
  tournaments?: boolean;
  /** The id of a mode above this one in the manifest. This one has all its fields, except those it gives itself. */
  like?: ExtensionId;
};

/** A ban list that an extension comes with. */
export type BanList = {
  /** What a `banList` option takes: the extension's id, a colon and the list's name. */
  id: string;
  /** Its name. */
  name: string;
  /** The id of the extension it is from. */
  from: string;
  /** The cards it bans. */
  cards: string[];
};

/** A mode of an extension's, as a client sees it. */
export type AddedMode = {
  /** The mode's id, for a lobby's `setup.mode`. No other mode may have it. */
  id: ExtensionId;
  /** What to call it. */
  name: string;
  /** What it is, in a sentence or two. */
  description?: string;
  /** The mode of Forge's it is played as: its deck rules and starting life. */
  base: "constructed" | "commander";
  /** The seats, when they are fixed. The lobby then has exactly these. */
  seats?: ModeSeat[];
  /** How many seats it can have, when they aren't fixed. 2 to 6 unless given. A mode whose program adds a seat of its own can be for 1. */
  players?: {
    min: number;
    max: number;
  };
  /** Whether Forge's AI may have a seat. True unless given. */
  forgeAi?: boolean;
  /** What a player's client must be able to show, by its `hello.supports`. */
  playersNeed?: ("notes" | "questions" | "status")[];
  /** What the leader can choose. */
  options?: ModeOption[];
  /** Whether it is always a single game, so there is no best of three. */
  oneGame?: boolean;
  /** The id of the extension it is from. */
  from: string;
  /** Whether a tournament can be played with it. */
  tournaments?: boolean;
  /** Whether the program gives everyone their deck, so nobody chooses one. */
  dealsDecks?: boolean;
  /** Whether the program checks decks by itself, so Forge's deck rules for `base` aren't used. */
  ownDeckRules?: boolean;
};

/** An extension's `extension.json`. */
export type ExtensionManifest = {
  id: ExtensionId;
  /** What to call it. */
  name: string;
  /** The extension's own version. */
  version: string;
  /** The version of the protocol it is written for. */
  protocol: number;
  /** Folders in the extension's folder with what it adds to Forge. */
  content?: {
    /** Card scripts, as Forge's `cardsfolder` has them. */
    cards?: string;
    /** Sets, as Forge's `editions` folder has them. A card needs a set to be played. */
    editions?: string;
    /** Card pictures: `<name>.fullborder.jpg` and `<name>.artcrop.jpg`. A card can have a real card's art instead, without a file: `SVar:ArtOf:` in its script. */
    images?: string;
    /** Decks, as Forge's `.dck` files. */
    decks?: string;
    /** The codes of its sets whose cards aren't for decks, such as rules cards. The card list leaves them out, and in a command zone they have the `piece` `rules`. */
    rulesSets?: string[];
    /** Ban lists: text files named after their list, with a card on each line. Lines that start with `#` are left out. Every mode with an option of the kind `banList` can use them, whichever extension it is from. */
    banLists?: string;
  };
  /** The program to start, and its arguments. It runs in the extension's folder. */
  run?: string[];
  /** What the program does, from the server's abilities. */
  uses?: string[];
  /** The modes it adds. */
  modes?: ExtensionMode[];
};

/** Anything more, for a client made for this mode. What it means is the extension's. At most 20,000 characters as JSON. */
export type NoteData = Record<string, unknown>;

/** Something a mode tells a player. */
export type ModeNote = {
  /** The note's id. */
  id: string;
  /** Its title. */
  title: string;
  /** What it says. */
  text?: string;
  data?: NoteData;
};

/** One thing to choose. */
export type ModeChoice = {
  /** What to answer with. */
  id: string;
  /** What to call it. */
  label: string;
};

/** Something a mode asks a player. */
export type ModeQuestion = {
  /** The question's id. */
  id: string;
  /** What it asks. */
  title: string;
  /** More about it. */
  text?: string;
  /** What there is to choose. */
  choices: ModeChoice[];
  /** The fewest choices to make. */
  min: number;
  /** The most. */
  max: number;
  data?: NoteData;
};

/** An extension of this server. */
export type ExtensionState = {
  id: ExtensionId;
  /** Its name. */
  name: string;
  /** Its version. */
  version: string;
  /** The names of the modes it adds. */
  modes: string[];
  /** What its program does. `none` when it has no program. */
  program: "none" | "starting" | "running" | "stopped";
  /** Why its program is stopped. */
  problem?: string;
};

/** One seat of a game of a mode. */
export type GameSeat = {
  /** The seat, from 0 in the order of the game's seats. */
  seat: number;
  /** Its seat in the lobby. Left out for a seat the program added. */
  lobbySeat?: number;
  /** Its name in the game. */
  name: string;
  /** The player's id. Left out for a seat of Forge's AI or of the program. */
  player?: string;
  /** Who plays it. */
  playedBy: "player" | "ai" | "program";
};

/** How a seat starts the game. What is left out stays as it is. */
export type SeatChange = {
  /** The seat, from 0 in the order of the game's seats. */
  seat: number;
  /** Its deck: a deck's id, its cards, `random`, or `none`. */
  deck?: string | Decklist;
  /** False when the deck isn't held to the mode's deck rules. */
  checked?: boolean;
  /** Its team. A seat without one is a team of its own. */
  team?: number;
  /** Cards in the opening hand. */
  startingHand?: number;
  /** Starting life. */
  startingLife?: number;
  /** Cards it starts with on the battlefield: a name, or `Name|SET`. */
  battlefieldCards?: string[];
  /** Cards it starts with in the command zone. */
  commandCards?: string[];
};

/** A seat the program adds to a game, after the others. */
export type AddedSeat = {
  /** Its name. */
  name: string;
  /** Who plays it: Forge's AI, or the program, with a connection of its own for the seat (`hello.extensionSeat`). */
  playedBy: "ai" | "program";
  /** Its deck: a deck's id, its cards, `random`, or `none`. */
  deck: string | Decklist;
  /** False when the deck isn't held to the mode's deck rules. */
  checked?: boolean;
  /** Its team. A seat without one is a team of its own. */
  team?: number;
  /** Cards in the opening hand. */
  startingHand?: number;
  /** Starting life. */
  startingLife?: number;
  /** Cards it starts with on the battlefield: a name, or `Name|SET`. */
  battlefieldCards?: string[];
  /** Cards it starts with in the command zone. */
  commandCards?: string[];
};

/** What a client can ask for: each message's fields, by its type. */
export interface ClientMessages {
  /** The first message on every connection. A server with another version of the protocol answers with the error `protocol`, which has its own `protocol`. Other refusals are `notAllowed` (a secret is missing or wrong), `tooManyTries`, `banned` and `full`. */
  hello: {
    /** The version of the protocol the client speaks. */
    protocol: number;
    /** The client, for the server's log. */
    app?: {
      name: string;
      version?: string;
    };
    /** The player's name. Without one, a new player gets a name such as `Player 3`. */
    name?: PlayerName;
    /** True when a program makes the player's decisions. Say so: people want to know who they play. */
    bot?: boolean;
    /** True when that program uses generative AI. It implies `bot`. */
    llm?: boolean;
    /** The player's picture, by its index in `welcome.portraits`. It shows in games where they have no commander. */
    portrait?: number | null;
    /** False when the client can't sideboard: Forge then doesn't ask it to between the games of a match. True unless given. */
    sideboard?: boolean;
    /** Optional parts of the protocol the client can use. `events`: it hears of every game at every table (Events). Only the admin gets those. Anything the server doesn't know is ignored. */
    supports?: string[];
    /** The server's admin key. */
    adminKey?: string;
    /** The server's password. */
    password?: string;
    /** A join code, instead of the password. Capitals, spaces and dashes don't matter. */
    code?: string;
    /** The `playerKey` of an earlier `welcome`, to be that player again. One the server doesn't know is ignored, and the player is new. */
    playerKey?: string;
    /** For an extension's program: the key the server started it with (Extension programs). */
    extensionKey?: string;
    /** With `extensionKey`: a connection that plays one seat of a game, which the program added. */
    extensionSeat?: {
      game: Game;
      /** The seat's number in the game. */
      seat: number;
    };
  };
  /** Changes the player's name or labels. What is left out stays. A name changed during a game shows from the next one. */
  setProfile: {
    name?: PlayerName;
    /** As in `hello`. */
    bot?: boolean;
    /** As in `hello`. */
    llm?: boolean;
    /** As in `hello`. Null for none. */
    portrait?: number | null;
    /** As in `hello`. */
    sideboard?: boolean;
  };
  /** Asks for the server's settings. */
  getSettings: Record<string, never>;
  /** Changes some of the server's settings, and saves them. What is left out stays. When one is wrong none change, and the error is `badSetting`. `listen` and `port` count from the server's next start. The rest count at once. */
  changeSettings: {
    settings: Settings;
  };
  /** Asks who is here. */
  getPlayers: Record<string, never>;
  /** Removes a player: they lose their seat and leave their lobby, and their connections get the error `kicked` and close. They can connect again. The error is `noPlayer` for an id nobody has, and `notAllowed` for the admin's own. */
  kick: {
    /** The player's id. */
    player: string;
  };
  /** Removes a player as `kick` does, with the error `banned`, and refuses their player key until the server stops. Someone who knows the password can still come back as a new player: to keep them out, change it, or replace the join code. */
  ban: {
    /** The player's id. */
    player: string;
  };
  /** Turns the join code on or off. The admin's client lets people in with it over a peer-to-peer connection, which it carries to the server: each guest is a connection of its own, whose `hello` has the `code`. The code works until it is turned off or replaced, or the server stops. Players who are already in stay when it changes. */
  peer: {
    /** Whether there is a join code. */
    on: boolean;
    /** Replaces the code, if there is one. Otherwise it stays the same. */
    newCode?: boolean;
  };
  /** Asks for Forge's settings that a client can offer. Forge keeps them in its own preferences file, which every Forge on the computer shares. */
  forgePrefs: Record<string, never>;
  /** Changes some of Forge's settings and saves them. What is left out stays. Every connection of the admin's then gets `forgePrefs`. The rules count from the next game. A value Forge hasn't got gets `badMessage`. */
  setForgePrefs: {
    rules?: Rules;
    /** As in the answer. */
    ante?: {
      on?: boolean;
      matchRarity?: boolean;
      basicLands?: boolean;
    };
    /** As in the answer. */
    art?: {
      preferred?: string;
      smart?: boolean;
    };
    /** One of the choices' codes. */
    imageLanguage?: string;
    /** As in the answer. */
    autoAiDecks?: boolean;
    /** As in the answer. */
    recordReplays?: boolean;
  };
  /** Sets how loud Forge's own sounds and music are. Forge plays them only on Adventure's screen. */
  soundPrefs: {
    /** What is left out stays. */
    settings: {
      sound?: boolean;
      volume?: number;
      musicVolume?: number;
    };
  };
  /** Asks what a game's rules would be with these changes to Forge's settings, every rule given. A value Forge hasn't got gets `badMessage`. */
  lobbyRules: {
    rules?: Rules;
  };
  /** Asks for the list of lobbies. A player without a lobby gets it whenever it changes, without asking. */
  listLobbies: Record<string, never>;
  /** Creates a lobby, with you in its first seat as its leader. The error is `inLobby` when you are in one already, `tooManyLobbies` when the server has as many as it allows, and `notAllowed` when only the admin may create them (`welcome.canCreateLobbies`). */
  createLobby: {
    /** Its name. `Ann's lobby` and so on unless given. */
    name?: LobbyName;
    /** Whether everyone sees it and may join. Otherwise people need its invite code. True unless given. */
    open?: boolean;
    /** How many seats it has. 2 unless given. */
    seats?: number;
    allow?: Allow;
    setup?: LobbySetup;
  };
  /** Joins a lobby, by its id when it is open or by its invite code. You get its first free seat. While they play a match you get none, unless the leader gives you someone's (`changeSeat`). The error is `noLobby` when there is no such lobby, or it isn't open and you gave no code. It is `inLobby` when you are in one already, `lobbyFull` when no seat is free, `lobbyPlaying` while they draft or play a tournament in it, `notWelcome` when it keeps out Bots or LLMs and you are one, `notAllowed` when its leader removed you, and `cannotShow` when its mode needs something your client doesn't support (Extensions). */
  joinLobby: {
    lobby?: LobbyId;
    /** Its invite code, instead of `lobby`. Capitals, spaces and dashes don't matter. */
    code?: string;
  };
  /** Leaves your lobby. If you are in its game, you concede. A lobby that everyone has left closes. The error is `noLobby` when you are in none. */
  leaveLobby: Record<string, never>;
  /** Moves you to another free seat, or away from your seat. You keep your deck. For a seat that isn't free the error is `seatTaken`. */
  takeSeat: {
    /** The seat, or null to stand up. */
    seat: number | null;
  };
  /** Chooses the deck you play. The others see its name and colors. When it breaks the mode's deck rules the error is `illegalDeck` with Forge's reason, and `deckFailed` for a deck there isn't or a card Forge doesn't have. You keep the deck for the lobby's later games. After a draft it is a deck from the cards you drafted (Drafts). */
  chooseDeck: {
    /** A deck's id from `decks`, or `random` for one of Forge's precons, legal in the mode. Or the deck itself, by its cards: a printing Forge doesn't have becomes another of the same card. The admin can also give `random:generated`, `random:user` or `random:favorite` (Starting games). */
    deck: string | Decklist;
    /** For the variant `vanguard`: your avatar, from `welcome.vanguards`. Without one, your deck's own or a random one. */
    vanguard?: string | null;
  };
  /** Says whether you are ready to start. You need a seat, and a deck unless you are about to draft, or the error is `notReady`. Everyone is asked again after a game and when the leader changes what is played. With decks from a draft here, a change of what is played keeps it, so it can say that your deck is finished. In a tournament it says that you are ready for your next game. */
  ready: {
    /** Whether you are ready. */
    ready: boolean;
  };
  /** Changes the lobby. What is left out stays. The name, `open`, `allow` and the leader can change during a match too. A setup Forge can't play gets `setupFailed`. */
  changeLobby: {
    name?: LobbyName;
    /** Whether everyone sees it and may join. */
    open?: boolean;
    allow?: Allow;
    /** The id of the player who leads from now on. */
    leader?: string;
    /** How many seats it has. Players on seats that go stay, without a seat. */
    seats?: number;
    setup?: LobbySetup;
  };
  /** Changes a seat. During a match a player's seat can change hands, and nothing else. `player` gives it to someone in the lobby who has no seat, and they play on from there under the seat's name. `for` as `ai` gives it to Forge's AI, which keeps it to the end of the game, and also of a draft. Whoever had the seat stays in the lobby. In a tournament none of this is possible. */
  changeSeat: {
    /** The seat to change. */
    seat: number;
    /** Who it is for. A player who has it stays in the lobby, without a seat. */
    for?: "player" | "ai" | "closed";
    /** Puts the player with this id on it. Whoever has it takes their seat instead. Null frees it. */
    player?: string | null;
    /** Its team, or null for none. When any seat has a team, a seat without one is a team of its own. */
    team?: number | null;
    /** For Forge's AI: its deck, as in `chooseDeck`. `random` unless given. */
    deck?: string | Decklist;
    /** For Forge's AI: its name. Without one it is named after its commander, or `Forge`. */
    name?: string | null;
    /** For Forge's AI: how it plays, from `welcome.aiProfiles`, or `random`. */
    aiProfile?: string | null;
  };
  /** Removes a player from the lobby. If they are in its game, they concede. They can't join this lobby again. The error is `noPlayer` for someone who isn't in it. */
  removePlayer: {
    /** The player's id. */
    player: string;
  };
  /** Starts the lobby's game, draft or tournament. Every player's seat needs a player who is ready, with a deck unless they are about to draft. Whoever sends this is ready by that. The error is `notReady` when something is missing, with what in its message. It is `tooManyGames` or `tooManyAis` when the server plays as many as it allows, `illegalDeck` when a deck breaks the mode's rules, and `setupFailed` when Forge can't start it. */
  startGame: Record<string, never>;
  /** Starts the match's next game, when the lobby is `between` games. Forge first asks each player to sideboard, where the match allows it. A match goes on only while everyone who started it is still playing: after someone left or gave their seat to Forge's AI, the lobby goes back to `setup`. In a tournament it starts the next round, and the next games of matches, without waiting for everyone to be ready. Without a next game the error is `noGame`. */
  nextGame: Record<string, never>;
  /** Ends the lobby's game for everyone, as a draw. `between` the games of a match it ends the match. It ends a whole draft or tournament. Without either the error is `noGame`. */
  endGame: Record<string, never>;
  /** Closes a lobby, whoever leads it, and ends its game. The error is `noLobby` when there is no such lobby. */
  closeLobby: {
    lobby: LobbyId;
  };
  /** Says something to everyone in your lobby. Someone who says a lot in a short time gets the error `chatTooFast`. */
  chat: {
    /** What to say, on one line. */
    text: string;
  };
  /** Starts a game at the main table, for the admin alone or with the players they put there with `sit`. For a game with others, a lobby is simpler. A game that is running there ends first. Everyone at the table gets `started` and `seats`. When a deck breaks the mode's rules the error is `illegalDeck`. Any other start that fails gets `setupFailed`. A game that Forge refuses only as it begins gets `setupFailed` after `started`. */
  startSoloGame: {
    setup: GameSetup;
  };
  /** Puts a player on a seat, with all their connections, and sends them `seated`. They leave the seat they had. The error is `noGame` for a table that isn't open. */
  sit: {
    /** The player's id. The admin themself unless given. */
    player?: string;
    table: Table;
    /** The seat, from 0 in the order of the game's seats. */
    seat: number;
  };
  /** Starts the next game of the main table's match, once a game of it is over and the match isn't. Forge first asks each person to sideboard, where the match allows it. Without a next game the error is `setupFailed`. Any other start ends the match. */
  nextSoloGame: Record<string, never>;
  /** Ends the main table's game for everyone still in it, as a draw. Open questions get Forge's own answers. When no game runs the error is `noGame`. */
  endSoloGame: Record<string, never>;
  /** Stops what Forge is setting up: the questions before a game or an event, and a draft in progress. */
  cancelSetup: Record<string, never>;
  /**
   * A button or a click in the seat's game. What isn't possible at the moment is ignored, as Forge ignores such a click, or gets a `notice`. The error is `noGame` when the seat has no running game.
   *
   * | `action` | With | |
   * | --- | --- | --- |
   * | `ok`, `cancel` | `decision` | The prompt's first or second button. |
   * | `card` | `id` | Click a card: cast it, play it, use it, choose it, attack, block or pay with it. |
   * | `player` | `id` | Click a player. |
   * | `stack` | `id` | Click a spell or ability on the stack. |
   * | `mana` | `color` | Pay with one mana from the pool: `W`, `U`, `B`, `R`, `G` or `C`. |
   * | `alphaStrike` | | Attack with everything. |
   * | `undo` | | Undo the last action, where Forge can. |
   * | `passUntilEndOfTurn` | `decision` | Pass until the end of the turn. |
   * | `yield` | `until`, `decision` | Pass until the `stack` is empty, or until a `step`: `phase` of `player`'s turn. `none` stops. |
   * | `autoYield` | `key`, `on` | Always pass on the ability with this `yieldKey`, or stop with `on` false. |
   * | `concede` | | Concede the game. |
   */
  act: {
    /** What was done. */
    action: "ok" | "cancel" | "card" | "player" | "stack" | "mana" | "alphaStrike" | "undo" | "passUntilEndOfTurn" | "yield" | "autoYield" | "concede";
    /** The card's, player's or stack item's id. */
    id?: number;
    /** A type of mana. */
    color?: "W" | "U" | "B" | "R" | "G" | "C";
    /** The prompt's `decision`. Without one, the press counts as current. */
    decision?: number | null;
    /** For `yield`. */
    until?: "stack" | "step" | "none";
    /** For `yield` until a step: whose turn. */
    player?: number;
    /** For `yield` until a step: which. */
    phase?: "UPKEEP" | "DRAW" | "MAIN1" | "COMBAT_BEGIN" | "COMBAT_DECLARE_ATTACKERS" | "COMBAT_DECLARE_BLOCKERS" | "COMBAT_FIRST_STRIKE_DAMAGE" | "COMBAT_DAMAGE" | "COMBAT_END" | "MAIN2" | "END_OF_TURN";
    /** For `autoYield`. */
    key?: string;
    /** For `autoYield`. True unless given. */
    on?: boolean;
  };
  /** Answers a question. One that is answered already is ignored. */
  answer: {
    /** The question's id. */
    id: number;
    /** The answer, as `ask` says. */
    value: unknown;
  };
  /** How the player likes to play. It counts from now on, at every seat they take. What is left out is as Forge has it, not as it was before. Forge also stops for anything that needs a decision, such as blockers. */
  personal: {
    /** The steps where you get priority with an empty stack. Forge passes for you at the others. */
    stops?: {
      /** On your own turn. `MAIN1`, `COMBAT_DECLARE_ATTACKERS` and `MAIN2` unless given. */
      mine?: ("UNTAP" | "UPKEEP" | "DRAW" | "MAIN1" | "COMBAT_BEGIN" | "COMBAT_DECLARE_ATTACKERS" | "COMBAT_DECLARE_BLOCKERS" | "COMBAT_FIRST_STRIKE_DAMAGE" | "COMBAT_DAMAGE" | "COMBAT_END" | "MAIN2" | "END_OF_TURN" | "CLEANUP")[];
      /** On everyone else's. `COMBAT_DECLARE_BLOCKERS` and `END_OF_TURN` unless given. */
      theirs?: ("UNTAP" | "UPKEEP" | "DRAW" | "MAIN1" | "COMBAT_BEGIN" | "COMBAT_DECLARE_ATTACKERS" | "COMBAT_DECLARE_BLOCKERS" | "COMBAT_FIRST_STRIKE_DAMAGE" | "COMBAT_DAMAGE" | "COMBAT_END" | "MAIN2" | "END_OF_TURN" | "CLEANUP")[];
    };
    /** What ends a yield (`act` with `yield`). */
    interrupts?: {
      /** You are attacked. True unless given. */
      attackers?: boolean;
      /** An opponent casts a spell or uses an ability. True unless given. */
      opponentSpell?: boolean;
      /** You or something of yours becomes a target. */
      targeting?: boolean;
      /** An ability triggers. */
      triggers?: boolean;
      /** Something is revealed. */
      reveal?: boolean;
      /** A spell would remove many permanents. */
      massRemoval?: boolean;
    };
    /** When you are asked the order of cards that go to your graveyard together. `relevant`, the default, is only while a card in play cares. */
    graveyardOrder?: "never" | "relevant" | "always";
  };
  /** Asks for the deck list. A player who isn't the admin gets only Forge's precons, unless the server's setting `shareSavedDecks` is on. */
  listDecks: Record<string, never>;
  /** Asks for a deck's cards: a listed deck by its `id`, or a deck of your own as `deck`, which is answered with everything Forge knows of its cards. Send one of the two. A player who isn't the admin can open only Forge's precons and decks sent as `deck`, unless the server's setting `shareSavedDecks` is on. Asking for another deck gets the error `notAllowed`. A deck that isn't there, or a card Forge doesn't have, gets `deckFailed`. */
  getDeck: {
    /** The deck's id in `decks`. */
    id?: string;
    /** A deck of your own, instead of `id`. */
    deck?: Decklist;
  };
  /** Has Forge check a deck, for every kind and format at once. It doesn't need to be saved or complete. A card Forge doesn't have gets `deckFailed`. */
  checkDeck: {
    /** The deck's cards. */
    sections: Sections;
    /** Also answer with `lines`, the deck line by line as it would be saved with the `name`, `tags`, `comment` and `keyCards` given here. Those four are used only for that. */
    lines?: boolean;
    /** The deck's name, for `lines`. */
    name?: string;
    /** The deck's Forge tags, which replace the ones it has. A tag can't be blank or hold a comma or a line break. What tags mean is up to you, but for one kind: `token:<script>=<set>|<number>` chooses the printing (`tokenPrintings`) that a game shows the deck's tokens of that kind in. Left out, a saved deck keeps its tags. */
    tags?: string[];
    /** The deck's Forge comment. `null` or empty clears it. Left out, a saved deck keeps its comment. */
    comment?: string | null;
    /** Names of the cards that a deck list shows the deck by. The first one the deck plays is its `keyCard`. A name can't be blank or hold a `;`. An empty list clears them. Left out, a saved deck keeps its key cards. */
    keyCards?: string[];
  };
  /** Saves a deck on this computer, where Forge's own deck editor finds it too. An unfinished or illegal deck can be saved. Every connection gets `decks` afterwards. Without `replace`, a name that another deck of the same kind has gets the error `deckExists`. Anything else that is wrong gets `deckFailed`. */
  saveDeck: {
    /** The deck's name. Its file is named after it, without the characters `\ / : * ? " < > |`, so something must be left without them. */
    name: string;
    /** The kind of deck, which is the folder it is saved in. */
    kind: "constructed" | "commander" | "brawl" | "oathbreaker" | "tinyleaders";
    /** Its cards. */
    sections: Sections;
    /** The deck to save over, one with `editable`. A new `name` or `kind` renames or moves it, so its id changes. While its kind is the same it stays in its subfolder. */
    id?: string;
    /** The id of the deck that this is a copy of. What that deck has besides its cards (tags, comment, key cards, hints for the AI, other sections such as planes) is copied too. Saving over `id` keeps those the same way. */
    from?: string;
    /** Save even over another deck with the same file name. */
    replace?: boolean;
    /** The deck's Forge tags, which replace the ones it has. A tag can't be blank or hold a comma or a line break. What tags mean is up to you, but for one kind: `token:<script>=<set>|<number>` chooses the printing (`tokenPrintings`) that a game shows the deck's tokens of that kind in. Left out, a saved deck keeps its tags. */
    tags?: string[];
    /** The deck's Forge comment. `null` or empty clears it. Left out, a saved deck keeps its comment. */
    comment?: string | null;
    /** Names of the cards that a deck list shows the deck by. The first one the deck plays is its `keyCard`. A name can't be blank or hold a `;`. An empty list clears them. Left out, a saved deck keeps its key cards. */
    keyCards?: string[];
  };
  /** Deletes a deck saved on this computer. Its file is gone from Forge too. Every connection gets `decks` afterwards. An id that can't be one of those decks gets `deckFailed`. */
  deleteDeck: {
    /** The deck's id, starting with `mine:`. */
    id: string;
  };
  /** Asks for every printing of a card. To use one in a deck, send its `set` and `art` with the card. A card Forge doesn't have gets `deckFailed`. */
  cardPrintings: {
    /** The card's name. */
    name: string;
  };
  /** Asks for every token Forge has. They are the same while the server runs. */
  listTokens: Record<string, never>;
  /** Asks for every printing of a token. In a game, Forge gives every token of a kind the same printing, so a frontend that lets a deck choose another shows that choice itself. Something that can't be a token's `script` gets `deckFailed`. */
  tokenPrintings: {
    /** The token's `script` in a deck's `tokens`. Small letters, digits and `_`. */
    script: string;
  };
  /** Reads a decklist that someone pasted, and saves nothing. Forge's importer reads plain lists (`4 Lightning Bolt`), lists with sets and collector numbers as MTG Arena, MTGO, MTGGoldfish and XMage write them, `Name|SET`, headings such as `Commander`, `Deck` and `Sideboard`, `SB:` lines, and a `Deck:` line with a name. A blank text gets `deckFailed`. */
  importDeck: {
    /** The decklist. */
    text: string;
    /** The kind of deck it is for. A `constructed` deck takes a commander only when the text has a `Commander` heading. */
    kind: "constructed" | "commander" | "brawl" | "oathbreaker" | "tinyleaders";
  };
  /** Writes a deck as text to copy. A card Forge doesn't have gets `deckFailed`. */
  exportDeck: {
    /** The deck's name, for the text's first line. */
    name?: string;
    /** Its cards. */
    sections: Sections;
    /** Give each card its set and collector number, as MTG Arena writes them: `4 Llanowar Elves (M19) 314`. `importDeck` reads those back to the same printings. Without it, the text has only names. */
    printings?: boolean;
  };
  /** Asks for the cards an Adventure character owns, to search when editing one of its decks. A deck can also have any number of basic lands. A save that isn't there gets `deckFailed`. */
  campaignCards: {
    /** The save: a campaign deck's `campaign.save`. */
    campaign: string;
  };
  /**
   * Saves a deck in its slot of an Adventure save, as Adventure's own deck editor would. Every connection gets `decks` afterwards. Socket Forge keeps a copy of the save beside it first, and the newest five of those.
   *
   * The deck can have each card as many times as the character owns it, counted by name over all sections. Basic lands are free. A card goes in as the printing you send if the character owns it, else as another that it owns.
   *
   * Errors: `adventureOpen` while Adventure runs, since its next save would undo the change (`closeAdventure` closes it). `saveChanged` when the save changed after you opened the deck, so open it again. `notOwned` with a message that names each card there are too many of. `deckFailed` for anything else.
   */
  saveCampaignDeck: {
    /** The deck's id, starting with `campaign:`. */
    id: string;
    /** Its name. It can't be blank. */
    name: string;
    /** The `campaign.version` of the `deck` you opened. */
    version: number;
    /** Its cards. */
    sections: Sections;
  };
  /** Asks which of these names Forge has no card for. */
  unknownCards: {
    /** Names of cards. */
    names: string[];
  };
  /** Has Forge check a deck that someone brings to a game. Socket Forge doesn't keep it: start the game with the deck itself. A deck that breaks the rules is still answered, with a `problem`. A card or format Forge doesn't have gets `deckFailed`. */
  broughtDeck: {
    /** The deck's name. Longer than 100 characters, it is cut there. Left out, it gets one. */
    name?: string;
    /** Its cards, at most 1000 in all. */
    sections: Sections;
    /** Names of the cards that a deck list shows the deck by. The first one the deck plays is its `keyCard`. A name can't be blank or hold a `;`. An empty list clears them. Left out, a saved deck keeps its key cards. */
    keyCards?: string[];
    /** The code of a format the deck must be legal in. Left out, it must keep to the rules for its kind: Commander's for a deck with a commander, else those for any constructed deck. */
    filter?: "brawl" | "oathbreaker" | "tinyleaders" | "duelcommander" | "predh" | "standard" | "pioneer" | "historic" | "modern" | "premodern" | "legacy" | "vintage" | "pauper";
    /** Check no deck rules, only that there aren't too many cards. */
    anyDeck?: boolean;
  };
  /** Asks how many cards have a picture on this computer, and what can be downloaded. It looks for the file of every printing, so the answer can take a few seconds. A format or a set Forge doesn't have gets `badMessage`. */
  cardImages: {
    /** The cards to count. Every card when left out. */
    scope?: ImageScope;
  };
  /** Starts downloading the pictures that are missing, one at a time. Its progress follows as `cardImages`, to each of the admin's connections. While another download runs it gets the error `busy`, and a format or a set Forge doesn't have gets `badMessage`. */
  downloadCardImages: {
    /** The cards to get pictures of. Every card when left out. */
    scope?: ImageScope;
  };
  /** Stops the download after the picture it is on. The admin's connections get `cardImages` with the state `cancelled`, maybe twice. When nothing is downloading, nothing happens. */
  cancelCardImages: Record<string, never>;
  /** Asks what can be drafted. */
  draftChoices: Record<string, never>;
  /** Asks which sets have boosters to open. */
  boosterSets: Record<string, never>;
  /** Opens boosters of a set, as Forge makes them for a draft. The cards are only told, and not kept anywhere. A set without boosters gets the error `setupFailed`. */
  openBoosters: {
    /** The set's `code` in `boosterSets`. */
    set: string;
    /** How many boosters. 1 when left out. */
    count?: number;
  };
  /** Picks a card from the pack in `draftPack`. The error is `latePick` when that pick is no longer yours to make, because the time ran out or you made it already, and `noGame` when you aren't drafting. */
  pickCard: {
    /** The `round` of the `draftPack` you answer. */
    round: number;
    /** Its `pick`. */
    pick: number;
    /** The card, by its place in `pack`, from 0. */
    index: number;
  };
  /** Asks for the decks that Forge's AIs drafted, to save them. The error is `lobbyPlaying` during a game. */
  draftedDecks: Record<string, never>;
  /** Asks for the tournaments that weren't played to the end. */
  listTournaments: Record<string, never>;
  /** Opens a lobby that goes on with a saved tournament. You lead it, and it isn't open to everyone until you say so. The error is `noTournament` when there is no such tournament, and `inLobby` when you are in a lobby or it is open in one already. */
  resumeTournament: {
    /** Its id. */
    tournament: string;
  };
  /** Deletes a saved tournament. */
  deleteTournament: {
    /** Its id. */
    tournament: string;
  };
  /** Asks for the saved games that you may see. */
  listSavedGames: Record<string, never>;
  /** Asks for one saved game, with its decks and log. The error is `noGame` when there is none with this id, or not for you. */
  getSavedGame: {
    game: Game;
  };
  /** Asks for some of a saved game's boards. The answer has fewer than you asked for at the end of the game. */
  getBoards: {
    game: Game;
    /** The first board to get, from 0. */
    from: number;
    /** How many. 20 unless given. */
    count?: number;
  };
  /** Deletes a saved game for good. The error is `noGame` when there is none with this id. */
  deleteSavedGame: {
    game: Game;
  };
  /** Asks for the events there are. */
  limitedEvents: Record<string, never>;
  /** Asks for one event, to build its deck. Gets the error `limitedFailed` when there is none by that name. */
  getLimited: {
    /** The event's `kind`. */
    kind: LimitedKind;
    /** The event's `name`. */
    name: string;
  };
  /**
   * Saves the player's deck for an event. `limitedEvent` answers it, then `limitedEvents` follows.
   *
   * The deck can hold each card as many times as the pool has it, and any number of Plains, Island, Swamp, Mountain, Forest and Wastes. The rest of the pool goes to the sideboard. Each card keeps its printing from the pool. A deck the pool can't make gets the error `limitedFailed`. The deck's size isn't checked until it is played, and `problem` says what is wrong with it.
   *
   * When the event is from a draft at a table, everyone also gets `decks`.
   */
  saveLimited: {
    /** The event's `kind`. */
    kind: LimitedKind;
    /** The event's `name`. */
    name: string;
    /** The main deck. Empty when left out. */
    main?: LimitedDeckLine[];
    /** The commander, or two that can be partners, for a Commander draft. */
    commander?: LimitedDeckLine[];
  };
  /** Deletes an event, from Forge as well. Gets the error `limitedFailed` when there is none by that name. */
  deleteLimited: {
    /** The event's `kind`. */
    kind: LimitedKind;
    /** The event's `name`. */
    name: string;
  };
  /**
   * Makes an event. Any setup or draft that is still going stops.
   *
   * Forge's questions come first, as `ask` messages. Then a `booster` or `winston` event sends its first `draft`, and `limitedEvent` and `limitedEvents` when it is done. A `sealed` event has no `draft`: it goes straight to `limitedEvent` and `limitedEvents`.
   *
   * The error is `setupCancelled` when a question is answered with nothing, and `setupFailed` when Forge can't make the event. After `cancelSetup`, or when another request takes its place, no event comes and `done` answers it if nothing else has.
   */
  startLimited: {
    /** What to make: a Sealed pool, a booster draft or a Winston draft. The event of a `booster` has the kind `draft`. */
    kind: "sealed" | "booster" | "winston";
    /** Where the cards come from. `Full`: every card. `Block`: a block or set, which is also where the Commander sets are, for a Commander draft. `Prerelease`: a prerelease, for `sealed` only. `FantasyBlock`: one of Forge's made-up blocks. `Custom`: Forge's cubes and custom drafts. `Chaos`: packs of many sets, for drafts only. `Import`: a cube from CubeCobra, whose id is asked for as text. */
    pool: "Full" | "Block" | "Prerelease" | "FantasyBlock" | "Custom" | "Chaos" | "Import";
    /** The name of the block, set or prerelease, so that isn't asked. Any other question still is. */
    block?: string;
  };
  /** Answers a `draft`. The next `draft` follows, or `limitedEvent` after the last pick. A pick that can't be used gets the same `draft` again, with `error`. Does nothing when no draft is going on. */
  draftPick: {
    /** In a booster draft: the card to take, by its `i` in `pack`. */
    i?: number;
    /** In a Winston draft: true takes the pile, false passes it. Passing the last pile takes the top card of the deck. */
    take?: boolean;
  };
  /**
   * Plays an event's deck against its AI decks: one game, or a run of several. `limitedRun` goes to everyone at the table, then `started` and the first game follow.
   *
   * The error is `illegalDeck` when the deck breaks the event's rules (fewer than 40 cards), `limitedFailed` for an event or opponent that isn't there, and `setupFailed` when the game can't start.
   */
  playLimited: {
    /** The event's `kind`. */
    kind: LimitedKind;
    /** The event's `name`. */
    name: string;
    /** Play one game against this AI deck: its place in the event's `opponents`, from 0. When left out, one is picked at random. */
    opponent?: number;
    /** Play a run of this many games instead, against the AI decks in order, never one twice. At most as many as there are AI decks. Ignored with `opponent`. */
    rounds?: number;
    /** Play even if the deck breaks the rules. */
    allowIllegal?: boolean;
  };
  /** Starts the next round of the run, once this one is over. `limitedRun` goes to everyone at the table, then `started` and the game follow. Gets the error `limitedFailed` when there is no next round. */
  limitedNext: Record<string, never>;
  /** Ends the run. A game still being played goes on, and isn't counted. Starting any other game ends the run too. */
  limitedQuit: Record<string, never>;
  /** Asks for the Jumpstart blocks that `startSealed` can deal. */
  listBlocks: Record<string, never>;
  /**
   * Deals each player a deck from a Jumpstart block and starts a game, in place of the one being played. You are in seat 0, and Forge's AI has the other seats.
   *
   * Each of your packets is asked for first, as an `ask` with `setup` true. The opponents' packets are chosen at random. Then `started` and the game follow. `cancelSetup`, or starting something else, stops it, and then no game follows. The error is `setupFailed` when a block can't be dealt.
   */
  startSealed: {
    /** The block your packets come from: a `name` from `blocks`. */
    block: string;
    /** The block of each opponent. There is one opponent for each. */
    opponents: string[];
  };
  /** Asks for the puzzles. Gets the error `setupFailed` when Forge's puzzle files can't be read. */
  listPuzzles: Record<string, never>;
  /** Starts a puzzle, in place of the game being played. `started` and the game follow. An unknown puzzle, or one Forge can't start, gets the error `setupFailed`. */
  startPuzzle: {
    /** The puzzle's `id`. */
    puzzle: string;
  };
  /** Asks for the saved gauntlets, Forge's contests and the choices for a new one. Gets the error `gauntletFailed` when Forge's files can't be read. */
  listGauntlets: Record<string, never>;
  /**
   * Makes a gauntlet, saves it, and starts its first round in place of the game being played. `started`, `seats`, `gauntlet` and the game follow.
   *
   * The error is `illegalDeck` when a Commander gauntlet has a deck that breaks Commander's rules, and `setupFailed` for anything else.
   */
  startGauntlet: {
    /** `quick`: Forge picks the opponents. It is named `Quick_1`, `Quick_2` and so on, and its file is deleted when it ends. `commander`: the same by Commander's rules, named `Commander_1`. `custom`: you choose each opponent's deck, and it is named `Custom_1`. `contest`: a copy of one of Forge's contests, named after it (`DotP Preconstructed_1`). */
    kind: "quick" | "commander" | "custom" | "contest";
    /** The id of the player's deck, from `decks`. */
    deck: string;
    /** For `quick` and `commander`: how many opponents. 3 when left out. The gauntlet can have fewer, as Forge skips a kind of deck it finds none of. */
    opponents?: number;
    /** For `quick` and `commander`, which need it: the kinds of deck the opponents can have, from `deckTypes` in `gauntlets`. Forge picks one of them at random for each opponent. */
    deckTypes?: GauntletDeckType[];
    /** For `custom`: play it by Commander's rules. */
    commander?: boolean;
    /** For `custom`, which needs it: the ids of the opponents' decks, from `decks`, in the order they are played. */
    decks?: string[];
    /** For `contest`, which needs it: the contest's `name` or `title`. */
    contest?: string;
    /** Each round is the best of this many games. When left out, Forge's preference (`gamesPerMatch` in `gauntlets`). */
    gamesPerMatch?: 1 | 3 | 5;
  };
  /** Goes on with a gauntlet. When a round's match isn't over, this starts its next game. Otherwise it starts the round after the last one won. `started`, `seats`, `gauntlet` and the game follow. Gets the error `setupFailed` when it can't start, which includes a deck that breaks Commander's rules. */
  playGauntlet: {
    /** The gauntlet's `name`. */
    name: string;
    /** The id of the player's deck, for a gauntlet that has none. The gauntlet keeps it. Ignored when it has one. */
    deck?: string;
    /** Each round from now on is the best of this many games. When left out, Forge's preference (`gamesPerMatch` in `gauntlets`). Ignored in the middle of a match. */
    gamesPerMatch?: 1 | 3 | 5;
  };
  /** Leaves the gauntlet being played, after one of its games. In the middle of a round's match (`outcome` was `nextGame`), the gauntlet goes back to its first round. Otherwise it stays as it was saved. */
  quitGauntlet: Record<string, never>;
  /**
   * Renames a saved gauntlet, also while it is being played. A quick gauntlet with a new name is no longer deleted when it ends.
   *
   * Gets the error `gauntletFailed` for a name that is empty, that starts with `LOCKED_`, or that a saved gauntlet already has. Upper and lower case count as the same, so a gauntlet's name can't be changed in case alone. Its own name, unchanged, is fine and does nothing.
   */
  renameGauntlet: {
    /** The gauntlet's `name`. */
    name: string;
    /** The new name. Letters, digits, spaces, `-` and `_` are kept, and anything else is left out. */
    to: string;
  };
  /** Deletes a saved gauntlet. Gets the error `gauntletFailed` when there is none with that name. */
  deleteGauntlet: {
    /** The gauntlet's `name`. */
    name: string;
  };
  /** Asks for the saved quests. */
  quests: Record<string, never>;
  /** Asks what a new quest can be made with. */
  questOptions: Record<string, never>;
  /** Makes a new quest and opens it. `quest` answers it, then `quests` follows. Gets the error `questName` when the name is taken, and `questFailed` when a choice can't be used. */
  questNew: {
    /** The quest's name. Letters, digits, spaces, `-` and `_` are kept, and anything else is left out. */
    name: string;
    /** 0 easy (when left out), 1 medium, 2 hard, 3 expert. */
    difficulty?: number;
    /** `fantasy` adds challenges, pets, the bazaar and a life total that grows. `classic` when left out. */
    mode?: "classic" | "fantasy";
    /** Play by Commander's rules. False when left out. */
    commander?: boolean;
    /** The world to start in: a `name` from `worlds` in `questOptions`. Its `defaultWorld` when left out. */
    world?: string;
    /** Where the starting cards come from. `Complete` (when left out): every card. `Sanctioned`: a format, in `format`. `Casual`: sets, in `sets`. `Precon`: a starter deck, in `precon`. `DraftDeck`, `SealedDeck` and `Cube`: one of the player's events or one of Forge's cubes, in `deck`. Ignored in a world that has a format of its own. */
    pool?: "Complete" | "Sanctioned" | "Casual" | "Precon" | "DraftDeck" | "SealedDeck" | "Cube";
    /** For `Sanctioned`, which needs it: one of `formats` in `questOptions`. */
    format?: string;
    /** For `Casual`: Forge's set codes. Every set when left out or empty. */
    sets?: string[];
    /** For `Precon`, which needs it: one of `precons` in `questOptions`. */
    precon?: string;
    /** For `DraftDeck`, `SealedDeck` and `Cube`, which need it: a name from `decks` in `questOptions`. */
    deck?: string;
    /** How the starting cards are dealt. `balanced` (when left out): evenly over `colors`. `random`: any colors. `surprise`: evenly over colors Forge picks. `boosters`: from boosters. */
    distribution?: "balanced" | "random" | "surprise" | "boosters";
    /** For `balanced`: the colors to favor. `C` is colorless. */
    colors?: ("W" | "U" | "B" | "R" | "G" | "C")[];
    /** For `boosters`: how many. 10 when left out. */
    boosters?: number;
    /** Include artifacts. True when left out. */
    artifacts?: boolean;
    /** Start with every card of the pool. False when left out. */
    completeSet?: boolean;
    /** Allow more than one of a card. False when left out. */
    duplicates?: boolean;
    /** Where the cards to win come from: every card, a format in `prizeFormat`, or sets in `prizeSets`. When left out, the same as the starting cards. */
    prizes?: "Complete" | "Sanctioned" | "Casual";
    /** For prizes that are `Sanctioned`, which need it: one of `formats` in `questOptions`. */
    prizeFormat?: string;
    /** For prizes that are `Casual`: Forge's set codes. Every set when left out or empty. */
    prizeSets?: string[];
    /** Let the player unlock more sets. True when left out. */
    unlocks?: boolean;
  };
  /** Opens a quest. Forge opens it next time too. */
  questLoad: {
    /** The quest's name. */
    name: string;
  };
  /** Deletes a quest and Forge's backup of it. `quests` answers it, then `quest` follows. */
  questDelete: {
    /** The quest's name. */
    name: string;
  };
  /** Asks for the open quest. */
  quest: Record<string, never>;
  /** Changes what the player takes into each match, in a Fantasy quest. A field left out stays as it is. Gets the error `questFailed` for something the player doesn't own. */
  questLoadout: {
    /** Start with the plant on the battlefield. */
    plant?: boolean;
    /** The pet to start with, one of `pets` in the quest's `loadout`. Null for none. */
    pet?: string | null;
    /** Play the best of this many games, one of `matchLengths` in the quest's `loadout`. */
    matchLength?: 1 | 3 | 5;
  };
  /** Flies the zeppelin, which brings new challenges. It can fly once between matches. Gets the error `questFailed` when it can't. */
  questZeppelin: Record<string, never>;
  /** Unlocks a set for credits. Forge asks which one first. */
  questUnlock: Record<string, never>;
  /** Travels to another world. Forge asks which one first. */
  questTravel: Record<string, never>;
  /** Asks for one of the quest's decks, with the player's cards to build it from. */
  questDeck: {
    /** The deck's name. Leave it out for a new deck. */
    name?: string;
  };
  /**
   * Saves a deck, and makes it the one the player plays with. `questDeck` answers it, then `quest` follows.
   *
   * A deck can hold each card as many times as the player owns it, over all its sections, and any number of Plains, Island, Swamp, Mountain, Forest and Wastes. Each card keeps a printing the player owns. Anything else gets the error `questFailed`. The quest's deck rules aren't checked here: `problem` says what is wrong.
   */
  questSaveDeck: {
    /** The deck's name. It can't have any of `\ / : * ? " < > |`. A deck that already has it is replaced. */
    name: string;
    /** The name the deck had. When it isn't `name`, the deck is renamed. */
    oldName?: string;
    /** The main deck. Empty when left out. */
    main?: QuestDeckLine[];
    /** The sideboard. */
    sideboard?: QuestDeckLine[];
    /** The commander, or two that are partners. */
    commander?: QuestDeckLine[];
  };
  /** Deletes one of the quest's decks. The cards stay in the collection. */
  questDeleteDeck: {
    /** The deck's name. */
    name: string;
  };
  /** Chooses the deck that duels and challenges are played with. */
  questSelectDeck: {
    /** The deck's name. */
    name: string;
  };
  /** Asks for the shop. */
  questShop: Record<string, never>;
  /**
   * Buys from the shop. `questShop` answers it, then `quest` follows. A sealed product is opened at once, and its cards come first, as `questCards`. A deck's cards join the collection and the deck joins the quest's decks.
   *
   * Forge asks before it sells a deck with cards it doesn't show. Gets the error `questCredits` when the player can't pay, and `questFailed` when something isn't there any more. Nothing is bought then.
   */
  questBuy: {
    /** What to buy, from `shop`. */
    items: QuestItemCount[];
  };
  /** Sells cards to the shop. `questShop` answers it, then `quest` follows. Gets the error `questFailed` for more than the player owns. */
  questSell: {
    /** What to sell, from `owned`. */
    items: QuestItemCount[];
  };
  /** Sells every card beyond what a deck can use: more than four of most cards, or more than one in a Commander quest. */
  questSellExtras: Record<string, never>;
  /** Asks for the bazaar. Gets the error `questFailed` in a quest that isn't Fantasy, which has none. */
  questBazaar: Record<string, never>;
  /** Buys from the bazaar. `questBazaar` answers it, then `quest` follows. Gets the error `questCredits` when the player can't pay. */
  questBazaarBuy: {
    /** The stall's `name`. */
    stall: string;
    /** The item's `i`. */
    i: number;
    /** The item's `name`. With it, the purchase is refused when the stall has changed and something else is in that place. */
    name?: string;
  };
  /**
   * Starts a duel or a challenge, in place of the game being played. `started` and the game follow, and `questResult` after each game.
   *
   * The player is in seat 0 with the chosen deck, or the challenge's own, and Forge's AI is in seat 1. The quest sets the life totals, the cards that start on the battlefield, the length of the match and whether it is played for ante.
   *
   * Gets the error `questNoDeck` when no deck is chosen, `illegalDeck` when it breaks the quest's rules, and `questFailed` when the match isn't on offer any more. The rules are only checked while Forge's preference to enforce deck legality is on.
   */
  questPlay: {
    /** Which list it is from. */
    kind: "duel" | "challenge";
    /** A duel, which needs it: its `i` in the last `quest`. */
    i?: number;
    /** A duel's `title`. With it, the duel is refused when the list has changed and another is in that place. */
    title?: string;
    /** A challenge, which needs it: its `id`. */
    id?: string;
    /** Play even if the deck breaks the rules. */
    allowIllegal?: boolean;
  };
  /** Plays the next game of the match, after a `questResult` with `canContinue`. `started`, `seats` and the game follow. Gets the error `questFailed` when there is no next game. */
  questContinue: Record<string, never>;
  /** Gives up the match between two of its games, after a `questResult` with `canContinue`. It counts as lost, and in a tournament the opponent goes on. `quest` answers it, and `questDrafts` follows when the match was a tournament's. Gets the error `questFailed` when there is no match to give up. */
  questQuit: Record<string, never>;
  /** Asks for the quest's tournaments. A tournament is a booster draft with seven AI players, then up to three rounds of matches against them. */
  questDrafts: Record<string, never>;
  /**
   * Pays for a tournament and drafts. Each pick comes as a `draft`, answered with `draftPick`. After the last one, `limitedEvent` with the kind `questDraft` and `new` true has the cards, and `questDrafts` follows. Build the deck with `saveLimited` and that kind, then send `questDraftStart`.
   *
   * `cancelSetup` stops the draft and gives the credits back, and `questDrafts` follows. Any other draft that is going on stops. Gets the error `questCredits` when the player can't pay.
   */
  questDraftJoin: {
    /** The tournament's `i` in `events`. */
    i: number;
  };
  /** Starts the tournament, once its deck is built. Gets the error `illegalDeck` when the deck breaks the rules of a limited deck, which is only checked while Forge's preference to enforce deck legality is on. */
  questDraftStart: Record<string, never>;
  /**
   * Starts the player's next match in the tournament, a best of three. Forge decides the matches between AI players that come before it. `questDrafts` answers it, then `started` and the game follow.
   *
   * Gets the error `illegalDeck` when the deck breaks the rules and Forge's preference to enforce deck legality is on, and `questFailed` when the tournament hasn't started. When the player has no match left, the error `questNoMatch` follows `questDrafts`.
   */
  questDraftNext: {
    /** Play even if the deck breaks the rules. */
    allowIllegal?: boolean;
  };
  /** Leaves the tournament, or takes its prizes once the player has no match left. Forge asks first when there is something to lose. Prize cards come as `questCards`. `questDrafts` answers it, then `quest` follows. */
  questDraftLeave: Record<string, never>;
  /** Spends a draft token on a tournament of the player's choice. Forge asks which one first. */
  questSpendToken: Record<string, never>;
  /** Asks for the saved conquests. */
  conquests: Record<string, never>;
  /** Opens a saved conquest. Forge opens it next time too. */
  loadConquest: {
    /** The conquest's name. */
    name: string;
  };
  /** Deletes a saved conquest. The open one can't be deleted during a battle. */
  deleteConquest: {
    /** The conquest's name. */
    name: string;
  };
  /** Asks for the planes: where a new conquest can start, or where to planeswalk. */
  conquestPlanes: Record<string, never>;
  /** Asks for the commanders a new conquest on a plane can start with. */
  conquestStartCommanders: {
    /** The plane's `name`. */
    plane: string;
  };
  /** Asks for the planeswalkers a new conquest can start with, which goes by its commander's color identity. */
  conquestStartPlaneswalkers: {
    /** The plane's `name`. */
    plane: string;
    /** The commander's name. */
    commander: string;
    /** The code of the commander's set. When left out, the first with that name. */
    set?: string;
  };
  /**
   * Makes a conquest and opens it. Forge asks for its name first, as an `ask` with the kind `input`. Then it builds the commander's deck from the plane's cards, and unlocks them. `conquest` comes with `new` true.
   *
   * Gets the error `setupCancelled` when no name is given, and `conquestFailed` when the name is taken.
   */
  newConquest: {
    /** The plane's `name`. */
    plane: string;
    /** The commander's name, from `conquestStartCommanders`. */
    commander: string;
    /** The code of the commander's set. When left out, the first with that name. */
    commanderSet?: string;
    /** The planeswalker's name, from `conquestStartPlaneswalkers`. */
    planeswalker: string;
    /** The code of the planeswalker's set. When left out, the first with that name. */
    planeswalkerSet?: string;
  };
  /** Asks for the open conquest. The one played last is opened when none is. */
  conquest: Record<string, never>;
  /** Walks to a square, along squares that are conquered. `conquest` comes with the `path`. Leaving a square whose event opened a secret plane closes that plane again. Gets the error `conquestFailed` for a square that is out of reach, or during a battle. */
  conquestMove: {
    /** The square's region, from 0. */
    region: number;
    /** Its row, from 0. */
    row: number;
    /** Its column, from 0. */
    col: number;
  };
  /** Goes to a plane that is unlocked, to the square the player last stood on there. A plane that isn't is unlocked instead, for `unlockCost` emblems, without going there. `conquest` answers it, then `conquestPlanes` follows. Gets the error `conquestFailed` without enough emblems, or during a battle. */
  conquestPlaneswalk: {
    /** The plane's `name`. */
    plane: string;
  };
  /** Asks for the conquest's statistics. */
  conquestStats: Record<string, never>;
  /**
   * Battles the event where the planeswalker stands, or the chaos battle that waits, in place of the game being played. `started`, `seats` and the game follow, then `conquestResult`. The player is in seat 0 with the selected commander's deck, and Forge's AI is in seat 1. An event is one game, and a chaos battle the best of three.
   *
   * Gets the error `conquestFailed` when the commander's deck breaks the rules, or while another battle is being played. When the game can't start, the error is `setupFailed` and `conquest` follows it.
   */
  conquestBattle: {
    /** Start the chaos battle that waits. */
    chaos?: boolean;
  };
  /**
   * Chooses what comes after a battle's game, from the `actions` of `conquestResult`.
   *
   * `quit` ends the battle: `conquestRewards`, `conquestResult` with `done`, then `conquest`. `retry` ends it in the same way and starts it again, so `started` and the game come in place of `conquest`. `continue` plays the next game of a chaos battle, and only `started` and the game follow. When no battle waits for this, only `conquest` comes.
   *
   * Gets the error `conquestFailed` for an action that isn't on offer.
   */
  conquestEnd: {
    /** `quit` when left out. */
    action?: "continue" | "retry" | "quit";
  };
  /** Chooses the commander to battle with. Gets the error `conquestFailed` when its deck breaks the rules, or during a battle. */
  conquestCommander: {
    /** The commander's name. */
    name: string;
    /** The code of its set. When left out, the first with that name. */
    set?: string;
  };
  /** Chooses the planeswalker, from `planeswalkers`. */
  conquestPlaneswalker: {
    /** The planeswalker's name. */
    name: string;
    /** The code of its set. When left out, the first with that name. */
    set?: string;
  };
  /** Asks for a commander's deck. */
  conquestDeck: {
    /** The commander's name. */
    commander: string;
    /** The code of its set. When left out, the first with that name. */
    set?: string;
  };
  /**
   * Saves a commander's deck. `conquestDeck` answers it, then `conquest` follows.
   *
   * A deck can hold each card as many times as the player has unlocked it, counting each printing once, and any number of Plains, Island, Swamp, Mountain, Forest and Wastes. Anything else gets the error `conquestFailed`, and so does saving during a battle, or before a battle whose game is over is ended. The deck's rules aren't checked here: `problem` says what is wrong.
   */
  saveConquestDeck: {
    /** The commander's name. The deck keeps it. */
    commander: string;
    /** The code of its set. When left out, the first with that name. */
    set?: string;
    /** The deck, without the commander. */
    main: ConquestDeckLine[];
  };
  /** Looks into the Aether: the cards of the plane that aren't unlocked yet, without basic lands. */
  conquestAether: {
    /** Which cards to look among. */
    filters?: ConquestFilters;
  };
  /**
   * Pulls a card from the Aether, for the shards in `cost`. `conquestAether` comes with the card in `pulled`, then `conquest` follows.
   *
   * The card is of the chosen rarity or, with some luck, a higher one. Gets the error `conquestFailed` when no card of the chosen rarity fits, or without enough shards.
   */
  conquestPull: {
    /** Which cards to pull from. */
    filters?: ConquestFilters;
  };
  /** Asks for the unlocked cards. */
  conquestCollection: Record<string, never>;
  /** Exiles cards for shards. Exiled cards can't be used until they are retrieved. Forge asks to confirm first. `conquestCollection` answers it, then `conquest` follows, also when the player says no. Forge doesn't exile the current planeswalker, a commander with a deck, or a card in a commander's deck: it says so in an `ask`, and nothing changes. Gets the error `conquestFailed` for a card that isn't unlocked or is already in exile, or during a battle. */
  conquestExile: {
    /** The cards to exile. */
    cards: ConquestCardChoice[];
  };
  /** Takes cards back from exile, for shards. Forge asks to confirm first, or says in an `ask` that there aren't enough shards. `conquestCollection` answers it, then `conquest` follows, also when the player says no. Gets the error `conquestFailed` for a card that isn't in exile, or during a battle. */
  conquestRetrieve: {
    /** The cards to retrieve. */
    cards: ConquestCardChoice[];
  };
  /** Starts Adventure, or finds the one that is already running. The first start can take minutes. A server that can't start Adventure answers with the error `noAdventure`. */
  startAdventure: Record<string, never>;
  /**
   * Has the Adventure that is running save its game and quit, so that its decks can be changed. Send it to the server that started Adventure. The answer comes once Adventure is gone, which can take a while, or at once when none was running. Every connection then gets `decks`, and `getDeck` has a campaign deck's new `version`.
   *
   * Errors: `adventureBusy` during a duel, when Adventure can't save. `adventureUnreachable` when it doesn't answer, so the player has to close it. `failed` when it couldn't save. `adventureOpen` when it saved but is still closing, so try again in a moment.
   */
  closeAdventure: Record<string, never>;
  /** Something the player did on Adventure's screen. Send it to Adventure's own server, when its `welcome` has `adventureScreen`. The fields are those of a browser's events, and which ones count depends on `kind`. It doesn't need a `ref`, and what it does shows on the screen. */
  adventureInput: {
    /** `move`: the pointer moved. `down` and `up`: a mouse button. `wheel`: the mouse wheel. `key`: a key. `text`: text that was typed, for text fields. Send it besides the `key`. `focus`: your window got or lost the focus. Without it, Adventure is silent and ignores game controllers. */
    kind: "move" | "down" | "up" | "wheel" | "key" | "text" | "focus";
    /** With `move`, `down`, `up` and `wheel`: where the pointer is across the picture, from 0 at the left to 1 at the right. A value outside counts as the edge. */
    x?: number;
    /** The same down the picture, from 0 at the top to 1 at the bottom. */
    y?: number;
    /** With `down` and `up`: `MouseEvent.button`. 0 is left, 1 middle, 2 right, 3 back and 4 forward. 0 when left out. */
    button?: number;
    /** With `wheel`: `WheelEvent.deltaX` in pixels. */
    dx?: number;
    /** With `wheel`: `WheelEvent.deltaY` in pixels. A notch of the wheel is 100. */
    dy?: number;
    /** With `key`: `KeyboardEvent.code`, such as `KeyW`. One that Adventure has no use for is ignored. */
    code?: string;
    /** With `key`: what the key did. `down` when left out. */
    action?: "down" | "up" | "repeat";
    /** With `text`: what was typed. Control characters are left out. */
    text?: string;
    /** With `focus`: whether your window has the focus now. */
    focused?: boolean;
    /** With `down`, `up` and `key`: which of these keys are held. One left out isn't. */
    mods?: {
      /** Shift. */
      shift?: boolean;
      /** Ctrl. */
      ctrl?: boolean;
      /** Alt. */
      alt?: boolean;
      /** The Windows or Command key. */
      meta?: boolean;
    };
  };
  /** Answers a question of your lobby's mode. The error is `badMessage` for a question that isn't open, or an answer it doesn't allow. */
  answerMode: {
    /** The question's id. */
    question: string;
    /** The ids of the choices, in the order you made them. */
    choices: string[];
  };
  /** Asks for the server's extensions. */
  listExtensions: Record<string, never>;
  /** Stops an extension's program, if it runs, and starts it again. Its games wait for it. The error is `badMessage` for an extension without one. */
  restartExtension: {
    extension: ExtensionId;
  };
  /** The options to change. What they are changed to isn't asked about again. An answer with an option or a value that the mode doesn't have changes nothing. */
  answerOptions: {
    /** The question's number, to answer with. */
    ask: number;
    /** The new values, by their ids. The options left out stay as they are. */
    options?: Record<string, number | boolean | string | Record<string, unknown>>;
    /** Something to get back with the next question about this lobby, such as what the options were changed from. At most 20,000 characters as JSON. */
    data?: Record<string, unknown>;
  };
  /** Whether the mode allows the deck. */
  answerDeck: {
    /** The question's number, to answer with. */
    ask: number;
    /** Whether it does. */
    ok: boolean;
    /** Why not, for the players to read. */
    message?: string;
  };
  /** Whether the game can start. */
  answerLobby: {
    /** The question's number, to answer with. */
    ask: number;
    /** Whether it can. */
    ok: boolean;
    /** Why not, for the players to read. */
    message?: string;
  };
  /** How the game starts, or why it can't: with `message` it doesn't. The error is `setupFailed` when Forge can't play it so. */
  answerPrepare: {
    /** The question's number, to answer with. */
    ask: number;
    /** Why not, for the players to read. */
    message?: string;
    /** What changes about the seats. */
    seats?: SeatChange[];
    /** More seats. */
    addedSeats?: AddedSeat[];
    /** Whether each team shares its life and turns. */
    sharedTeamTurns?: boolean;
  };
  /**
   * Makes a card for the game that `askPrepare` asks about. For `prepareGame`. Send it before `answerPrepare`: the decks, `commandCards` and `battlefieldCards` in that answer can then have the card, by its name.
   *
   * The card is only in that game. It isn't in the card list, other games don't have it, and the next game of the mode needs it registered again. Registering a name again replaces the card. A game can have up to 1,000.
   *
   * The error is `badMessage` when Forge can't read the script or has a card with that name already, and `lateAnswer` when no game is being prepared under that number.
   */
  registerCard: {
    /** The number of the `askPrepare`. */
    ask: number;
    /** The card, in [Forge's card script language](https://github.com/Card-Forge/forge/wiki/Card-scripting-API). It needs a `Name` and `Types`. */
    script: string;
    /** The key of the picture to show it with, such as another card's `img` or a token's. Without it, the card has the picture with its name in the extension's `images` folder, if there is one. */
    img?: string;
  };
  /** The first turn can begin. */
  answerFirstTurn: {
    /** The question's number, to answer with. */
    ask: number;
  };
  /** Whether the series goes on. The lobby's leader then starts its next game, and `askPrepare` comes again. */
  answerGameOver: {
    /** The question's number, to answer with. */
    ask: number;
    /** Whether it does. */
    goesOn: boolean;
  };
  /** Shows players a note, or changes one with the same id. For `notes`. Players keep it until the lobby's next game starts. With no title it is taken away. */
  sendNote: {
    lobby: LobbyId;
    /** The ids of the players it is for. Everyone in the lobby unless given. */
    to?: string[];
    /** The note's id. */
    id: string;
    /** Its title. */
    title?: string;
    /** What it says. */
    text?: string;
    data?: NoteData;
  };
  /** Asks a player to choose. For `questions`. `modeAnswer` has the answer. A question with the same id is replaced. */
  askPlayer: {
    lobby: LobbyId;
    /** The player's id. */
    to: string;
    /** The question's id. */
    id: string;
    /** What it asks. */
    title: string;
    /** More about it. */
    text?: string;
    /** What there is to choose. */
    choices: ModeChoice[];
    /** The fewest choices to make. 1 unless given. */
    min?: number;
    /** The most. 1 unless given. */
    max?: number;
    data?: NoteData;
  };
  /** Sets the line about the mode that everyone in the lobby sees (`lobby.status`), or takes it away with no text. For `status`. */
  setStatus: {
    lobby: LobbyId;
    /** The line. */
    text: string | null;
    data?: NoteData;
  };
  /** Says something in a lobby's chat, under a name of the mode's. For `chat`. */
  sayInLobby: {
    lobby: LobbyId;
    /** Who says it. */
    name: string;
    /** What to say. */
    text: string;
  };
  /** Has the server keep something about a lobby, so that the program still has it after a crash. It comes back in `askLobby`, `askPrepare` and `modeGame`. For `keepData`. At most 200,000 characters as JSON. */
  keepData: {
    lobby: LobbyId;
    /** What to keep, in place of what was kept before. */
    data: Record<string, unknown>;
  };
  /** Ends a game, with the seats that win it. For `endGame`. Without any it is a draw. */
  endModeGame: {
    game: Game;
    /** The seats that win. */
    winners: number[];
    /** What Forge's log says they won by. */
    reason: string;
  };
  /** Asks for the cards in a seat's zone, every face shown, in Forge's order: a library's top card first. For `changeGame`. The error is `noGame` when no game of yours has the id. */
  zoneCards: {
    game: Game;
    /** The seat, from 0 in the order of the game's seats. */
    seat: number;
    zone: Zone;
  };
  /** Gives a card a script variable, which a card script can test for. With it, your own cards can tell cards apart by something Forge's scripts can't see. For `changeGame`. */
  setSVar: {
    game: Game;
    /** The card's id in the game. */
    card: number;
    /** The variable's name: a letter, then letters and digits. */
    svar: string;
    /** Its value. `True` unless given. */
    value?: string | null;
  };
  /** Moves a card to its owner's zone, to the top of a library. For `changeGame`. */
  moveCard: {
    game: Game;
    /** The card's id in the game. */
    card: number;
    zone: Zone;
  };
  /** Changes a seat's hand size. For `changeGame`. */
  setHandSize: {
    game: Game;
    /** The seat, from 0 in the order of the game's seats. */
    seat: number;
    /** Their maximum hand size now. */
    max?: number | null;
    /** What the maximum goes back to when an effect on it ends. */
    starting?: number | null;
  };
}

/** What the server sends, by its type. */
export interface ServerMessages {
  /** A request worked, and there is nothing else to say. Sent only for a request with a `ref`. */
  done: {
    type: "done";
  };
  /**
   * Something a client asked for didn't work.
   *
   * | `code` | Meaning |
   * | --- | --- |
   * | `protocol` | The client speaks another version of the protocol. |
   * | `notAllowed` | This needs the admin or the lobby's leader, or a secret that is missing or wrong. |
   * | `tooManyTries` | Too many wrong passwords, codes or keys from this address. Wait. |
   * | `full` | The server has as many connections as it allows. |
   * | `kicked`, `banned` | The admin removed you. The connection closes. |
   * | `tooFast` | You sent far more messages than anyone playing does. The connection closes. |
   * | `unknownMessage` | There is no such message in this version. |
   * | `badMessage` | The message is wrong. `message` names the field. |
   * | `badSetting` | A setting can't have that value. |
   * | `noPlayer` | There is no such player. |
   * | `noGame` | No game or draft is running there, or there is no such table or saved game. |
   * | `noTournament` | There is no such saved tournament. |
   * | `inLobby`, `noLobby` | You are in a lobby already, or in none. Or there is no such lobby. |
   * | `tooManyLobbies`, `tooManyGames`, `tooManyAis` | The server has as many lobbies, games or Forge AI players as it allows. |
   * | `lobbyFull`, `lobbyPlaying`, `notWelcome` | You can't join the lobby, or not change it now: no seat is free, a game is on, or it keeps out Bots or LLMs. |
   * | `seatTaken` | Someone has that seat, or it isn't for players. |
   * | `notReady` | Something is missing before a game can start. |
   * | `chatTooFast` | You said too much in a short time. Your message wasn't sent. |
   * | `illegalDeck` | A deck breaks the mode's rules. |
   * | `setupFailed`, `setupCancelled` | A game or event couldn't start, or its setup was cancelled. |
   * | `deckFailed`, `deckExists` | A deck couldn't be read or saved, or there is one with that name already. |
   * | `busy` | A download of card pictures is running already. |
   * | `limitedFailed`, `gauntletFailed`, `conquestFailed` | Forge can't do that in the event, gauntlet or conquest. |
   * | `noQuest`, `questName`, `questNoDeck`, `questCredits`, `questNoMatch`, `questFailed` | Quest. |
   * | `latePick` | That draft pick is no longer yours to make. |
   * | `lateAnswer` | An extension's program answered a question that nobody waits on any more. |
   * | `noAdventure` | This server can't start Adventure, or doesn't run it. |
   * | `adventureOpen`, `adventureBusy`, `adventureUnreachable`, `saveChanged`, `notOwned` | An Adventure save's deck couldn't be changed: Adventure is running, is in a duel or doesn't answer, the save changed meanwhile, or the character doesn't own a card. |
   * | `failed` | Something else went wrong. The server's log has more. |
   */
  error: {
    type: "error";
    /** What went wrong, to act on. New codes can be added, so treat one you don't know as a general failure. */
    code: string;
    /** The same for a person, in English. Don't match on it. */
    message: string;
    /** With the code `protocol`: the version this server speaks. */
    protocol?: number;
    /** With the code `tooManyTries`: how many seconds to wait. */
    wait?: number;
  };
  /** The connection is in. It says who the player is and what this server has. */
  welcome: {
    type: "welcome";
    /** The version of the protocol the server speaks. */
    protocol: number;
    /** The version of Forge it runs. */
    forge: string;
    /** Forge is still loading. `forgeLoaded` follows when it is done. Left out otherwise. */
    loading?: true;
    player: Player;
    /** Proves that a later connection is this player's. Keep it, and show it to no one. */
    playerKey: string;
    /** Whether this is the server's admin. */
    admin: boolean;
    /** For the admin: peer to peer is on. Send `peer` to get the join code. */
    peer?: true;
    /** Whether this player may create a lobby. */
    canCreateLobbies: boolean;
    /** On a server with a password: add it as `token` to the address of every picture, track or list fetched from the server, such as `/img?key=...&token=...`. Left out when none is needed. */
    filesToken?: string;
    /** Left out while Forge is still loading. */
    aiProfiles?: AiProfiles;
    /** Left out while Forge is still loading. */
    vanguards?: Vanguards;
    /** Left out while Forge is still loading, and when it has none. */
    portraits?: Portraits;
    /** Forge's backdrops and music, for a client to use as it likes. */
    scenes?: {
      /** Each at `/backdrop?name=` and its name. */
      backdrops?: string[];
      /** Tracks by playlist, each at `/music?name=` and its name. */
      music?: Record<string, string[]>;
    };
    /** For an extension's program: the id of its extension. */
    extension?: string;
    /** The modes that this server's extensions add. Left out without any. */
    modes?: AddedMode[];
    /** The ban lists that this server's extensions come with, for a mode's `banList` options. Left out without any. */
    banLists?: BanList[];
    /** The admin can start Forge's Adventure from here (`startAdventure`). */
    startsAdventure?: true;
    /** This server runs inside Forge's Adventure and plays only its duels. */
    adventure?: true;
    /** It also streams Adventure's screen. */
    adventureScreen?: true;
  };
  /** Forge has loaded, for everyone whose `welcome` said `loading`. It has the fields that their `welcome` left out. What was asked meanwhile is answered now. Not sent when Forge had loaded before the connection. */
  forgeLoaded: {
    type: "forgeLoaded";
    aiProfiles?: AiProfiles;
    vanguards?: Vanguards;
    portraits?: Portraits;
  };
  /** The seat the player has now: after `welcome`, and whenever they are moved, as when their lobby's game starts. What the seat shows, such as a running game's `state`, follows. Both fields are null for a player with no seat. */
  seated: {
    type: "seated";
    /** The table's number. */
    table: number | null;
    /** The seat, from 0 in the order of the game's seats. */
    seat: number | null;
  };
  /** The server's settings. The admin's other connections get it too when they change. */
  settings: {
    type: "settings";
    settings: Settings;
    /** The settings that were changed and count from the next start. */
    needRestart: string[];
    /** Where things are on the server's computer. */
    folders: {
      /** The server's own folder, with `config.json` and the admin key. */
      data: string;
      /** Forge's decks, saves and preferences. */
      forge: string;
      /** Forge's card pictures and other downloads. */
      forgeCache: string;
    };
  };
  /** Everyone who is connected, and everyone who is banned. The admin gets it whenever it changes, without asking. */
  players: {
    type: "players";
    /** The players, in the order they first came. */
    players: {
      id: string;
      name: string;
      bot?: true;
      llm?: true;
      portrait?: number;
      /** Whether they are connected now. */
      here: boolean;
      admin?: true;
      banned?: true;
    }[];
  };
  /** Whether there is a join code, and what it is. The admin's other connections get it too when it changes. */
  peer: {
    type: "peer";
    /** Whether there is a join code. */
    on: boolean;
    /** The code for people to type. It has no I, L, O or U. */
    code?: string;
  };
  /** Forge's settings. */
  forgePrefs: {
    type: "forgePrefs";
    /** The rules of every game whose start gives none, and of Forge's own modes. */
    rules: Rules;
    /** What each rule can be. */
    ruleChoices: {
      mulligan?: string[];
      undo?: string[];
      aiSideboarding?: string[];
      aiTimeout?: number[];
    };
    /** Playing for ante, in Quest and Adventure. */
    ante: {
      on?: boolean;
      matchRarity?: boolean;
      basicLands?: boolean;
    };
    /** Which printing Forge takes for a card when none is named. */
    art: {
      /** One of the `choices`' values. */
      preferred?: string;
      smart?: boolean;
      choices?: {
        value?: string;
        label?: string;
      }[];
    };
    /** The language Forge downloads card pictures in, where there is a printing in it. */
    imageLanguage: {
      value?: string;
      choices?: {
        code?: string;
        name?: string;
      }[];
    };
    /** A random deck for Forge's AI prefers decks the AI plays well. */
    autoAiDecks: boolean;
    /** Forge records each game with one human player as a replay for its own app. */
    recordReplays: boolean;
  };
  /** A game's rules in full. */
  lobbyRules: {
    type: "lobbyRules";
    rules: Rules;
  };
  /** The lobbies to join. */
  lobbies: {
    type: "lobbies";
    /** The lobbies, oldest first. */
    lobbies: ListedLobby[];
  };
  /** Your lobby as it is now. It is sent when you join, after every change and when you reconnect. */
  lobby: {
    type: "lobby";
    id: LobbyId;
    /** Its name. */
    name: string;
    /** Whether everyone sees it and may join. */
    open: boolean;
    /** Its invite code, for people to type. */
    code: string;
    /** The leader's id. */
    leader: string;
    state: LobbyState;
    /** The id of its latest game. Left out before the first. */
    game?: Game;
    /** The players drafted here, and play with what they drafted until the mode changes (Drafts). */
    drafted?: true;
    tournament?: Tournament;
    /** The lobby goes on with a saved tournament, which `tournament` shows as it was saved (Tournaments). Its setup and decks can't change until the tournament is over. */
    resumes?: true;
    /** What an extension's mode says about how things stand. Left out when it says nothing. */
    status?: {
      /** A line for everyone. */
      text: string;
      data?: NoteData;
    };
    allow: Allow;
    /** The game it plays, with every rule given. */
    setup: LobbySetup;
    /** Everyone in it, the one who has been there longest first. */
    players: LobbyPlayer[];
    /** Its seats, in order. */
    seats: LobbySeat[];
  };
  /** You are no longer in a lobby. `lobbies` follows. */
  leftLobby: {
    type: "leftLobby";
    lobby: LobbyId;
    /** You left, its leader or the admin removed you, or it closed. */
    reason: "left" | "removed" | "closed";
  };
  /** Someone in your lobby said something, you included. Show it as plain text. After you reconnect you get the last 100 since you joined again, with the same `id`. */
  chat: {
    type: "chat";
    lobby: LobbyId;
    /** Its number in this lobby. Later ones are higher. */
    id: number;
    /** Who said it, as they were then. */
    from: Player;
    /** What they said. */
    text: string;
    /** When, in milliseconds since 1970. */
    at: number;
  };
  /** A game started at your table. Drop what you show of the last one. */
  started: {
    type: "started";
    game: Game;
  };
  /** Who plays which seat of your table's game. Sent as a game starts, and whenever someone connects, leaves or changes seats. */
  seats: {
    type: "seats";
    /** The game's seats, in order. */
    seats: Seat[];
  };
  /** The whole state of the seat's game. */
  state: {
    type: "state";
    game: Game;
    /** The id of the seat's player in the game: for a watcher, the one they watch. Null without one. */
    me: number | null;
    /** The `seq` of the newest prompt this is as new as. */
    promptSeq: number;
    /** The mana put towards the cost being paid, which is spent only when the payment is done. */
    paying: Mana;
    board: Board;
    /** How the seat passes priority by itself, or null: until the end of the turn, until the stack is empty, or until a step of a player's turn. */
    yield?: {
      until: "turn" | "stack" | "step";
      /** For `step`: whose turn. */
      player?: number;
      /** For `step`: the step. */
      phase?: string;
    } | null;
    /** The `yieldKey`s of abilities the seat always passes on. */
    autoYields?: string[];
    /** Passing now would lose the mana in the pool. */
    manaLost?: true;
  };
  /** What Forge asks the seat now. */
  prompt: {
    type: "prompt";
    game: Game;
    /** Which of Forge's inputs it is, to change the layout by. `InputPassPriority`: you have priority. `InputConfirmMulligan` and `InputLondonMulligan`: keep or mulligan, then choose cards for the bottom. `InputPayMana` and `InputPayManaOfCostPayment`: pay a cost. `InputSelectTargets`: choose targets. `InputAttack`: declare attackers. `InputBlock`: click an attacker, then what blocks it. `InputSelectCardsFromList` and `InputSelectEntitiesFromList`: choose on the board. `InputConfirm`: yes or no. Anything else, or null: wait. */
    input: string | null;
    /** Goes up with every prompt. */
    seq: number;
    /** Goes up with every decision. Several prompts can be about one. */
    decision: number;
    /** Forge's text. */
    message?: string | null;
    card?: Card;
    /** The first button's label. */
    ok?: string | null;
    /** Whether it can be pressed. */
    okEnabled?: boolean;
    /** The second button's label. */
    cancel?: string | null;
    /** Whether it can be pressed. */
    cancelEnabled?: boolean;
    /** On a yes-or-no prompt: the cards it is about, where the text doesn't name them. */
    cards?: Card[];
    /** On the keep-or-mulligan prompt: what keeping now gives. */
    mulligan?: {
      /** How many cards you keep. */
      keep: number;
      /** How many of the hand then go to the bottom. */
      bottom: number;
    };
  };
  /**
   * A question. Forge waits until someone on the seat answers it. What the answer's `value` has to be depends on `kind`:
   *
   * | `kind` | `value` |
   * | --- | --- |
   * | `choose` | The chosen options' indexes, from `min` to `max` of them. |
   * | `confirm` | A list with one index. 0 is yes. |
   * | `option` | A list with one index. |
   * | `order` | Every option's index in the new order, top first. |
   * | `assign` | An amount for each option, together `amount`. Or `"skip"`, with `maySkip`. |
   * | `input` | The text, one of the options' labels when there are options, or null to cancel. |
   * | `reveal` | An empty list, once the person has looked. |
   * | `sideboard` | For each of `cards`, how many go in the main deck. |
   *
   * `"default"` answers any question as Forge would, for a client with a time limit. An answer of the wrong shape gets the question again with a new `id` and an `error`. After three, Forge's own answer is taken.
   *
   * **Combat damage** (`assign`, with `rules.combat`). Unless `free`: with `ordered`, each option needs `lethal` before the next gets any. With `defender`, the last option is what is attacked, and gets damage only once every blocker has `lethal`.
   */
  ask: {
    type: "ask";
    /** The game it is about. Left out for a question before a game. */
    game?: string;
    /** The question's id, for the answer. Below 0 for a question before a game. */
    id: number;
    /** The kind of answer it takes. */
    kind: "choose" | "confirm" | "option" | "order" | "assign" | "input" | "reveal" | "sideboard";
    /** The question, for a person. */
    message?: string | null;
    /** The fewest options to choose. */
    min?: number;
    /** The most options to choose. */
    max?: number;
    /** What to choose from. */
    options?: Option[];
    /** What it is for, where a client may want to draw it differently: `surveil` (choose what goes to the graveyard), `scry` (what goes to the bottom), `libraryTop` (order what goes on top, the first on top) or `x` (a spell's X). */
    purpose?: string;
    /** The card it is about. */
    card?: Card;
    /** The card that deals the damage or does the dividing. */
    source?: Card;
    /** Cards shown along with it. */
    revealed?: Card[];
    /** For `assign`: how much to assign. */
    amount?: number;
    /** For `assign`: `"skip"` comes back to it after the other attackers. */
    maySkip?: true;
    /** For `assign`: the rules the client has to check. */
    rules?: {
      combat?: true;
      defender?: boolean;
      ordered?: boolean;
      free?: boolean;
      /** Every option gets at least 1. */
      atLeastOne?: boolean;
    };
    /** For `input`: the text to start with. */
    initial?: string | null;
    /** For `input`: the text has to be a whole number. */
    numeric?: boolean;
    /** For a choice of number: the answer can also be `{ "number": 12 }`, any whole number between these. */
    numbers?: {
      min: number;
      max: number;
    };
    /** For a choice of mana to pay: the most the seat can pay now, as Forge's AI reckons it. */
    affordable?: number;
    /** Beside `affordable`: the most that would do anything. */
    useful?: number;
    /** For `x`: the person is casting the spell themself. An empty answer takes the cast back. */
    byPlayer?: true;
    /** For `sideboard`: the main deck and sideboard together, with `count`, how many there are, and `main`, how many were in the main deck. */
    cards?: CardInfo[];
    /** For `sideboard`: the size the main deck had. */
    mainSize?: number;
    /** It is asked before a game or event. */
    setup?: true;
    /** What was wrong with the last answer. */
    error?: string;
  };
  /** A question was answered, perhaps on another of the seat's connections. Take it away. */
  answered: {
    type: "answered";
    /** The question's id. */
    id: number;
  };
  /** Something Forge tells the person. */
  notice: {
    type: "notice";
    game: Game;
    /** `flash` means that the click wasn't allowed. */
    kind: "info" | "error" | "flash";
    /** A heading. */
    title?: string | null;
    /** The text. */
    message?: string | null;
  };
  /** Someone rolled dice. Forge says what came of it in a `notice`. */
  dice: {
    type: "dice";
    game: Game;
    /** Who rolled. Left out when it isn't known. */
    player?: number;
    /** How many sides the dice have. */
    sides: number;
    /** What was rolled, before anything changes it. */
    results?: number[];
    /** For the planar die: what it shows, instead of `results`. */
    planar?: "planeswalk" | "chaos" | "blank";
  };
  /** The game ended. */
  gameOver: {
    type: "gameOver";
    game: Game;
    /** The winner's name. In a team game, one of the winners'. */
    winner?: string | null;
    /** Whether this seat won. */
    won?: boolean;
    /** Whether nobody won. */
    draw?: boolean;
    /** The number of the team that won. */
    winningTeam?: number;
    /** The turn it ended on. */
    turn?: number;
    /** For a match of several games: how it stands. */
    match?: {
      /** The match is the best of this many. */
      games: number;
      /** The games played, with this one. */
      played: number;
      /** The games this seat won. */
      won: number;
      lost: number;
      /** Left out without any. */
      draws?: number;
      /** Whether the match is over. */
      over: boolean;
    };
  };
  /** The decks to choose from. Answers `listDecks`, and is sent again after a deck is saved or deleted, after Adventure is closed, and when the admin changes `shareSavedDecks`. Each connection gets the decks it may see. The decks saved on this computer come first, then campaign decks, then Forge's precons. */
  decks: {
    type: "decks";
    /** The decks, in the order to show them. */
    decks: ListedDeck[];
  };
  /** A deck and its cards. */
  deck: {
    type: "deck";
    /** Its id. Left out for a deck that was sent as `deck`. */
    id?: string;
    /** Its name. */
    name: string;
    /** As in `decks`. Left out for a deck that was sent as `deck`. */
    source?: string;
    /** For a deck saved on this computer, the kind it is saved as. A campaign deck is `adventure`, or `commander` when it has a commander. Any other is `commander` or `constructed`. */
    kind: "constructed" | "commander" | "brawl" | "oathbreaker" | "tinyleaders" | "draft" | "adventure";
    /** Whether `saveDeck` can save over it. Any other deck can be copied: save it with its id in `from`. A campaign deck is saved with `saveCampaignDeck`. */
    editable: boolean;
    /** What the deck is for, as in `decks`. Left out for a campaign deck. */
    formats?: string[];
    /** Its Forge tags. Left out for a campaign deck. */
    tags?: string[];
    /** Its Forge comment. Left out when it has none. */
    comment?: string;
    /** Names of its key cards. Left out for a campaign deck. */
    keyCards?: string[];
    /** Its cards. */
    sections: DeckCards;
    /** The tokens its cards make. Left out for a campaign deck. */
    tokens?: DeckToken[];
    /** The save and character it belongs to. Only for a campaign deck. */
    campaign?: CampaignInfo;
  };
  /** Forge's checks of a deck. */
  deckCheck: {
    type: "deckCheck";
    /** How many cards each section has. */
    counts: {
      /** Commanders. */
      Commander: number;
      /** Cards in the main deck. */
      Main: number;
      /** Cards in the sideboard. */
      Sideboard: number;
    };
    /** The commanders' color identity together, as letters from `WUBRG`. Only when the deck has a commander. */
    identity?: string;
    /** One entry for each kind of deck, then one for each of Forge's sanctioned formats. */
    checks: {
      /** What was checked. With `rules` `deck`, a kind of deck: `constructed`, `commander`, `brawl`, `oathbreaker`, `tinyleaders` or `adventure`. With `cards`, the name of one of Forge's formats, such as `Standard`. */
      format: string;
      /** Its name for a person. */
      name: string;
      /** `deck`: the rules for that kind of deck (size, copies, commanders, color identity) and its banned cards. `cards`: a format's own list of legal, banned and restricted cards, and its smallest deck. */
      rules: "deck" | "cards";
      /** Whether the deck passes. */
      legal: boolean;
      /** What is wrong, in Forge's words for a person. Left out when it passes. */
      problem?: string;
      /** How big the main deck must be, not counting commanders. Only with `rules` `deck`. */
      main?: {
        /** The fewest cards. */
        min: number;
        /** The most cards. Left out when there is no limit. */
        max?: number;
      };
    }[];
    /** The tokens the deck's cards make. */
    tokens: DeckToken[];
    /** The deck's facts, for checks of your own. */
    rules: DeckFacts;
    /** Each card's printing as Scryfall knows it, to look up prices. The key is the entry you sent, as `name|set|art`, with an empty set and art `0` when it had none. */
    printings: Record<string, {
      /** The card's name. */
      name: string;
      /** Scryfall's code for the set. Left out when Forge doesn't know the printing's set and number there. */
      set?: string;
      /** The collector number. Left out together with `set`. */
      number?: string;
      /** How many copies. */
      count: number;
    }>;
    /** The deck as it would be saved. Only when asked for with `lines`. */
    lines?: {
      /** The deck's name. */
      name: string;
      /** Its comment. Left out when it has none. */
      comment?: string;
      /** Its key cards. */
      keyCards: string[];
      /** Its cards, one entry for each printing in a section. */
      cards: {
        /** The card's name. */
        name: string;
        /** How many copies. */
        count: number;
        /** Where it is. */
        section: "Commander" | "Main" | "Sideboard";
        /** Forge's code for the printing's set. */
        set: string;
        /** The printing as Scryfall knows it. Left out when Forge doesn't have that. */
        scryfall?: {
          /** Scryfall's set code. */
          set: string;
          /** The collector number. */
          number: string;
        };
        /** Whether it is a basic land. */
        basicLand: boolean;
        /** `false` for a card that Forge marks as one its AI plays badly. */
        aiPlays: boolean;
      }[];
      /** The deck's facts, with the tags given. */
      deck: DeckFacts;
    };
  };
  /** The deck is saved. After `saveDeck` it has only the `id`. After `saveCampaignDeck` it has the whole deck again, as `deck` does. */
  deckSaved: {
    type: "deckSaved";
    /** The deck's id now. */
    id: string;
    /** Its name. Only for a campaign deck, like the rest. */
    name?: string;
    /** `Campaign`. */
    source?: string;
    /** `commander` when it has a commander. */
    kind?: "adventure" | "commander";
    /** As in `deck`. */
    editable?: false;
    /** Its cards, in the printings that were saved. */
    sections?: DeckCards;
    /** The save, with its new `version`. */
    campaign?: CampaignInfo;
  };
  /** The deck is deleted. Also the answer when its file was already gone. */
  deckDeleted: {
    type: "deckDeleted";
    /** The id it had. */
    id: string;
  };
  /** A card's printings. */
  printings: {
    type: "printings";
    /** The card's name as Forge has it. */
    name: string;
    /** Its printings, newest set first, with `setName` and `released`. */
    cards: CardInfo[];
  };
  /** Every token Forge has. */
  tokens: {
    type: "tokens";
    /** The tokens, in the order of their `script`. */
    tokens: Token[];
  };
  /** A token's printings. */
  tokenPrintings: {
    type: "tokenPrintings";
    /** The token asked for. */
    script: string;
    /** Its name for a person. The `script` again when Forge has no such token. */
    name: string;
    /** Its printings, newest set first. Empty when Forge has no such token. */
    printings: {
      /** Forge's code for the set. */
      set: string;
      /** The collector number, or `N.A.` when Forge has none. */
      number: string;
      /** The key of its picture, for `GET /img?key=`. */
      img: string;
      /** The set's name. */
      setName: string;
      /** The day the set came out, as `2011-09-30`. Left out when Forge doesn't know it. */
      released?: string;
    }[];
  };
  /** The decklist, read. */
  deckImport: {
    type: "deckImport";
    /** The deck's name. Only when the text gives one. */
    name?: string;
    /** The cards Forge found. */
    sections: DeckCards;
    /** The lines that didn't go into the deck as they were written. Empty when all did. */
    problems: {
      /** `unknownCard`: there is no such card. `unsupportedCard`: Forge can't play it. `unsupportedSection`: this kind of deck has no such section. `notAllowed`: the printing was left out. `limited`: banned or restricted. `warning`: Forge moved a card, for example a commander out of the sideboard. `unknownText`: the line isn't a card. */
      code: "unknownCard" | "unsupportedCard" | "unsupportedSection" | "notAllowed" | "limited" | "warning" | "unknownText";
      /** The line, as Forge shows it. */
      line: string;
      /** What Forge says about it, for a person. Left out when it says nothing. */
      message?: string;
    }[];
  };
  /** The deck as text. */
  deckExport: {
    type: "deckExport";
    /** The text. Its lines can end with `\r\n`, as on the server's computer. */
    text: string;
  };
  /** The cards an Adventure character owns. */
  campaignCards: {
    type: "campaignCards";
    /** The save asked for. */
    campaign: string;
    /** How many of each card it owns, by name. */
    owned: Record<string, number>;
    /** A printing it owns of each card, by name. */
    printings: Record<string, CardInfo>;
  };
  /** The names Forge has no card for. */
  unknownCards: {
    type: "unknownCards";
    /** Those of the names, as they were sent. Empty when Forge has them all. */
    unknown: string[];
  };
  /** A deck someone brings, checked. */
  broughtDeck: {
    type: "broughtDeck";
    /** Its name. */
    name: string;
    /** `commander` when it has a commander. */
    kind: "constructed" | "commander";
    /** What is wrong with it, for a person. Left out when the deck can be played. */
    problem?: string;
    /** What a deck list shows of it. */
    look: DeckLook;
    /** Its facts, for checks of your own. */
    deck: DeckFacts;
  };
  /** The answer to `cardImages`, with every field but maybe `run`. While a download runs, the admin's connections also get it with only `scope` and `run`, as progress. */
  cardImages: {
    type: "cardImages";
    /** The cards this is about. */
    scope: ImageScope;
    /** The names of the formats to choose from. */
    formats?: string[];
    /** The sets to choose from, newest first. Custom sets aren't among them. */
    sets?: {
      /** Forge's code for the set. */
      code: string;
      /** Its name. */
      name: string;
      /** What kind of set it is: `CORE`, `EXPANSION`, `STARTER`, `REPRINT`, `BOXED_SET`, `COLLECTOR_EDITION`, `DUEL_DECK`, `PROMO`, `ONLINE`, `DRAFT`, `COMMANDER`, `MULTIPLAYER`, `FUNNY`, `OTHER` or `UNKNOWN`. */
      kind: string;
      /** The year it came out, or `null` when Forge doesn't know. */
      year: number | null;
    }[];
    /** How many pictures there are. */
    counts?: {
      /** The printings in the scope. */
      total: number;
      /** Those with a picture on this computer. */
      downloaded: number;
      /** Those without, which a download would fetch. */
      missing: number;
    };
    /** The download that is running, or the last one. Left out when there has been none since the server started. */
    run?: ImageRun;
  };
  /** What can be drafted, for each `pool` that has a choice. */
  draftChoices: {
    type: "draftChoices";
    /** Blocks and sets, for the pool `Block`. */
    blocks: DraftBlock[];
    /** Forge's fantasy blocks, for `FantasyBlock`. */
    fantasy: DraftBlock[];
    /** Forge's cubes and custom drafts, for `Custom`, by name. */
    cubes: {
      /** Its name, which is the `product`. */
      name: string;
      /** How many packs each drafter opens. */
      packs: number;
      /** How many drafters it is for. Left out when it doesn't say. */
      players?: number;
      /** `true` when it has only one of each card. Left out otherwise. */
      singleton?: boolean;
    }[];
    /** Themes that mix sets, for `Chaos`. */
    chaos: {
      /** Its name, which is the `product`. */
      name: string;
      /** Forge's short name for it. */
      tag: string;
    }[];
    /** The id of the last cube that Forge got from CubeCobra, to suggest for `Import`. It can be empty. */
    lastCube: string;
  };
  /** The sets that have boosters. */
  boosterSets: {
    type: "boosterSets";
    /** The sets, newest first. */
    sets: {
      /** Forge's code for the set. */
      code: string;
      /** Its name. */
      name: string;
      /** The day it came out, as `2019-07-12`. Left out when Forge doesn't know. */
      date?: string;
      /** What kind of set it is, such as `CORE`, `EXPANSION`, `DRAFT`, `REPRINT` or `ONLINE`. */
      type: string;
      /** Scryfall's code for the set, for its symbol. Left out when Forge has none. */
      icon?: string;
      /** The URL of a picture of its booster, on this server. Left out when Forge has none. */
      pack?: string;
    }[];
  };
  /** What was in the boosters. */
  boosters: {
    type: "boosters";
    /** The set's code. */
    set: string;
    /** Its name. */
    setName: string;
    /** The cards of all of them in one list, one booster after another. Each has `i`, its place in the list. */
    cards: CardInfo[];
  };
  /** Your draft as it stands: the pack to pick from, and your picks. It is sent when your next pack is there, after each pick and when you reconnect. */
  draftPack: {
    type: "draftPack";
    lobby: LobbyId;
    /** What is being drafted, to show. */
    product?: string;
    /** The round, from 1. */
    round: number;
    /** How many rounds there are. */
    rounds: number;
    /** The pick you make now, counted from 1 in each round. */
    pick: number;
    /** Which way packs go in this round: `left` to the next seat, `right` to the one before. */
    pass: "left" | "right";
    /** The cards to pick from. Empty while you wait for a pack. */
    pack: CardInfo[];
    /** How many seconds you have left for this pick. Left out when there is no limit. */
    seconds?: number;
    /** What you have picked, in `Sideboard`. */
    picked: DeckCards;
  };
  /** The decks that were drafted for the seats without a player. Without a draft there are none. */
  draftedDecks: {
    type: "draftedDecks";
    lobby: LobbyId;
    /** One for each seat. */
    decks: {
      /** The seat, from 0. */
      seat: number;
      /** The deck's name. */
      name: string;
      /** The deck in `Main` (and `Commander`), and the rest of the picks in `Sideboard`. */
      sections: DeckCards;
    }[];
  };
  /** The cards you drafted and the deck you have from them. It is sent after the draft, when you change the deck with `chooseDeck` and when you reconnect. */
  draftedDeck: {
    type: "draftedDeck";
    lobby: LobbyId;
    /** The deck's name. */
    name: string;
    /** The deck in `Main` (and `Commander`), and the rest of your picks in `Sideboard`. */
    sections: DeckCards;
    /** The fewest cards the main deck can have: 40, or 59 in a Commander draft. */
    mainMin: number;
    /** Only in a Commander draft: the cards that can be the commander. One with `free` can be taken without drafting it, and one with `partners` can be paired with those. */
    commanders?: CardInfo[];
    /** Why the deck can't be played yet, to show. */
    problem?: string;
  };
  /** The tournaments that weren't played to the end, the one saved last first. */
  savedTournaments: {
    type: "savedTournaments";
    /** The saved tournaments. */
    tournaments: SavedTournament[];
  };
  /** The saved games, the newest first. */
  savedGames: {
    type: "savedGames";
    /** The games. */
    games: SavedGameInfo[];
  };
  /** One saved game. Ask for its boards with `getBoards`. */
  savedGame: {
    type: "savedGame";
    /** The game, with each seat's `cards`. */
    info: SavedGameInfo;
    /** Forge's game log, oldest line first. A board's `logLength` says how much of it had happened. */
    log: string[];
  };
  /** Boards of a saved game, one for each time something changed. */
  boards: {
    type: "boards";
    game: Game;
    /** Which board the first one is. */
    from: number;
    /** The boards, with every card shown. A board's `log` has the newest six lines. */
    boards: Board[];
  };
  /** Every event, apart from a quest's tournament. Sent when asked for, and after a change. */
  limitedEvents: {
    type: "limitedEvents";
    /** The events. */
    events: {
      /** The kind of event. */
      kind: "sealed" | "draft" | "winston";
      /** Names the event, with `kind`. */
      name: string;
      /** How many AI decks it has. */
      opponents: number;
      /** How many cards are in the player's main deck. */
      deck: number;
      /** How many cards the player has in all, with the basic lands added to the deck. */
      pool: number;
      /** Forge's codes of the sets its cards are from, basic lands aside. */
      sets: string[];
      /** What it was opened or drafted from. Left out when Forge's file doesn't say. */
      product?: string;
      /** The deck has a commander. */
      commander?: true;
      /** Why the deck can't be played yet, to show. */
      problem?: string;
    }[];
  };
  /**
   * One event, with what a deck builder needs. Sent when asked for, after the deck is saved, and when an event has just been made.
   *
   * In a Commander draft the deck needs a commander, one of `commanders`.
   */
  limitedEvent: {
    type: "limitedEvent";
    /** The kind of event. */
    kind: LimitedKind;
    /** Names the event, with `kind`. */
    name: string;
    /** The player's whole pool: the deck so far in `Main` (and `Commander`), and the rest in `Sideboard`. */
    sections: LimitedSections;
    /** The fewest cards the main deck can have: 40, or 59 in a Commander draft. */
    mainMin?: number;
    /** This is a Commander draft. */
    commanderDraft?: true;
    /** In a Commander draft: the cards that can be the commander, those in the pool first, then those that are free to take. */
    commanders?: LimitedCard[];
    /** The AI decks. `playLimited` takes a place in this list. */
    opponents: {
      /** The AI deck's name. */
      name: string;
      /** Its colors, letters of `WUBRG`. */
      colors: string;
    }[];
    /** Why the deck can't be played yet, to show. */
    problem?: string;
    /** The event has just been made. */
    new?: true;
  };
  /**
   * A pick to make in a draft against Forge's AI. Answer it with `draftPick`. The AI players pick in between.
   *
   * In a booster draft, `pack` is the pack to pick from. In a Winston draft, it is the pile to take or pass.
   */
  draft: {
    type: "draft";
    /** The kind of draft. */
    draft: "booster" | "winston";
    /** What is being drafted, to show. */
    product?: string;
    /** The cards to choose from, or the pile. */
    pack: LimitedCard[];
    /** What the player has so far, in `Sideboard`. */
    picked: LimitedSections;
    /** Booster draft: the round, from 1. */
    round?: number;
    /** Booster draft: how many rounds there are. */
    rounds?: number;
    /** Booster draft: the pick in this round, from 1. */
    pick?: number;
    /** Booster draft: the way this round's packs go around the table. */
    pass?: "left" | "right";
    /** Booster draft: how many are drafting, the player included. */
    players?: number;
    /** Booster draft: what cards that affect the draft (such as those of Conspiracy) have done so far, oldest first, in Forge's words. Left out while there is nothing. */
    log?: string[];
    /** Booster draft: what the player has noted with such cards, by the card's name. The notes are kept with the deck, because some of those cards use them in games. */
    notes?: Record<string, string[]>;
    /** Winston draft: which pile this is, from 1. */
    pile?: number;
    /** Winston draft: how many piles there are. */
    piles?: number;
    /** Winston draft: how many cards are left in the deck. */
    deckLeft?: number;
    /** Why the last `draftPick` couldn't be used, to show. */
    error?: string;
  };
  /** Where a run of games with an event's deck stands. Everyone at the table gets it as each round starts, and again when its game ends. */
  limitedRun: {
    type: "limitedRun";
    /** The event's kind. */
    kind: LimitedKind;
    /** The event's name. */
    event: string;
    /** The round, from 1. */
    round: number;
    /** How many rounds there are. */
    rounds: number;
    /** Rounds won. */
    wins: number;
    /** Rounds lost. A draw counts as neither. */
    losses: number;
    /** The AI deck this round is against: its place in the event's `opponents`, from 0. */
    opponent: number;
    /** The AI deck of every round, in order. */
    opponents: number[];
    /** This round's game has ended. `limitedNext` starts the next round. */
    played: boolean;
    /** The last round has ended. */
    over: boolean;
  };
  /** The Jumpstart blocks that `startSealed` can deal. */
  blocks: {
    type: "blocks";
    /** The blocks, from the data Forge runs on. */
    forge: {
      /** The block's name, for `startSealed`. */
      name: string;
      /** How many packets make a deck. */
      packs: number;
      /** How many different packets there are to choose from. */
      packets: number;
      /** How many more packets the block names that Forge can't open. They aren't offered. */
      missingPackets?: number;
    }[];
  };
  /** The puzzles Forge has. */
  puzzles: {
    type: "puzzles";
    /** Unsolved ones first, then by name. */
    puzzles: Puzzle[];
  };
  /** The gauntlets there are, and what a new one can be. */
  gauntlets: {
    type: "gauntlets";
    /** The player's gauntlets, by name. */
    saved: SavedGauntlet[];
    /** Forge's contests, by name. `startGauntlet` plays a copy of one. */
    contests: SavedGauntlet[];
    /** The kinds of deck the opponents of a new gauntlet can have. The `CARDGEN` ones are there only when Forge has loaded its data for them. */
    deckTypes: {
      /** For `quick`. */
      gauntlet: GauntletDeckType[];
      /** For `commander`. */
      commander: GauntletDeckType[];
    };
    /** Forge's preference for the number of games in a round. */
    gamesPerMatch: number;
    /** The fewest opponents a new gauntlet can have. */
    minOpponents: number;
    /** The most opponents a new gauntlet can have. */
    maxOpponents: number;
  };
  /**
   * Where the gauntlet being played stands. Seat 0 gets it as each game starts, and again when the game ends, then with `outcome`.
   *
   * At `complete` and `failed` the gauntlet is over. A quick gauntlet's file is deleted then, and any other goes back to its first round. This message shows it as it was before that.
   */
  gauntlet: {
    type: "gauntlet";
    /** The game's id. */
    game: string;
    /** Names the gauntlet in requests. */
    name: string;
    /** The name to show: `name` without the `LOCKED_` that Forge puts before a contest's. */
    title: string;
    /** Whether it is played by Commander's rules. */
    kind: "gauntlet" | "commander";
    /** The name of the player's deck. A gauntlet can have none yet. */
    deck?: string;
    /** How many rounds have been won. */
    completed: number;
    /** How many rounds there are. */
    rounds: number;
    /** When it was last played, as Forge writes it. For people to read. */
    timestamp?: string;
    /** The opponents, in the order they are played. */
    events: GauntletRound[];
    /** The round this game is in, from 0: its place in `events`. */
    round: number;
    /** Each round is the best of this many games. */
    gamesPerMatch: number;
    /** The player's games in this round so far. */
    games: {
      /** Games won. */
      won: number;
      /** Games lost. */
      lost: number;
    };
    /** What comes next, once the game is over. `nextGame`: the round's match isn't over, and `playGauntlet` starts its next game. `nextRound`: the round is won, and `playGauntlet` starts the next one. `complete`: the last round is won. `failed`: the round's match is lost. */
    outcome?: "nextGame" | "nextRound" | "complete" | "failed";
  };
  /** The saved quests. */
  quests: {
    type: "quests";
    /** The name of the open quest. */
    current?: string;
    /** The quests, by name. */
    quests: {
      /** The quest's name. */
      name: string;
      /** The kind of quest. */
      mode?: "classic" | "fantasy";
      /** It is played by Commander's rules. */
      commander?: boolean;
      /** 0 easy, 1 medium, 2 hard, 3 expert. */
      difficulty?: number;
      /** Matches won. */
      wins?: number;
      /** Matches lost. */
      losses?: number;
      /** The player's credits. */
      credits?: number;
      /** The player's rank, in Forge's words. */
      rank?: string;
      /** Forge can't read this quest. The other fields can be missing then. */
      problem?: string;
    }[];
  };
  /** What a new quest can be made with. `questNew` takes the names. */
  questOptions: {
    type: "questOptions";
    /** The worlds a quest can start in. */
    worlds: {
      /** The world's name. */
      name: string;
      /** The world has a format of its own, which sets the starting cards. */
      format?: true;
    }[];
    /** The world a quest starts in when none is named. */
    defaultWorld: string;
    /** The formats a `Sanctioned` pool can have. */
    formats: string[];
    /** The starter decks a `Precon` pool can have. */
    precons: string[];
    /** The decks a pool of each of these kinds can be taken from. */
    decks: {
      /** The player's booster drafts. */
      DraftDeck: string[];
      /** The player's Sealed pools. */
      SealedDeck: string[];
      /** Forge's cubes. */
      Cube: string[];
    };
  };
  /**
   * The hub of the open quest. When none is open, only `active` is there, and it is false.
   *
   * Forge offers new duels each time this is sent, so play one by its place in the last list you got.
   */
  quest: {
    type: "quest";
    /** A quest is open. The other fields are there only then. */
    active: boolean;
    /** The quest's name. */
    name?: string;
    /** The player's rank, in Forge's words. */
    rank?: string;
    /** The player's level. */
    level?: number;
    /** The kind of quest. */
    mode?: "classic" | "fantasy";
    /** It is played by Commander's rules. */
    commander?: boolean;
    /** 0 easy, 1 medium, 2 hard, 3 expert. */
    difficulty?: number;
    /** The player's credits. */
    credits?: number;
    /** The life the player starts each match with. */
    life?: number;
    /** Matches won. */
    wins?: number;
    /** Matches lost. */
    losses?: number;
    /** Matches won in a row, now. */
    streak?: number;
    /** The most matches won in a row. */
    bestStreak?: number;
    /** The world the player is in. */
    world?: string;
    /** The format of the quest's cards, when it has one. */
    format?: string;
    /** How many more wins bring the next challenge. 0 when one is ready. */
    challengeIn?: number;
    /** How many sets the player can unlock. */
    unlockTokens?: number;
    /** `questUnlock` can be used now. */
    canUnlock?: boolean;
    /** How many draft tokens the player has, for `questSpendToken`. */
    draftTokens?: number;
    /** How many tournaments the player finished first, second, third and fourth. */
    places?: QuestPlaces;
    /** The name of the deck the player plays with. Left out when none is chosen. */
    deck?: string;
    /** The quest's decks. */
    decks?: QuestDeckInfo[];
    /** Each match is the best of this many games. */
    matchLength?: number;
    /** A Fantasy quest's plant, pet, match length and zeppelin. `questLoadout` changes them. */
    loadout?: {
      /** The player has a plant. */
      plantOwned: boolean;
      /** The plant starts each match on the battlefield. */
      plant: boolean;
      /** The pets the player has. */
      pets: string[];
      /** The pet that starts each match on the battlefield. */
      pet?: string;
      /** The match lengths the player can choose. 1 and 5 need a charm from the bazaar. */
      matchLengths: number[];
      /** 0: the player has no zeppelin. 1: it can fly. 2: it has flown, and can again after the next match. */
      zeppelin: number;
    };
    /** The duels on offer. */
    duels?: QuestDuel[];
    /** The challenges on offer. Only a Fantasy quest has any. */
    challenges?: QuestChallenge[];
  };
  /** One of the quest's decks, or an empty one, and everything the player can put in it. */
  questDeck: {
    type: "questDeck";
    /** The deck's name. A new deck has none. */
    name?: string;
    /** The deck's cards. */
    sections: QuestSections;
    /** Why the deck can't be played, to show. */
    problem?: string;
    /** The quest is played by Commander's rules, so the deck needs a commander. */
    commander: boolean;
    /** Every card the player owns, those in the deck included: an entry for each printing, with how many. */
    pool: QuestCard[];
  };
  /** The shop: what it sells, and what it pays for the player's cards. The list to sell from is the player's whole collection. */
  questShop: {
    type: "questShop";
    /** The player's credits. */
    credits: number;
    /** The share of a card's value the shop pays, in percent. */
    sellPercent: number;
    /** The most the shop pays for one card. 2147483647 when there is no limit. */
    sellLimit: number;
    /** What the shop sells. */
    shop: QuestItem[];
    /** The player's cards. */
    owned: QuestItem[];
  };
  /** Cards to show the player outside a game: what was in a booster they bought, or a tournament's prizes. Nothing has to be answered. */
  questCards: {
    type: "questCards";
    /** A title, to show. */
    title?: string;
    /** A sentence, to show. */
    message?: string;
    /** The cards. */
    cards: QuestCard[];
  };
  /** The bazaar of a Fantasy quest. */
  questBazaar: {
    type: "questBazaar";
    /** The player's credits. */
    credits: number;
    /** The life the player starts each match with. */
    life: number;
    /** The stalls. */
    stalls: QuestStall[];
  };
  /**
   * How a game of a quest's match went, and what it gave. Everyone at the table gets it, after the game's `gameOver`. Forge can ask about a prize first.
   *
   * Once the match is over its win or loss has been saved.
   */
  questResult: {
    type: "questResult";
    /** The game's id. */
    game: string;
    /** What the match is from. `draft` is a tournament. */
    kind: "duel" | "challenge" | "draft";
    /** The name of the duel, challenge or tournament. */
    title: string;
    /** The opponent's name. */
    opponent: string;
    /** The player won this game. */
    won: boolean;
    /** The match is over. */
    matchOver: boolean;
    /** The player won the match. There once it is over. */
    matchWon?: boolean;
    /** How many of the match's games have been played. */
    games: number;
    /** The match has another game. `questContinue` plays it, and `questQuit` gives the match up. */
    canContinue: boolean;
    /** The player's credits now. */
    credits?: number;
    /** What Forge says about the result and the rewards, to show. A tournament's matches have none. */
    messages?: {
      /** A title. */
      title?: string;
      /** The text. */
      text: string;
    }[];
    /** The cards won, or lost as ante. A tournament's matches have none. */
    cards?: {
      /** What the cards are. */
      title: string;
      /** The cards. */
      cards: QuestCard[];
    }[];
    /** The match is a tournament's. */
    draft?: true;
    /** A tournament: the player has another match to play. */
    matchesLeft?: boolean;
  };
  /** The quest's tournaments. */
  questDrafts: {
    type: "questDrafts";
    /** `empty`: none is on offer. `select`: join one of `events`. `prepare`: the draft is done, so build the deck and start. `active`: the matches are being played. */
    mode: "empty" | "select" | "prepare" | "active";
    /** The player's credits. */
    credits: number;
    /** How many draft tokens the player has. */
    tokens: number;
    /** How many tournaments the player finished first, second, third and fourth. */
    places: QuestPlaces;
    /** The tournaments on offer. */
    events: {
      /** Its place in the list, for `questDraftJoin`. */
      i: number;
      /** Its name. */
      title: string;
      /** What it costs to join, in credits. */
      fee: number;
      /** The block or set it is drafted from. */
      block: string;
      /** How many more wins it stays on offer for. */
      age: number;
      /** The boosters each player opens, to show. */
      boosters: string;
      /** The player has the credits. */
      canAfford: boolean;
    }[];
    /** The tournament the player is in. There with the modes `prepare` and `active`. */
    current?: {
      /** Its name. */
      title: string;
      /** The matches have started. */
      started: boolean;
      /** The bracket, always fifteen places: the eight players in the pairs of the first round (0 against 1, 2 against 3 and so on), then the four who won that round, the two who won the next, and the winner. */
      standings: {
        /** The player, an AI player, or no one yet. */
        who: "you" | "ai" | "undetermined";
        /** The player's name. Left out while there is no one. */
        name?: string;
      }[];
      /** The player has another match to play. There once it has started. */
      matchesLeft?: boolean;
      /** The round of the next match, 1 to 3. Left out when all have been played. */
      nextRound?: number;
      /** The player's place, 1 to 4. There once the player has no match left. */
      placement?: number;
      /** How many cards are in the player's main deck. */
      deck?: number;
      /** Why the deck can't be played, to show. */
      problem?: string;
    };
  };
  /** The saved conquests. */
  conquests: {
    type: "conquests";
    /** The conquests, by name. */
    conquests: {
      /** The conquest's name. */
      name: string;
      /** The share of every plane's events that is conquered, such as `12%`. */
      progress: string;
      /** How many cards are unlocked. */
      cards: number;
      /** How many Aether shards the player has. */
      shards: number;
      /** The plane the player is on, to show. This, `commander` and `planeswalker` can be missing when Forge can't read all of the save. */
      plane?: string;
      /** The selected commander. Null when Forge doesn't have the card any more. */
      commander?: ConquestCard | null;
      /** The current planeswalker. Null when Forge doesn't have the card any more. */
      planeswalker?: ConquestCard | null;
      /** The one that was played last. */
      current?: true;
    }[];
  };
  /** The planes a planeswalker can reach. A secret plane is there for a while after the event that opens it is won. */
  conquestPlanes: {
    type: "conquestPlanes";
    /** The planes. */
    planes: {
      /** Names the plane in requests. */
      name: string;
      /** Its name, to show. */
      label: string;
      /** What Forge says about it. It can be empty. */
      description: string;
      /** Up to six cards to show as its picture. */
      art: ConquestCard[];
      /** The player can go there. There only when a conquest is open. */
      unlocked?: boolean;
      /** The player is there. */
      current?: true;
    }[];
    /** How many planeswalk emblems the player has. There only when a conquest is open. */
    emblems?: number;
    /** How many emblems the next plane costs to unlock. There only when a conquest is open. */
    unlockCost?: number;
  };
  /** The commanders a new conquest can start with. */
  conquestStartCommanders: {
    type: "conquestStartCommanders";
    /** The plane's name. */
    plane: string;
    /** The commanders. */
    cards: ConquestCard[];
  };
  /** The planeswalkers a new conquest can start with. */
  conquestStartPlaneswalkers: {
    type: "conquestStartPlaneswalkers";
    /** The commander's name. */
    commander: string;
    /** The planeswalkers, by name. */
    cards: ConquestCard[];
  };
  /** The conquest's statistics, as lines of text to show. */
  conquestStats: {
    type: "conquestStats";
    /** For the plane the player is on. */
    plane: string[];
    /** For every plane. */
    all: string[];
  };
  /**
   * The open conquest: the player, the map of the plane they are on, their commanders and planeswalkers. Sent when asked for, and after anything that changes it. When there is no conquest, only `none` is there.
   *
   * The map is a stack of regions, the first at the bottom, each with the same number of rows and columns.
   */
  conquest: {
    type: "conquest";
    /** There is no conquest to open. */
    none?: true;
    /** The conquest's name. */
    name?: string;
    /** How many Aether shards the player has. */
    shards?: number;
    /** How many planeswalk emblems the player has. */
    emblems?: number;
    /** The share of every plane's events that is conquered, such as `12%`. */
    progress?: string;
    /** The current planeswalker. Null when Forge doesn't have the card any more. */
    planeswalker?: ConquestCard | null;
    /** The plane the player is on. */
    plane?: {
      /** The plane's name, for requests. */
      name: string;
      /** Its name, to show. */
      label: string;
      /** How many rows each region has. */
      rows: number;
      /** How many columns there are. */
      cols: number;
      /** The regions, from the bottom of the map up. */
      regions: {
        /** The region's name. */
        name: string;
        /** Its colors, letters of `WUBRG`. */
        colors: string;
        /** A card to show as its picture. */
        art?: ConquestCard;
      }[];
    };
    /** Where the planeswalker stands. */
    location?: ConquestSquare;
    /** The event on every square. */
    events?: {
      /** The square's region, from 0. */
      region: number;
      /** Its row, from 0. */
      row: number;
      /** Its column, from 0. */
      col: number;
      /** The event's name. */
      name: string;
      /** What Forge says about it. */
      description?: string;
      /** The opponent's name. */
      opponent: string;
      /** The variants the battle is played with: `commander`, `planechase`, `vanguard` or `planeswalker`. */
      variants: string[];
      /** The card that is the opponent's picture. */
      avatar?: ConquestCard;
      /** `conquered`: the player has won here. `open`: the player can go there, as it is next to a conquered square or is the plane's first. `fog`: out of reach. */
      status: "conquered" | "open" | "fog";
      /** The highest tier conquered: 0 common, 1 uncommon, 2 rare, 3 mythic. -1 for none. */
      tier: number;
      /** Battles won here. */
      wins: number;
      /** Battles lost here. */
      losses: number;
    }[];
    /** The player's commanders. */
    commanders?: {
      /** The commander. */
      card: ConquestCard;
      /** The plane and region it comes from, to show. It can be empty. */
      origin: string;
      /** Battles won. */
      wins: number;
      /** Battles lost. */
      losses: number;
      /** How many cards are in its deck, besides the commander. */
      deck: number;
      /** Why its deck can't be played, to show. */
      problem?: string;
      /** The one that battles. */
      selected?: true;
    }[];
    /** The planeswalkers the player has, without those in exile. */
    planeswalkers?: ConquestCard[];
    /** Chaos battles, which the Chaos Wheel brings. */
    chaos?: {
      /** Chaos battles won. */
      wins: number;
      /** Chaos battles lost. */
      losses: number;
      /** A chaos battle waits. `conquestBattle` with `chaos` starts it. */
      pending: boolean;
    };
    /** The battle that hasn't been ended yet. */
    battle?: {
      /** The event's name. */
      event: string;
      /** The opponent's name. */
      opponent: string;
      /** It is a chaos battle. */
      chaos: boolean;
      /** Its game has ended, and it waits for `conquestEnd`. When false, the game is being played. */
      over: boolean;
    };
    /** The plane's statistics, as lines of text to show. */
    stats?: string[];
    /** The conquest has just been made. */
    new?: true;
    /** After `conquestMove`: the squares walked, the last one where the planeswalker is now. Empty when it was already there. */
    path?: ConquestSquare[];
  };
  /**
   * A battle's game is over, and `conquestEnd` has to say what comes next. The win or loss has been saved. `conquest` follows.
   *
   * When the battle has been ended, this comes again with only `done`, so the choices can be taken away.
   */
  conquestResult: {
    type: "conquestResult";
    /** The player won: the battle when it is over, or else this game. */
    won?: boolean;
    /** The battle is over. False between the games of a chaos battle. */
    matchOver?: boolean;
    /** It is a chaos battle. */
    chaos?: boolean;
    /** The event's name. */
    event?: string;
    /** What `conquestEnd` can choose. `continue`: play a chaos battle's next game. `retry`: battle a lost event again. `quit`: go back to the map, always there. Quitting a chaos battle before it is over loses it. */
    actions?: {
      /** The action. */
      code: "continue" | "retry" | "quit";
      /** Forge's words for the button. */
      label: string;
    }[];
    /** The battle has been ended. No other field is there. */
    done?: true;
  };
  /**
   * What a battle gave, once it is ended. The player has it all already: show the steps one after another.
   *
   * The first win of an event gives its badge, a commander when that completes the region, and a spin of the Chaos Wheel. Another win gives only the spin. A chaos battle won gives three boosters.
   */
  conquestRewards: {
    type: "conquestRewards";
    /** The event's name. */
    event: string;
    /** What it gave, in order. Empty after a loss. */
    steps: ConquestRewardStep[];
  };
  /** A commander's deck, and the cards that can go in it. A deck needs 40 cards besides the commander, with no more than one of each but basic lands. */
  conquestDeck: {
    type: "conquestDeck";
    /** The kind of deck, for a deck editor that edits other kinds too. */
    kind: "conquest";
    /** The deck's name, which is the commander's. */
    name: string;
    /** The commander. */
    commander: ConquestCard;
    /** The deck in `Commander` and `Main`. `Sideboard` has the unlocked cards that aren't in it, without those in exile. */
    sections: ConquestSections;
    /** Why the deck can't be played, to show. */
    problem?: string;
  };
  /** What the Aether has for some filters. */
  conquestAether: {
    type: "conquestAether";
    /** The filters that were used, with those you left out filled in. */
    filters: {
      /** Letters of `WUBRG`. */
      colors: string;
      /** The kind of card. */
      type: "CREATURE" | "NONCREATURE_PERMANENT" | "INSTANT_SORCERY";
      /** The rarity. */
      rarity: "COMMON" | "UNCOMMON" | "RARE" | "MYTHIC";
      /** The mana value. */
      cmc: "CMC_LOW" | "CMC_LOW_MID" | "CMC_MID_HIGH" | "CMC_HIGH";
    };
    /** What each filter can be. `colors` takes any letters of `WUBRG`. */
    options: {
      /** The kinds of card. */
      type: {
        /** The value for the filter. */
        code: string;
        /** Forge's words for it, to show. */
        label: string;
      }[];
      /** The rarities. Each label has the chances of a pull. */
      rarity: {
        /** The value for the filter. */
        code: string;
        /** Forge's words for it, to show. */
        label: string;
      }[];
      /** The mana values. */
      cmc: {
        /** The value for the filter. */
        code: string;
        /** Forge's words for it, to show. */
        label: string;
      }[];
    };
    /** The shards a pull costs. 0 when no card fits. */
    cost: number;
    /** How many cards fit and have the chosen rarity. */
    strict: number;
    /** How many cards fit, of that rarity or higher. */
    filtered: number;
    /** How many cards the Aether has in all. */
    pool: number;
    /** How many Aether shards the player has. */
    shards: number;
    /** After `conquestPull`: the card. */
    pulled?: ConquestCard;
    /** After `conquestPull`: the shards it cost. */
    spent?: number;
  };
  /** The unlocked cards, those in exile included. */
  conquestCollection: {
    type: "conquestCollection";
    /** The cards, by name. */
    cards: ConquestOwnedCard[];
    /** How many Aether shards the player has. */
    shards: number;
    /** What exiling gives and retrieving costs, in a sentence to show. */
    info: string;
  };
  /** How far starting Adventure is. The answer to `startAdventure` is `starting`, or `ready` at once when it was running already, or `failed`. After `starting` comes `ready` or `failed`. */
  adventure: {
    type: "adventure";
    /** `starting`: it isn't listening yet. `ready`: connect to it on `port`. `failed`: it didn't start, or stopped, or wasn't ready after 15 minutes. */
    state: "starting" | "ready" | "failed";
    /** The port Adventure's server is on, on the same computer. */
    port: number;
    /** With `failed`: why, for a person. */
    message?: string;
  };
  /** Adventure has saved and quit, or wasn't running. */
  adventureClosed: {
    type: "adventureClosed";
  };
  /** Facts about the decks in the deck list, for a client with deck rules of its own. After `hello` it has every deck, which can take some seconds. Later ones have the decks that are new or changed. */
  deckFacts: {
    type: "deckFacts";
    /** The decks' facts. */
    decks: DeckFacts[];
  };
  /** A game starts at a table. */
  gameStarted: {
    type: "gameStarted";
    table: Table;
    /** The game's seats, in order. */
    seats: Seat[];
  };
  /** A table's seats changed: what its own people get as `seats`. */
  tableSeats: {
    type: "tableSeats";
    table: Table;
    /** The seats, in order. */
    seats: Seat[];
  };
  /** What your lobby's mode shows you now, besides the game: its notes and its open questions to you. Each one replaces the last, so show just these. It is sent whenever they change and when you reconnect. The notes stay after a game until the next one starts. */
  modeNotes: {
    type: "modeNotes";
    lobby: LobbyId;
    /** The notes, in order. */
    notes: ModeNote[];
    /** The questions, the oldest first. */
    questions: ModeQuestion[];
  };
  /** The server's extensions. The admin also gets it whenever one of their programs starts or stops. */
  extensions: {
    type: "extensions";
    /** The extensions, by name. */
    extensions: ExtensionState[];
  };
  /** Sets the options of a lobby that is getting ready. For `setOptions`. It comes when a leader chooses your mode, and whenever they change an option or the number of seats. Answer with `answerOptions` within ten seconds, or the options stay as they are. The lobby can't start its game until then. */
  askOptions: {
    type: "askOptions";
    /** The question's number, to answer with. */
    ask: number;
    lobby: LobbyId;
    /** The mode's id. */
    mode: string;
    /** The options as they are now, by their ids. A `deck` option is as the leader chose it: an id or cards. */
    options: Record<string, unknown>;
    /** How many play in a game: the seats that aren't closed, or two in a tournament. */
    seats: number;
    /** What your last answer about this lobby gave as `data`. Left out before the first, and after the lobby has played another mode. */
    data?: Record<string, unknown>;
  };
  /** Someone chose this deck for a mode of yours. For `checkDeck`. Answer with `answerDeck` within ten seconds, or the deck counts as not checked. */
  askDeck: {
    type: "askDeck";
    /** The question's number, to answer with. */
    ask: number;
    /** The mode's id. */
    mode: string;
    /** The leader's choices, by the options' ids. A `deck` option has the deck's cards, whatever the leader chose it by. Cards that Forge doesn't have are in it too, by their names, for `registerCard`. */
    options: Record<string, unknown>;
    deck: Decklist;
  };
  /** A leader wants to start this game. For `checkLobby`. Answer with `answerLobby`. */
  askLobby: {
    type: "askLobby";
    /** The question's number, to answer with. */
    ask: number;
    lobby: LobbyId;
    /** The mode's id. */
    mode: string;
    /** The leader's choices, by the options' ids. A `deck` option has the deck's cards, whatever the leader chose it by. Cards that Forge doesn't have are in it too, by their names, for `registerCard`. */
    options: Record<string, unknown>;
    /** Which game of the lobby's series it is, from 1. */
    number: number;
    /** What the program last kept with `keepData`. Left out without any. */
    data?: Record<string, unknown>;
    /** The game's seats. */
    seats: GameSeat[];
  };
  /** A game is about to start. For `prepareGame`. Answer with `answerPrepare`, which says how each seat starts. In a tournament each match is asked about when it starts, and several can be open at once. It can take as long as you have a question open to a player, and otherwise thirty seconds. */
  askPrepare: {
    type: "askPrepare";
    /** The question's number, to answer with. */
    ask: number;
    lobby: LobbyId;
    /** The mode's id. */
    mode: string;
    /** The leader's choices, by the options' ids. A `deck` option has the deck's cards, whatever the leader chose it by. Cards that Forge doesn't have are in it too, by their names, for `registerCard`. */
    options: Record<string, unknown>;
    /** Which game of the lobby's series, or of the tournament's match, it is, from 1. */
    number: number;
    /** In a tournament: which of its matches this is, from 1. Left out otherwise. */
    match?: number;
    /** What the program last kept with `keepData`. Left out without any. */
    data?: Record<string, unknown>;
    /** The game's seats. */
    seats: GameSeat[];
    /** Each seat's deck, as its player chose it. */
    decks: (string | Decklist)[];
  };
  /** A game's hands are kept and its first turn is about to begin. For `beforeFirstTurn`. The game waits for `answerFirstTurn`, so this is the time to change it. */
  askFirstTurn: {
    type: "askFirstTurn";
    /** The question's number, to answer with. */
    ask: number;
    lobby: LobbyId;
    game: Game;
  };
  /** A game is over. For `series`. Answer with `answerGameOver`, which says whether another follows. */
  askGameOver: {
    type: "askGameOver";
    /** The question's number, to answer with. */
    ask: number;
    lobby: LobbyId;
    game: Game;
    /** The seats that won. Empty for a draw. */
    winners: number[];
  };
  /** A game of a mode of yours is being played. You get it as the game starts, and again for each one when you connect, as after a crash. It comes again when a seat changes hands, with the new player's id in `seats`. They have the notes of the one before. */
  modeGame: {
    type: "modeGame";
    lobby: LobbyId;
    /** The mode's id. */
    mode: string;
    /** The leader's choices, by the options' ids. A `deck` option has the deck's cards, whatever the leader chose it by. Cards that Forge doesn't have are in it too, by their names, for `registerCard`. */
    options: Record<string, unknown>;
    /** Which game of the lobby's series it is, from 1. */
    number: number;
    /** What the program last kept with `keepData`. Left out without any. */
    data?: Record<string, unknown>;
    game: Game;
    /** Its seats, with the ones you added. */
    seats: GameSeat[];
  };
  /** A game as it is now, with every card shown. For `watchGame`. It comes after each change, and last when the game is over. */
  watchedGame: {
    type: "watchedGame";
    lobby: LobbyId;
    game: Game;
    /** Each seat's player id on the board, by seat. */
    players: number[];
    board: Board;
  };
  /** A lobby has stopped playing your mode: its games are over, or it closed. You can forget it. */
  modeEnded: {
    type: "modeEnded";
    lobby: LobbyId;
  };
  /** A player answered a question of yours, or left the lobby without answering. For `questions`. */
  modeAnswer: {
    type: "modeAnswer";
    lobby: LobbyId;
    /** The question's id. */
    question: string;
    /** The player's id. */
    player: string;
    /** The ids they chose, or null when they left. */
    choices: string[] | null;
  };
  /** The cards in a seat's zone. */
  zoneCards: {
    type: "zoneCards";
    game: Game;
    /** The seat, from 0 in the order of the game's seats. */
    seat: number;
    zone: Zone;
    /** The cards, in order. */
    cards: Card[];
  };
}

/** The type of the message that answers each request. */
export interface Answers {
  hello: "welcome";
  setProfile: "done";
  getSettings: "settings";
  changeSettings: "settings";
  getPlayers: "players";
  kick: "done";
  ban: "done";
  peer: "peer";
  forgePrefs: "forgePrefs";
  setForgePrefs: "done";
  soundPrefs: "done";
  lobbyRules: "lobbyRules";
  listLobbies: "lobbies";
  createLobby: "lobby";
  joinLobby: "lobby";
  leaveLobby: "done";
  takeSeat: "done";
  chooseDeck: "done";
  ready: "done";
  changeLobby: "done";
  changeSeat: "done";
  removePlayer: "done";
  startGame: "done";
  nextGame: "done";
  endGame: "done";
  closeLobby: "done";
  chat: "done";
  startSoloGame: "done";
  sit: "done";
  nextSoloGame: "done";
  endSoloGame: "done";
  cancelSetup: "done";
  act: "done";
  answer: "done";
  personal: "done";
  listDecks: "decks";
  getDeck: "deck";
  checkDeck: "deckCheck";
  saveDeck: "deckSaved";
  deleteDeck: "deckDeleted";
  cardPrintings: "printings";
  listTokens: "tokens";
  tokenPrintings: "tokenPrintings";
  importDeck: "deckImport";
  exportDeck: "deckExport";
  campaignCards: "campaignCards";
  saveCampaignDeck: "deckSaved";
  unknownCards: "unknownCards";
  broughtDeck: "broughtDeck";
  cardImages: "cardImages";
  downloadCardImages: "done";
  cancelCardImages: "done";
  draftChoices: "draftChoices";
  boosterSets: "boosterSets";
  openBoosters: "boosters";
  pickCard: "done";
  draftedDecks: "draftedDecks";
  listTournaments: "savedTournaments";
  resumeTournament: "lobby";
  deleteTournament: "savedTournaments";
  listSavedGames: "savedGames";
  getSavedGame: "savedGame";
  getBoards: "boards";
  deleteSavedGame: "done";
  limitedEvents: "limitedEvents";
  getLimited: "limitedEvent";
  saveLimited: "limitedEvent";
  deleteLimited: "limitedEvents";
  startLimited: "draft";
  draftPick: "done";
  playLimited: "done";
  limitedNext: "done";
  limitedQuit: "done";
  listBlocks: "blocks";
  startSealed: "done";
  listPuzzles: "puzzles";
  startPuzzle: "done";
  listGauntlets: "gauntlets";
  startGauntlet: "done";
  playGauntlet: "done";
  quitGauntlet: "done";
  renameGauntlet: "gauntlets";
  deleteGauntlet: "gauntlets";
  quests: "quests";
  questOptions: "questOptions";
  questNew: "quest";
  questLoad: "quest";
  questDelete: "quests";
  quest: "quest";
  questLoadout: "quest";
  questZeppelin: "quest";
  questUnlock: "quest";
  questTravel: "quest";
  questDeck: "questDeck";
  questSaveDeck: "questDeck";
  questDeleteDeck: "quest";
  questSelectDeck: "quest";
  questShop: "questShop";
  questBuy: "questShop";
  questSell: "questShop";
  questSellExtras: "questShop";
  questBazaar: "questBazaar";
  questBazaarBuy: "questBazaar";
  questPlay: "done";
  questContinue: "done";
  questQuit: "quest";
  questDrafts: "questDrafts";
  questDraftJoin: "draft";
  questDraftStart: "questDrafts";
  questDraftNext: "questDrafts";
  questDraftLeave: "questDrafts";
  questSpendToken: "questDrafts";
  conquests: "conquests";
  loadConquest: "conquest";
  deleteConquest: "conquests";
  conquestPlanes: "conquestPlanes";
  conquestStartCommanders: "conquestStartCommanders";
  conquestStartPlaneswalkers: "conquestStartPlaneswalkers";
  newConquest: "conquest";
  conquest: "conquest";
  conquestMove: "conquest";
  conquestPlaneswalk: "conquest";
  conquestStats: "conquestStats";
  conquestBattle: "done";
  conquestEnd: "conquestRewards";
  conquestCommander: "conquest";
  conquestPlaneswalker: "conquest";
  conquestDeck: "conquestDeck";
  saveConquestDeck: "conquestDeck";
  conquestAether: "conquestAether";
  conquestPull: "conquestAether";
  conquestCollection: "conquestCollection";
  conquestExile: "conquestCollection";
  conquestRetrieve: "conquestCollection";
  startAdventure: "adventure";
  closeAdventure: "adventureClosed";
  adventureInput: "done";
  answerMode: "done";
  listExtensions: "extensions";
  restartExtension: "done";
  answerOptions: "done";
  answerDeck: "done";
  answerLobby: "done";
  answerPrepare: "done";
  registerCard: "done";
  answerFirstTurn: "done";
  answerGameOver: "done";
  sendNote: "done";
  askPlayer: "done";
  setStatus: "done";
  sayInLobby: "done";
  keepData: "done";
  endModeGame: "done";
  zoneCards: "zoneCards";
  setSVar: "done";
  moveCard: "done";
  setHandSize: "done";
}
