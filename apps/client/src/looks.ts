import type { Look } from './sprites.ts';

/**
 * How each real player looks, set by hand: skin (0 lightest to 5 darkest), hair color (k black, d dark brown, b brown, l blond, r red),
 * hair style (s short, a big curls or an afro, t twists, braids or locs, l long, n shaved), and + for a beard.
 */
const LOOKS = `
CJ McCollum 3ks+;Nickeil Alexander-Walker 3kt+;Dyson Daniels 3kt+;Jalen Johnson 3ka+;Onyeka Okongwu 4ks+;Luguentz Dort 5kt+;Aaron Wiggins 3kt+;Corey Kispert 0bs;Dorian Finney-Smith 4kt+;Jock Landale 0bs+
Payton Pritchard 0bs+;Derrick White 2kn+;Jayson Tatum 3ks+;Paul George 3ks+;Neemias Queta 4ks+;Mike Conley 3ks+;Baylor Scheierman 0bs+;Sam Hauser 0bs;Mitchell Robinson 4ks+;Luka Garza 0ds+
Jordan Poole 3ks+;Egor Dëmin 0bs;Trey Murphy III 3ka+;Julius Randle 4ks+;Noah Clowney 4ka;Nolan Traoré 4kt;Mikel Brown Jr. 3ka;Keon Ellis 4kt;Danny Wolf 0ds;Day'Ron Sharpe 4kt+
Grayson Allen 0bs;Coby White 3ka;Kon Knueppel 0ls;Brandon Miller 3kt+;Naz Reid 3ks+;Dennis Schröder 4ks+;Sion James 3ks+;Royce O'Neale 4ks+;Grant Williams 4ks+;Ryan Kalkbrenner 0bs+
Tre Jones 3ks+;Norman Powell 3kn+;Josh Giddey 0dl;Matas Buzelis 0bs;Nic Claxton 3kt+;Buddy Hield 4ks+;Isaac Okoro 4ks+;Patrick Williams 4kt+;Caleb Wilson 4kt;Jalen Smith 4ks+
Donovan Mitchell 3ks+;James Harden 3ks+;Peyton Watson 3kt+;Evan Mobley 3ks+;Jarrett Allen 3ka+;Sam Merrill 0bs+;Jaylon Tyson 3kt+;Mario Hezonja 0ds+;Nae'Qwan Tomlin 4kt+;Thomas Bryant 3ks+
Kyrie Irving 3ks+;Naji Marshall 4ks+;P. J. Washington 3ks+;Cooper Flagg 0bs;Santi Aldama 0ds+;Marcus Sasser 4ks+;Max Christie 3ks;Zaccharie Risacher 2ks;Daniel Gafford 4kt+;Dereck Lively II 3ks+
Jamal Murray 2ks+;Christian Braun 0bs;DeMar DeRozan 4kt+;Cameron Johnson 2ks+;Nikola Jokić 0bs+;Tyus Jones 3ks+;Kris Dunn 4kt+;Derrick Jones Jr. 4kt+;Rui Hachimura 2ks+;Marvin Bagley III 3kt+
Cade Cunningham 3kt+;Ausar Thompson 3kt;Duncan Robinson 0bs+;John Collins 3kt+;Jalen Duren 4ks+;Daniss Jenkins 3kt+;Isaiah Joe 3ks+;Kevin Huerter 0rs+;Taurean Prince 3kt+;Paul Reed 3ks+
Stephen Curry 2ds+;Brandin Podziemski 0ds+;Jimmy Butler 4kt+;Kristaps Porziņģis 0bs+;Draymond Green 4ks+;Brandon Williams 3kt+;De'Anthony Melton 3kt+;Moses Moody 4ks+;Georges Niang 1ks+;Al Horford 2ks+
Fred VanVleet 3ks+;Amen Thompson 3kt;Kevin Durant 4ks+;Jabari Smith Jr. 4ks+;Alperen Şengün 0ds+;Marcus Smart 4kt+;Reed Sheppard 0bs;Bogdan Bogdanović 0ds+;Tari Eason 3kt+;Clint Capela 4ks+
Tyrese Haliburton 2ks+;Andrew Nembhard 2ks+;Kelly Oubre Jr. 3kt+;Pascal Siakam 5ks+;Ivica Zubac 0ds+;T. J. McConnell 0ds+;Aaron Nesmith 4kt+;Jarace Walker 3kt+;Obi Toppin 3kt+;Jay Huff 0bs+
Darius Garland 3ks+;Bradley Beal 3ks+;Brandon Ingram 4ks+;Aaron Gordon 3ks+;Brook Lopez 1ds+;Jordan Miller 3kt+;Keaton Wagler 0bs;Max Strus 0bs+;Gradey Dick 0bs;Isaiah Jackson 4ks+
Collin Sexton 4ks+;Austin Reaves 0bs+;Luka Dončić 0bs+;Ziaire Williams 4ks+;Walker Kessler 0bs+;Quentin Grimes 3kt+;Jaden Hardy 3ks+;Matisse Thybulle 3kt+;Jake LaRavia 0ds+;Sandro Mamukelashvili 0ds+
Scotty Pippen Jr. 3kt+;Cedric Coward 3kt+;Ty Jerome 0ds+;Jerami Grant 3kt+;Zach Edey 1ks;Cam Spencer 0bs+;Jaylen Wells 3ks+;Cameron Boozer 3ks;GG Jackson 4kt+;Isaiah Stewart 4kt+
Davion Mitchell 4ks+;Klay Thompson 2ks+;Andrew Wiggins 4ks+;Giannis Antetokounmpo 4ks+;Bam Adebayo 4ks+;Pelle Larsson 0bs+;Tim Hardaway Jr. 3ks+;Bobby Portis 4ks+;Nikola Jović 0bs;Nick Richards 4ks+
Ryan Rollins 3ks+;Tyler Herro 0bs;Jaime Jaquez Jr. 1ds+;Kyle Kuzma 3ks+;Myles Turner 3kt+;A. J. Green 0bs;Gary Trent Jr. 3ks+;Caris LeVert 3ks+;Nate Ament 3ka;Kel'el Ware 4ka
Anthony Edwards 4ks+;LaMelo Ball 2da;Jonathan Kuminga 4kt+;Jaden McDaniels 3ks+;Rudy Gobert 2ks+;Ayo Dosunmu 4ks+;Donte DiVincenzo 0rs+;Isaiah Evans 3ka;Cody Williams 3kt;Trey Lyles 3ks+
Jalen Green 2ks+;Saddiq Bey 3ks+;Zion Williamson 4ks+;Michael Porter Jr. 2ks+;Derik Queen 3kt+;Jeremiah Fears 3ks;Bennedict Mathurin 4kt+;Herbert Jones 4kt+;Julian Reese 3kt+;Yves Missi 5ks
Jalen Brunson 2ks+;Josh Hart 3ks+;Mikal Bridges 4ks+;OG Anunoby 4ks+;Karl-Anthony Towns 2ks+;Jose Alvarado 1ks+;Miles McBride 3ks+;Jordan Clarkson 2ks+;Andre Drummond 4ks+;James Wiseman 4ks+
Ajay Mitchell 3ks+;Shai Gilgeous-Alexander 4kt+;Jalen Williams 4ks+;Chet Holmgren 0bs+;Isaiah Hartenstein 1dl+;Cason Wallace 4kt+;Alex Caruso 0bn+;Nique Clifford 3kt+;Jaylin Williams 2ks+;Aday Mara 0bs
Jalen Suggs 3kt+;Desmond Bane 2ks+;Paolo Banchero 2ks+;Franz Wagner 0ls+;Nikola Vučević 0ds+;Anthony Black 3kt;Kevin Porter Jr. 4kt+;Tristan da Silva 2ks+;Wendell Carter Jr. 4ks+;Goga Bitadze 0ds+
Tyrese Maxey 4ks+;V. J. Edgecombe 4ks;Jaylen Brown 4ks+;LeBron James 4ks+;Joel Embiid 5ks+;Anfernee Simons 3ks+;Kentavious Caldwell-Pope 3ks+;Justin Edwards 4kt;Dominick Barlow 3kt+;Dean Wade 0bs+
Devin Booker 1ks+;Dejounte Murray 3kt+;Dillon Brooks 3ks+;Miles Bridges 3kt+;Mark Williams 4ks+;Collin Gillespie 0bs+;Jordan Goodwin 3kt+;Luke Kennard 0bs+;Ryan Dunn 4ks;Oso Ighodaro 4ks+
Ja Morant 4kt+;Damian Lillard 3ks+;Shaedon Sharpe 4ks+;Deni Avdija 0ds+;Donovan Clingan 0ds+;Jrue Holiday 3ks+;Scoot Henderson 4ks+;Toumani Camara 4ks+;Vít Krejčí 0bs;Robert Williams III 4kt+
Malik Monk 3ks+;Zach LaVine 2ks+;De'Andre Hunter 3ks+;Keegan Murray 3ks+;Domantas Sabonis 0ls+;Darius Acuff Jr. 3ks;Daeqwon Plowden 4ks+;Ben Simmons 2ks+;Precious Achiuwa 4ks+;Maxime Raynaud 0bs
De'Aaron Fox 3kt+;Stephon Castle 3ks+;Devin Vassell 4ks+;Tobias Harris 4ks+;Victor Wembanyama 3ks;Dylan Harper 3ks+;Keldon Johnson 4ks+;Harrison Barnes 4ks+;Julian Champagnie 3ks+;Luke Kornet 0bs+
Immanuel Quickley 4ks+;Scottie Barnes 3kt+;RJ Barrett 3ks+;Kawhi Leonard 3kt+;Jakob Pöltl 0bs+;Jamal Shead 4ks+;Ja'Kobe Walter 4ks;Kyle Anderson 2ks+;Collin Murray-Boyles 4ks;Trayce Jackson-Davis 2ks+
Cam Thomas 4ks+;Keyonte George 4ks+;Ace Bailey 4ka;Lauri Markkanen 0ls+;Jaren Jackson Jr. 4ks+;Isaiah Collier 4ks+;Darryn Peterson 4ks;Brice Sensabaugh 4ks+;Jusuf Nurkić 0ds+;Kyle Filipowski 0bs
Trae Young 2ds+;Bilal Coulibaly 4ks;Kyshawn George 3ks+;Anthony Davis 4ks+;Alex Sarr 4ks;Bub Carrington 3ks;Tre Johnson 4ks;Khris Middleton 3ks+;AJ Dybantsa 3ks;Deandre Ayton 4ks+`;
export const SKIN = ['#f1c7a3', '#d9a477', '#b57a4d', '#8f5b38', '#6c4229', '#4c2d1c'] as const;
const HAIR: Record<string, string> = { k: '#17120f', d: '#2f1e14', b: '#6b4526', l: '#c99b4e', r: '#9c4a1e' };
const read = (code: string): Look => ({ skin: SKIN[Number(code[0])]!, hair: HAIR[code[1]!]!, style: code[2] as Look['style'], beard: code[3] === '+' });
const all = new Map(LOOKS.trim().split(/[\n;]/).map((s) => { const i = s.lastIndexOf(' '); return [s.slice(0, i), read(s.slice(i + 1))] as const; }));
export const known = (name: string) => all.has(name);
/** Somebody new to the rosters gets a middle look until one is set above; never one guessed from the name. */
export const lookOf = (name: string): Look => all.get(name) ?? read('2ks');
/** Made-up players, for scenes without real ones. */
export const EXTRAS: readonly Look[] = ['3ks+', '0bs', '4kt', '2ka+', '5ks+', '1ds', '4ks+', '0ls+', '3kn+', '2ks'].map(read);
