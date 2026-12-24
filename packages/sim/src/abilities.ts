/** Special abilities. A few real players have one each, chosen for what they are known for. Used once in a possession. */
export type Ability = 'deep' | 'fade' | 'hook' | 'poster' | 'euro' | 'ankles' | 'dime' | 'wall' | 'clamps';
export const ABILITIES: Record<Ability, { name: string; /** What it does, in a few words. */ about: string; /** Hold the key and let go in the green, like a shot. */ hold?: boolean; defense?: boolean }> = {
  deep: { name: 'Deep three', about: 'A big green zone from way out, and nobody can block it', hold: true },
  fade: { name: 'Fadeaway', about: 'Leans back from the defender, who cannot reach it', hold: true },
  hook: { name: 'Skyhook', about: 'A soft shot close in, over anybody', hold: true },
  poster: { name: 'Posterizer', about: 'Takes off from far out and dunks over whoever is there' },
  euro: { name: 'Euro step', about: 'Steps round the defense for a layup' },
  ankles: { name: 'Ankle breaker', about: 'Drops every defender close by' },
  dime: { name: 'No-look pass', about: 'Cannot be picked off, and leaves a teammate open' },
  wall: { name: 'Rim protector', about: 'On defense: a huge jump that swats most shots', defense: true },
  clamps: { name: 'Lockdown', about: 'On defense: a steal that usually works', defense: true },
};
const WHO: Record<Ability, string> = {
  deep: "Stephen Curry;Damian Lillard;Trae Young;Klay Thompson;Buddy Hield;Tyler Herro;Payton Pritchard;Duncan Robinson;Sam Hauser;LaMelo Ball;Tyrese Maxey;Luke Kennard;Kon Knueppel;Desmond Bane;Michael Porter Jr.;Sam Merrill;Reed Sheppard;Kristaps Porziņģis;Trey Murphy III",
  fade: "Kevin Durant;DeMar DeRozan;Kawhi Leonard;Devin Booker;Jayson Tatum;Brandon Ingram;Shai Gilgeous-Alexander;Luka Dončić;Khris Middleton;Paul George;Bradley Beal;CJ McCollum;Jamal Murray;Paolo Banchero",
  hook: "Joel Embiid;Alperen Şengün;Nikola Vučević;Ivica Zubac;Jusuf Nurkić;Bam Adebayo;Karl-Anthony Towns;Zach Edey;Deandre Ayton;Julius Randle",
  poster: "Giannis Antetokounmpo;Anthony Edwards;LeBron James;Ja Morant;Zion Williamson;Jaylen Brown;Aaron Gordon;Obi Toppin;Zach LaVine;Jalen Green;Shaedon Sharpe;Jonathan Kuminga;Jalen Johnson;Derrick Jones Jr.;Donovan Mitchell;Cooper Flagg",
  euro: "Franz Wagner;Jimmy Butler;RJ Barrett;De'Aaron Fox;Deni Avdija;Dylan Harper;Bennedict Mathurin;Josh Hart;Norman Powell;Jalen Williams;Lauri Markkanen",
  ankles: "Kyrie Irving;James Harden;Jalen Brunson;Darius Garland;Collin Sexton;Jordan Poole;Coby White;Austin Reaves;Kevin Porter Jr.;Keyonte George;Scoot Henderson",
  dime: "Nikola Jokić;Tyrese Haliburton;Cade Cunningham;Josh Giddey;Draymond Green;T. J. McConnell;Fred VanVleet;Mike Conley;Domantas Sabonis;Dejounte Murray;Tre Jones;Tyus Jones;Scottie Barnes",
  wall: "Victor Wembanyama;Rudy Gobert;Chet Holmgren;Evan Mobley;Jaren Jackson Jr.;Brook Lopez;Myles Turner;Walker Kessler;Jarrett Allen;Nic Claxton;Donovan Clingan;Anthony Davis;Robert Williams III;Jay Huff",
  clamps: "Alex Caruso;Luguentz Dort;Dyson Daniels;Jrue Holiday;OG Anunoby;Amen Thompson;Herbert Jones;Marcus Smart;Derrick White;Jaden McDaniels;Ausar Thompson;Mikal Bridges;Jalen Suggs;Cason Wallace;Matisse Thybulle;Davion Mitchell;Toumani Camara",
};
const BY_NAME = new Map(Object.entries(WHO).flatMap(([k, names]) => names.split(';').map((n) => [n, k as Ability] as const)));
export const abilityOf = (name: string): Ability | null => BY_NAME.get(name) ?? null;
/** Everybody with an ability, for tests and lists. */
export const GIFTED: readonly string[] = [...BY_NAME.keys()];
