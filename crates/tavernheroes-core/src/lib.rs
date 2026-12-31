//! Tavern of Heroes core: the heroes who lodge at the tavern (class, level, stats, favourite dish,
//! mood), the evening's orders, the quest board and the places on the map, sending parties out,
//! what happens to them (each quest resolves from the day's seed and the party's strength), hiring
//! visitors, the heroes' own stories, upgrades and the player's progress.

mod rng;

use rng::Rng;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

// ---- the land ---------------------------------------------------------------------------------

/// Places on the map: id, name, which stat its quests test most, the day it opens.
pub const PLACES: [(&str, &str, &str, u32); 6] = [
    ("village", "Millbrook Village", "heart", 1),
    ("forest", "Whisperwood", "wits", 1),
    ("lake", "Mirror Lake", "heart", 2),
    ("mountain", "Greyfang Peaks", "might", 3),
    ("swamp", "Bogmire", "wits", 5),
    ("ruins", "Castle Hollowcrown", "might", 7),
];

/// Quest templates by place: (title, what happens, kind).
const QUESTS: [(&str, &str, &str); 24] = [
    ("village", "Find the miller's lost goat", "The goat is somewhere in the barley. Probably eating it."),
    ("village", "Guard the harvest fair", "Pickpockets and one very rude goose."),
    ("village", "Fix the old bridge", "Planks, rope and a grumpy troll who says it's his bridge."),
    ("village", "Escort the cheese cart", "Twelve wheels of cheese to the next town. Rats love cheese."),
    ("forest", "Follow the will-o'-wisps", "Lights in the trees at night. Someone wants them explained."),
    ("forest", "Gather moonmoss", "The healer needs it. It only glows after dark."),
    ("forest", "Chase off the wolf pack", "They've been howling at the woodcutters' huts."),
    ("forest", "Find the lost children", "Two children went berry picking and didn't come back."),
    ("lake", "Catch the silver pike", "The lord's feast needs it. It has bitten three fishermen."),
    ("lake", "Calm the lake spirit", "The water rises every night. Someone must sing to it."),
    ("lake", "Recover the sunken bell", "The chapel bell fell through the ice last winter."),
    ("lake", "Ferry the pilgrims", "The ferryman is ill. The pilgrims are impatient."),
    ("mountain", "Clear the goblin tunnel", "Goblins have dug into the mine. They want the gems."),
    ("mountain", "Bring down the yeti's tooth", "For the alchemist. The yeti may want it back."),
    ("mountain", "Rescue the stuck shepherd", "He climbed after a goat. Of course it was a goat."),
    ("mountain", "Slay the rock wyrm", "It's eating the mountain road. Rock by rock."),
    ("swamp", "Find the witch's cauldron", "She lost it. She's very cross about it."),
    ("swamp", "Map the drowned road", "Nobody has crossed the bog in years."),
    ("swamp", "Break the toad curse", "Half the village choir is now toads."),
    ("swamp", "Hunt the bog beast", "Something big takes the ducks."),
    ("ruins", "Lift the castle's curse", "The old king's ghost wanders the halls."),
    ("ruins", "Recover the lost crown", "Hollowcrown's crown is somewhere in the vaults."),
    ("ruins", "Drive out the bandits", "A gang has made the keep their den."),
    ("ruins", "Wake the stone guardian", "It knows the way to the dragon's lair. Allegedly."),
];

pub fn place(id: &str) -> Option<(&'static str, &'static str, &'static str, u32)> {
    PLACES.iter().find(|p| p.0 == id).copied()
}

// ---- the heroes -------------------------------------------------------------------------------

/// Classes: id, name, base might, wits, heart.
pub const CLASSES: [(&str, &str, u32, u32, u32); 6] = [
    ("knight", "Knight", 5, 2, 3),
    ("ranger", "Ranger", 3, 4, 3),
    ("mage", "Mage", 1, 6, 3),
    ("bard", "Bard", 2, 3, 5),
    ("healer", "Healer", 1, 4, 5),
    ("rogue", "Rogue", 3, 5, 2),
];

pub const DISHES: [(&str, &str); 6] = [
    ("stew", "Beef stew"), ("bread", "Bread and cheese"), ("pie", "Mushroom pie"), ("cider", "Apple cider"), ("roast", "Roast chicken"), ("cake", "Honey cake"),
];

/// The heroes with stories: id, name, class, favourite dish, their lines (one at a time, after a quest well done).
pub struct Legend {
    pub id: &'static str,
    pub name: &'static str,
    pub class: &'static str,
    pub dish: &'static str,
    pub story: &'static [&'static str],
}

pub const LEGENDS: [Legend; 6] = [
    Legend { id: "brannoc", name: "Sir Brannoc", class: "knight", dish: "stew", story: &[
        "My armour is older than this tavern. So is my knee.",
        "I once fought a dragon. Well, a very large lizard. It counts.",
        "My squire ran off to be a baker. Honestly? Good for him.",
        "I've been asked to train the village children. They're terrifying.",
        "The children made me a wooden sword. It's my best sword now.",
    ] },
    Legend { id: "ilse", name: "Ilse Thornbow", class: "ranger", dish: "roast", story: &[
        "I don't like crowds. This counts as a crowd.",
        "There's a fox that follows me in Whisperwood. I've named her Ash.",
        "Ash had cubs! Three of them. Don't tell anyone where.",
        "I think I'll stay in Millbrook a while. The forest is close. So is the pie.",
    ] },
    Legend { id: "pim", name: "Pim the Lesser", class: "mage", dish: "cake", story: &[
        "My brother is Pim the Greater. I'm working on it.",
        "I turned a bandit into a teapot! He got better. Mostly.",
        "The Academy wrote back. They want to see my spells!",
        "They said I'm 'unusual'. I'm choosing to hear 'brilliant'.",
        "Brother sent a letter. He says he's proud. I may have cried into my cake.",
    ] },
    Legend { id: "wren", name: "Wren Sweetstring", class: "bard", dish: "cider", story: &[
        "Every hero needs a song. Every song needs a hero. Hello, everyone!",
        "I've written a ballad about the silver pike. Seven verses. All bangers.",
        "A real music hall in the city wants me to play!",
        "I'll come back, you know. Every song I write starts here.",
    ] },
    Legend { id: "mara", name: "Sister Mara", class: "healer", dish: "bread", story: &[
        "Sit down. You're bleeding on the floor.",
        "The swamp toads were the choir. I've un-toaded four of them.",
        "I'm opening a little infirmary in the village. Bring me your scrapes.",
        "Brannoc fell off a horse again. I've started charging him.",
    ] },
    Legend { id: "nix", name: "Nix Quickfingers", class: "rogue", dish: "pie", story: &[
        "I'm not a thief. I'm an 'acquisitions specialist'.",
        "Found a ring in the ruins. Gave it back to its ghost. Don't ask.",
        "The bandits from the keep asked me to join them. I said I have a tavern now.",
        "I paid my tab. All of it. Yes, really. Check it.",
    ] },
];

const NAMES: [&str; 30] = [
    "Aldric", "Bree", "Corin", "Dagny", "Elric", "Fenna", "Garrick", "Hilde", "Ivo", "Juno", "Kestrel", "Lio", "Maren", "Nils", "Odile",
    "Pell", "Quill", "Rosalind", "Sorrel", "Tamsin", "Ulf", "Vesper", "Wynn", "Yara", "Zeb", "Rook", "Briar", "Calla", "Dorian", "Edda",
];
const SURNAMES: [&str; 16] = [
    "Oakheart", "Stonefoot", "Ashdown", "Brightwater", "Fernwood", "Ironside", "Larkspur", "Mossvale", "Quickwater", "Redfern",
    "Silverleaf", "Stormcrow", "Tallow", "Underhill", "Whitlock", "Wolfsbane",
];

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Hero {
    pub id: String,
    pub name: String,
    pub class: String,
    pub level: u32,
    pub xp: u32,
    pub might: u32,
    pub wits: u32,
    pub heart: u32,
    pub dish: String,
    /// Seed of how they look; legends have their own looks on screen.
    pub look: u32,
    /// Tonight's meal: 0 none, 1 fed, 2 their favourite.
    pub mood: u32,
    /// The quest they're on, and the day they get back.
    pub away: Option<String>,
    pub back: u32,
    /// Injured: rests until this day.
    pub rest: u32,
    pub legend: bool,
    pub beat: u32,
}

impl Hero {
    fn new(id: String, name: String, class: &str, look: u32, dish: &str, legend: bool) -> Hero {
        let (_, _, m, w, h) = *CLASSES.iter().find(|c| c.0 == class).unwrap();
        Hero { id, name, class: class.into(), level: 1, xp: 0, might: m, wits: w, heart: h, dish: dish.into(), look, mood: 0, away: None, back: 0, rest: 0, legend, beat: 0 }
    }
    fn stat(&self, s: &str) -> u32 {
        match s {
            "might" => self.might,
            "wits" => self.wits,
            _ => self.heart,
        }
    }
    fn gain(&mut self, xp: u32) -> bool {
        self.xp += xp;
        let need = 10 * self.level;
        if self.xp >= need {
            self.xp -= need;
            self.level += 1;
            let (_, _, m, w, h) = *CLASSES.iter().find(|c| c.0 == self.class).unwrap();
            // the class's strongest stat grows every level, the others every other level
            let best = m.max(w).max(h);
            self.might += if m == best || self.level % 2 == 0 { 1 } else { 0 };
            self.wits += if w == best || self.level % 2 == 0 { 1 } else { 0 };
            self.heart += if h == best || self.level % 2 == 1 { 1 } else { 0 };
            return true;
        }
        false
    }
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Quest {
    pub id: String,
    pub place: String,
    pub title: String,
    pub text: String,
    /// Which stat it tests most, and how hard it is.
    pub stat: String,
    pub level: u32,
    /// Strength a party needs for an even chance.
    pub need: u32,
    pub size: u32,
    pub days: u32,
    pub reward: u32,
    /// Heroes sent, and the day it was taken.
    pub party: Vec<String>,
    pub taken: u32,
}

/// A party's strength on a quest: the quest's stat counts double, the others once, plus levels and
/// what they ate tonight.
pub fn strength(q: &Quest, heroes: &[&Hero]) -> u32 {
    heroes
        .iter()
        .map(|h| {
            let main = h.stat(&q.stat) * 2;
            let rest = h.might + h.wits + h.heart - h.stat(&q.stat);
            main + rest / 2 + h.level + h.mood * 2
        })
        .sum()
}

/// The chance a party comes home with the job done.
pub fn chance(q: &Quest, heroes: &[&Hero]) -> f64 {
    if heroes.is_empty() {
        return 0.0;
    }
    let s = strength(q, heroes) as f64;
    let n = q.need as f64;
    (0.5 + (s - n) / (n * 1.2)).clamp(0.05, 0.97)
}

// ---- progress ----------------------------------------------------------------------------------

const UPGRADES: [(&str, &[u32]); 5] = [
    ("rooms", &[200, 450, 800]),
    ("kitchen", &[150, 350]),
    ("board", &[250, 600]),
    ("stage", &[300]),
    ("forge", &[400, 900]),
];

pub fn price(what: &str, have: u32) -> Option<u32> {
    let (_, p) = UPGRADES.iter().find(|(w, _)| *w == what)?;
    p.get(have as usize).copied()
}

#[derive(Serialize, Deserialize, Default, Clone, Copy)]
pub struct Upgrades {
    /// More rooms: more heroes can lodge here (4 + rooms).
    pub rooms: u32,
    /// The kitchen: pie and roast (1), honey cake (2).
    pub kitchen: u32,
    /// A bigger quest board: more quests a day.
    pub board: u32,
    /// The bard's stage: every hero eats a little happier.
    pub stage: u32,
    /// The forge: heroes go out better armed (+2 strength each per level).
    pub forge: u32,
}

impl Upgrades {
    fn get(&self, w: &str) -> Option<u32> {
        Some(match w {
            "rooms" => self.rooms,
            "kitchen" => self.kitchen,
            "board" => self.board,
            "stage" => self.stage,
            "forge" => self.forge,
            _ => return None,
        })
    }
    fn bump(&mut self, w: &str) {
        match w {
            "rooms" => self.rooms += 1,
            "kitchen" => self.kitchen += 1,
            "board" => self.board += 1,
            "stage" => self.stage += 1,
            "forge" => self.forge += 1,
            _ => {}
        }
    }
}

#[derive(Serialize, Deserialize, Default)]
pub struct Save {
    pub version: u32,
    pub day: u32,
    pub coins: u32,
    pub fame: u32,
    pub done: u32,
    pub up: Upgrades,
    pub heroes: Vec<Hero>,
    pub board: Vec<Quest>,
    pub out: Vec<Quest>,
    /// Today's visitor who would like a room (hire them for a fee).
    pub visitor: Option<Hero>,
    pub next_id: u32,
    /// The log of what happened, newest first (kept short).
    pub log: Vec<String>,
    pub board_day: u32,
}

pub struct Game {
    pub save: Save,
    dirty: bool,
}

fn dishes(up: &Upgrades) -> Vec<&'static str> {
    let mut d = vec!["stew", "bread", "cider"];
    if up.kitchen >= 1 {
        d.push("pie");
        d.push("roast");
    }
    if up.kitchen >= 2 {
        d.push("cake");
    }
    d
}

impl Game {
    pub fn load(json: Option<&str>) -> Game {
        let mut save: Save = json.and_then(|j| serde_json::from_str(j).ok()).unwrap_or_default();
        save.version = 1;
        let mut g = Game { save, dirty: false };
        if g.save.day == 0 {
            g.save.day = 1;
            let start = [("brannoc", 11), ("ilse", 12), ("pim", 13)];
            for (id, look) in start {
                let l = LEGENDS.iter().find(|l| l.id == id).unwrap();
                g.save.heroes.push(Hero::new(id.into(), l.name.into(), l.class, look, l.dish, true));
            }
            g.save.coins = 60;
            g.dirty = true;
        }
        g.fresh_board();
        g
    }

    pub fn to_json(&self) -> String {
        serde_json::to_string(&self.save).unwrap()
    }

    pub fn take_dirty(&mut self) -> bool {
        std::mem::take(&mut self.dirty)
    }

    fn rng(&self, salt: u64) -> Rng {
        Rng::new(0x7A7E + self.save.day as u64 * 7919 + salt)
    }

    /// The quest board for today (made once a day) and today's visitor.
    fn fresh_board(&mut self) {
        if self.save.board_day == self.save.day {
            return;
        }
        let mut r = self.rng(1);
        let day = self.save.day;
        let open: Vec<&str> = PLACES.iter().filter(|p| p.3 <= day).map(|p| p.0).collect();
        let n = 3 + self.save.up.board as usize;
        let mut board = vec![];
        let mut used = vec![];
        for k in 0..n {
            let pl = *r.pick(&open);
            let pool: Vec<&(&str, &str, &str)> = QUESTS.iter().filter(|q| q.0 == pl && !used.contains(&q.1)).collect();
            if pool.is_empty() {
                continue;
            }
            let t = *r.pick(&pool);
            used.push(t.1);
            let (_, _, stat, opens) = place(pl).unwrap();
            let level = (1 + (day.saturating_sub(opens)) / 3 + r.range(0, 1) as u32).min(9);
            let size = if level <= 2 && k == 0 { 1 } else { r.range(1, 3) as u32 };
            let need = level * 7 + size * 6 - 2;
            let days = if level >= 4 && r.chance(0.5) { 2 } else { 1 };
            let reward = 20 + level * 18 + size * 10 + days * 15;
            self.save.next_id += 1;
            board.push(Quest { id: format!("q{}", self.save.next_id), place: pl.into(), title: t.1.into(), text: t.2.into(), stat: stat.into(), level, need, size, days, reward, party: vec![], taken: 0 });
        }
        self.save.board = board;
        // a visitor looking for a room, if there's room for them
        let cap = 4 + self.save.up.rooms as usize;
        self.save.visitor = None;
        if self.save.heroes.len() < cap {
            let unmet: Vec<&Legend> = LEGENDS.iter().filter(|l| !self.save.heroes.iter().any(|h| h.id == l.id)).collect();
            let legend = if !unmet.is_empty() && (day % 2 == 0 || r.chance(0.4)) { Some(unmet[0]) } else { None };
            let v = match legend {
                Some(l) => Hero::new(l.id.into(), l.name.into(), l.class, 20 + day, l.dish, true),
                None => {
                    let c = r.pick(&CLASSES).0;
                    let name = format!("{} {}", r.pick(&NAMES), r.pick(&SURNAMES));
                    let d = *r.pick(&dishes(&self.save.up));
                    self.save.next_id += 1;
                    let mut h = Hero::new(format!("h{}", self.save.next_id), name, c, (r.next_u64() % 1_000_000) as u32, d, false);
                    for _ in 1..(1 + day / 4).min(5) {
                        h.gain(10 * h.level);
                    }
                    h
                }
            };
            if day > 1 {
                self.save.visitor = Some(v);
            }
        }
        self.save.board_day = day;
        self.dirty = true;
    }

    fn hire_price(&self) -> u32 {
        self.save.visitor.as_ref().map(|v| 40 + v.level * 25 + if v.legend { 20 } else { 0 }).unwrap_or(0)
    }

    fn state(&self) -> Value {
        let s = &self.save;
        let ups: Vec<Value> = UPGRADES
            .iter()
            .map(|(w, p)| {
                let have = s.up.get(w).unwrap_or(0);
                json!({"what": w, "have": have, "max": p.len(), "price": price(w, have)})
            })
            .collect();
        let here: Vec<&Hero> = s.heroes.iter().filter(|h| h.away.is_none()).collect();
        let board: Vec<Value> = s
            .board
            .iter()
            .map(|q| {
                let party: Vec<&Hero> = q.party.iter().filter_map(|id| s.heroes.iter().find(|h| &h.id == id)).collect();
                let mut qq = serde_json::to_value(q).unwrap();
                qq["chance"] = json!(chance_with_forge(q, &party, s.up.forge));
                qq["placeName"] = json!(place(&q.place).unwrap().1);
                qq
            })
            .collect();
        let out: Vec<Value> = s.out.iter().map(|q| {
            let mut qq = serde_json::to_value(q).unwrap();
            qq["placeName"] = json!(place(&q.place).unwrap().1);
            qq
        }).collect();
        json!({
            "day": s.day, "coins": s.coins, "fame": s.fame, "done": s.done, "upgrades": ups, "heroes": s.heroes, "here": here.len(),
            "board": board, "out": out, "visitor": s.visitor, "hirePrice": self.hire_price(), "rooms": 4 + s.up.rooms,
            "dishes": dishes(&s.up), "log": s.log, "places": PLACES.iter().filter(|p| p.3 <= s.day).map(|p| json!({"id": p.0, "name": p.1})).collect::<Vec<_>>(),
            "nextPlace": PLACES.iter().find(|p| p.3 > s.day).map(|p| json!({"id": p.0, "name": p.1, "day": p.3})),
        })
    }

    fn hero_mut(&mut self, id: &str) -> Result<&mut Hero, String> {
        self.save.heroes.iter_mut().find(|h| h.id == id).ok_or_else(|| "No such hero".to_string())
    }

    pub fn dispatch(&mut self, cmd: &str, args: &Value) -> Result<Value, String> {
        match cmd {
            "state" => Ok(self.state()),
            "serve" => {
                let id = args["hero"].as_str().ok_or("Who?")?;
                let dish = args["dish"].as_str().ok_or("What?")?;
                if !dishes(&self.save.up).contains(&dish) {
                    return Err("The kitchen can't make that yet".into());
                }
                let stage = self.save.up.stage;
                let h = self.hero_mut(id)?;
                if h.away.is_some() {
                    return Err("They're away".into());
                }
                if h.mood > 0 {
                    return Err("They've eaten".into());
                }
                let fav = h.dish == dish;
                h.mood = if fav { 2 } else { 1 } + stage.min(1);
                let mood = h.mood;
                self.save.coins += if fav { 8 } else { 5 };
                self.dirty = true;
                Ok(json!({"favourite": fav, "mood": mood, "state": self.state()}))
            }
            "assign" => {
                // put a hero on a quest's party (or take them off with off=true)
                let q = args["quest"].as_str().ok_or("Which quest?")?.to_string();
                let id = args["hero"].as_str().ok_or("Who?")?.to_string();
                let off = args["off"].as_bool().unwrap_or(false);
                let day = self.save.day;
                let h = self.save.heroes.iter().find(|h| h.id == id).ok_or("No such hero")?;
                if h.away.is_some() {
                    return Err("They're away on a quest".into());
                }
                if h.rest > day {
                    return Err(format!("{} is resting their wounds", h.name));
                }
                for other in self.save.board.iter_mut() {
                    other.party.retain(|x| x != &id);
                }
                if !off {
                    let quest = self.save.board.iter_mut().find(|x| x.id == q).ok_or("No such quest")?;
                    if quest.party.len() as u32 >= quest.size {
                        return Err(format!("This quest takes {} at most", quest.size));
                    }
                    quest.party.push(id);
                }
                self.dirty = true;
                Ok(self.state())
            }
            "hire" => {
                let p = self.hire_price();
                let v = self.save.visitor.clone().ok_or("Nobody to hire today")?;
                if self.save.heroes.len() >= 4 + self.save.up.rooms as usize {
                    return Err("No free rooms".into());
                }
                if self.save.coins < p {
                    return Err("Not enough coins".into());
                }
                self.save.coins -= p;
                self.save.log.insert(0, format!("{} took a room at the tavern.", v.name));
                self.save.heroes.push(v);
                self.save.visitor = None;
                self.dirty = true;
                Ok(self.state())
            }
            "end" => {
                // the night passes: parties set out, quests come home, everyone sleeps
                let day = self.save.day;
                let forge = self.save.up.forge;
                // parties leave
                let mut leaving = vec![];
                for q in self.save.board.iter_mut() {
                    if q.party.is_empty() {
                        continue;
                    }
                    q.taken = day;
                    leaving.push(q.clone());
                }
                for q in &leaving {
                    for id in &q.party {
                        if let Some(h) = self.save.heroes.iter_mut().find(|h| &h.id == id) {
                            h.away = Some(q.id.clone());
                            h.back = day + q.days;
                        }
                    }
                    self.save.out.push(q.clone());
                }
                self.save.board.retain(|q| q.party.is_empty());
                // quests that are due come home
                let mut results = vec![];
                let mut r = self.rng(2);
                let due: Vec<Quest> = self.save.out.iter().filter(|q| q.taken + q.days <= day + 1).cloned().collect();
                self.save.out.retain(|q| q.taken + q.days > day + 1);
                for q in due {
                    let party: Vec<Hero> = q.party.iter().filter_map(|id| self.save.heroes.iter().find(|h| &h.id == id).cloned()).collect();
                    let refs: Vec<&Hero> = party.iter().collect();
                    let p = chance_with_forge(&q, &refs, forge);
                    let roll = r.f();
                    let won = roll < p;
                    let close = !won && roll < p + 0.25;
                    let mut beats = vec![];
                    let mut levels = vec![];
                    let mut hurt = vec![];
                    for id in &q.party {
                        if let Some(h) = self.save.heroes.iter_mut().find(|h| &h.id == id) {
                            h.away = None;
                            if h.gain(if won { 4 + q.level * 2 } else { 2 }) {
                                levels.push(json!({"name": h.name, "level": h.level}));
                            }
                            if won && h.legend {
                                let l = LEGENDS.iter().find(|l| l.id == h.id).unwrap();
                                if (h.beat as usize) < l.story.len() {
                                    beats.push(json!({"name": h.name, "line": l.story[h.beat as usize], "n": h.beat + 1, "of": l.story.len()}));
                                    h.beat += 1;
                                }
                            }
                            if !won && !close {
                                h.rest = day + 2;
                                hurt.push(h.name.clone());
                            }
                        }
                    }
                    let pay = if won { q.reward } else if close { q.reward / 4 } else { 0 };
                    self.save.coins += pay;
                    if won {
                        self.save.fame += q.level * 2 + q.size;
                        self.save.done += 1;
                    }
                    let names: Vec<String> = party.iter().map(|h| h.name.clone()).collect();
                    let line = if won {
                        format!("{} came back from {}: {}. Done!", names.join(" and "), place(&q.place).unwrap().1, q.title.to_lowercase())
                    } else if close {
                        format!("{} nearly managed to {} and came home tired.", names.join(" and "), q.title.to_lowercase())
                    } else {
                        format!("{} failed to {} and limped home.", names.join(" and "), q.title.to_lowercase())
                    };
                    self.save.log.insert(0, line.clone());
                    results.push(json!({"quest": q, "won": won, "close": close, "pay": pay, "party": names, "beats": beats, "levels": levels, "hurt": hurt, "line": line,
                        "placeName": place(&q.place).unwrap().1}));
                }
                self.save.log.truncate(30);
                for h in self.save.heroes.iter_mut() {
                    h.mood = 0;
                }
                self.save.day += 1;
                self.fresh_board();
                self.dirty = true;
                Ok(json!({"results": results, "sent": leaving.len(), "state": self.state()}))
            }
            "buy" => {
                let w = args["what"].as_str().ok_or("Buy what?")?;
                let have = self.save.up.get(w).ok_or("No such upgrade")?;
                let p = price(w, have).ok_or("Already the best")?;
                if self.save.coins < p {
                    return Err("Not enough coins".into());
                }
                self.save.coins -= p;
                self.save.up.bump(w);
                if w == "board" {
                    // one more quest on today's board right away
                    self.save.board_day = 0;
                    let keep: Vec<Quest> = self.save.board.iter().filter(|q| !q.party.is_empty()).cloned().collect();
                    self.fresh_board();
                    for q in keep {
                        if !self.save.board.iter().any(|x| x.id == q.id) {
                            self.save.board.insert(0, q);
                        }
                    }
                }
                self.dirty = true;
                Ok(self.state())
            }
            "legends" => {
                let s = &self.save;
                Ok(json!(LEGENDS.iter().map(|l| {
                    let h = s.heroes.iter().find(|h| h.id == l.id);
                    json!({"id": l.id, "name": l.name, "class": l.class, "met": h.is_some(), "of": l.story.len(),
                        "story": h.map(|h| l.story.iter().take(h.beat as usize).collect::<Vec<_>>()).unwrap_or_default()})
                }).collect::<Vec<_>>()))
            }
            "reset" => {
                *self = Game::load(None);
                self.dirty = true;
                Ok(self.state())
            }
            _ => Err(format!("Unknown command {cmd}")),
        }
    }
}

pub fn chance_with_forge(q: &Quest, heroes: &[&Hero], forge: u32) -> f64 {
    if heroes.is_empty() {
        return 0.0;
    }
    let s = (strength(q, heroes) + forge * 2 * heroes.len() as u32) as f64;
    let n = q.need as f64;
    (0.5 + (s - n) / (n * 1.2)).clamp(0.05, 0.97)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_new_tavern() {
        let g = Game::load(None);
        assert_eq!(g.save.heroes.len(), 3);
        assert_eq!(g.save.day, 1);
        assert!(g.save.board.len() >= 3);
        assert!(g.save.board.iter().all(|q| place(&q.place).unwrap().3 <= 1));
        assert!(g.save.visitor.is_none());
    }

    #[test]
    fn feeding_sending_and_coming_home() {
        let mut g = Game::load(None);
        let ids: Vec<String> = g.save.heroes.iter().map(|h| h.id.clone()).collect();
        for id in &ids {
            let fav = g.save.heroes.iter().find(|h| &h.id == id).unwrap().dish.clone();
            let d = if dishes(&g.save.up).contains(&fav.as_str()) { fav } else { "stew".into() };
            g.dispatch("serve", &json!({"hero": id, "dish": d})).unwrap();
        }
        assert!(g.dispatch("serve", &json!({"hero": ids[0], "dish": "stew"})).is_err());
        let q = g.save.board[0].id.clone();
        let size = g.save.board[0].size as usize;
        for id in ids.iter().take(size) {
            g.dispatch("assign", &json!({"quest": q, "hero": id})).unwrap();
        }
        let st = g.dispatch("state", &json!({})).unwrap();
        let c = st["board"][0]["chance"].as_f64().unwrap();
        assert!(c > 0.4, "fed heroes on an easy first quest: {c}");
        // too many for the party
        if size < 3 {
            assert!(g.dispatch("assign", &json!({"quest": q, "hero": ids[2]})).is_err());
        }
        let e = g.dispatch("end", &json!({})).unwrap();
        assert_eq!(e["sent"], 1);
        assert_eq!(g.save.day, 2);
        // a one-day quest is home the next evening
        let back = &e["results"];
        assert_eq!(back.as_array().unwrap().len(), 1);
        assert!(g.save.heroes.iter().all(|h| h.away.is_none()));
        assert!(g.save.heroes.iter().all(|h| h.mood == 0));
    }

    #[test]
    fn many_days_grow_the_land_and_the_heroes() {
        let mut g = Game::load(None);
        g.save.coins = 10_000;
        for _ in 0..20 {
            // feed everyone, send everyone who can go on the best quest for them, hire visitors
            let st = g.dispatch("state", &json!({})).unwrap();
            if st["visitor"].is_object() {
                let _ = g.dispatch("hire", &json!({}));
            }
            let free: Vec<String> = g.save.heroes.iter().filter(|h| h.away.is_none() && h.rest <= g.save.day).map(|h| h.id.clone()).collect();
            for id in &free {
                let _ = g.dispatch("serve", &json!({"hero": id, "dish": "stew"}));
            }
            let quests: Vec<(String, u32)> = g.save.board.iter().map(|q| (q.id.clone(), q.size)).collect();
            let mut k = 0;
            for (q, size) in quests {
                for _ in 0..size {
                    if k < free.len() {
                        g.dispatch("assign", &json!({"quest": q, "hero": free[k]})).unwrap();
                        k += 1;
                    }
                }
            }
            g.dispatch("end", &json!({})).unwrap();
        }
        assert_eq!(g.save.day, 21);
        assert!(g.save.done > 5, "done {}", g.save.done);
        assert!(g.save.heroes.iter().any(|h| h.level > 1));
        assert!(g.save.heroes.len() > 3);
        assert!(g.save.board.iter().any(|q| q.place != "village" && q.place != "forest"));
        let j = g.to_json();
        assert_eq!(Game::load(Some(&j)).save.day, 21);
    }

    #[test]
    fn upgrades() {
        let mut g = Game::load(None);
        assert!(g.dispatch("buy", &json!({"what": "kitchen"})).is_err());
        g.save.coins = 2000;
        let n = g.save.board.len();
        g.dispatch("buy", &json!({"what": "board"})).unwrap();
        assert_eq!(g.save.board.len(), n + 1);
        g.dispatch("buy", &json!({"what": "kitchen"})).unwrap();
        assert!(dishes(&g.save.up).contains(&"pie"));
    }
}
