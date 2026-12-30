/** Latviski. The same keys as en.ts. {f1.g} is a name in a case: g ģenitīvs, d datīvs, a akuzatīvs, v uzruna. */
import type { Line, Talk } from './en';

/** Put a name into a case. Names it does not know how to change stay as they are. */
export function decline(name: string, c: string): string {
  const swap = (n: number, ends: Record<string, string>) => c in ends ? name.slice(0, name.length - n) + ends[c] : name;
  if (/a$/i.test(name)) return swap(1, { g: 'as', d: 'ai', a: 'u' });
  if (/e$/i.test(name)) return swap(1, { g: 'es', d: 'ei', a: 'i' });
  if (/is$/i.test(name)) { // Jānis, Jāņa: the last consonant softens, except in names like Gatis and Valdis
    const stem = name.slice(0, -2), soft: Record<string, string> = { l: 'ļ', n: 'ņ', s: 'š', z: 'ž', c: 'č', b: 'bj', p: 'pj', m: 'mj', v: 'vj' }, last = stem.slice(-1);
    return c === 'g' ? (/sn$/.test(stem) ? stem.slice(0, -2) + 'šņ' : last in soft ? stem.slice(0, -1) + soft[last] : stem) + 'a' : swap(2, { d: 'im', a: 'i', v: 'i' });
  }
  if (/us$/i.test(name)) return swap(2, { g: 'us', d: 'um', a: 'u', v: 'u' });
  if (/[^aeiouāēīū]s$/i.test(name)) return swap(1, { g: 'a', d: 'am', a: 'u', v: '' });
  if (/š$/i.test(name)) return swap(1, { g: 'a', d: 'am', a: 'u', v: '' });
  return name;
}

export const PEOPLE: Record<string, string> = { you: '{you}', f1: '{f1}', f2: '{f2}', arch: 'Vēra, arheoloģe', care: 'Sargs', att: 'Muzeja uzraudze', rest: 'Restaurators', voice: 'Bērna balss', anna: 'Annas vēstule', '': '' };

export const CHAPTERS = [
  { title: 'Izrakums', sub: 'Cēsis, 1984. gada augusts. Līdz vasaras beigām piecas dienas.' },
  { title: 'Laterna', sub: 'Nākamās dienas vakars' },
  { title: 'Tornis bez kāpnēm', sub: 'Palikušas trīs dienas. Pelēkas debesis, ne vēsmas.' },
  { title: 'Grāfa papīri', sub: 'Palikušas divas dienas. Līst.' },
  { title: 'Suns', sub: 'Pēdējā nakts' },
  { title: 'Cauri kalnam', sub: '1. septembris, pirms saullēkta' },
  { title: 'Trīsdesmit seši gadi', sub: 'Cēsis, 2020. gada rudens' },
];

export const GOALS: Record<string, { goal: string; hint: string; log: string }> = {
  meet: { goal: 'Sameklē {f1.a} un {f2.a} sporta laukumā.', hint: 'Viņi ir lielā lauka vidū, uz nomīdītās zāles, uz dienvidiem no pils.', log: '{f1} un {f2} jau bija laukumā. Ar nūjām.' },
  duel: { goal: 'Cīnies ar {f2.a} par pili.', hint: 'Parunā ar {f2.a}. Skaties, no kuras puses nāk nūja, un atsit to tajā pašā pusē.', log: 'Cīnījos ar {f2.a} par pili. Kad mēs cīnāmies, es gandrīz redzu karogus.' },
  dig: { goal: 'Paskaties, ko atraduši arheologi.', hint: 'Izrakums ir grāvja nogāzē, starp tiltu un apaļo Dienvidu torni.', log: 'Vēra mums parādīja sudraba karoti. C v S, 1770. Tā gulējusi zemē ilgāk nekā jebkuras vecmāmiņas mūžs.' },
  token: { goal: 'Izrakuma malā kaut kas spīd.', hint: 'Apskati irdenās zemes kaudzi izrakuma malā, pils pusē.', log: 'Atradu svina žetonu ar ieskrāpētu suni. Vajadzēja atdot. Neatdevu.' },
  window: { goal: 'Uzkāp ar pārējiem Riekstu kalnā un paskaties atpakaļ uz pili.', hint: 'Riekstu kalns ir apaļais paugurs parkā, uz rietumiem no pils. Ej apkārt pa ziemeļu pusi vai lejup gar sagruvušo torni, uzkāp pašā augšā un paskaties uz Rietumu torni.', log: 'Divas sarkanas uguntiņas Rietumu torņa logā. Tās kustējās. Tās skatījās pretī.' },
  plan: { goal: 'Satiec {f1.a} un {f2.a} pie tilta.', hint: 'Viņi ir pie koka tilta, lauka pusē.', log: 'Kāpsim Rietumu tornī. {f1} saka, ka kabatas lukturītis neder, vajag īstu uguni.' },
  lantern: { goal: 'Aizņemies laternu no sarga šķūnīša.', hint: 'Šķūnītis ir uz austrumiem no Dienvidu torņa. Sargs staigā tam apkārt. Pietupies, turies aiz kaut kā un ej iekšā, kad viņš skatās uz otru pusi.', log: 'Aizņēmāmies laternu. Mēs to atnesīsim atpakaļ. Droši vien.' },
  shield: { goal: 'Pagalmā paskaties uz pili ar bruņinieku acīm.', hint: 'Pagalmā turi nospiestu [Q] un aplūko krāsotos vairogus pie pīlāriem dienvidu pusē. Uz viena ir suns.', log: 'Ja skatās ar bruņinieku acīm, visapkārt pagalmam ir pīlāri ar vairogiem. Uz viena ir suns. Tas pats suns.' },
  star: { goal: 'Pārmeklē vietu, kur karājās vairogs ar suni.', hint: 'Atlaid [Q]. Tur, kur stāvēja pīlārs, pie zemes ir akmens ar ieskrāpētu suni.', log: 'Aiz akmens: koka zvaigzne, uz tās vēl mazliet zelta, un caurums naglai.' },
  climb: { goal: 'Uzkāp Rietumu tornī, Mestra istabā.', hint: 'Durvis ir vārtu ejā, pa kreisi, ja nāk pa tiltu. Pa vītņu kāpnēm divi apļi uz augšu.', log: 'Tur ir pavisam tumšs. Pēc pirmā apļa {f2} apklusa.' },
  sky: { goal: 'Kādi kādreiz izskatījās šie griesti?', hint: 'Turi [Q] un skaties taisni augšā. Vienas zvaigznes trūkst.', log: 'Griesti bija nakts debesis, zilas ar zelta zvaigznēm. Vienas trūkst. Mēs to turam rokās.' },
  pin: { goal: 'Atrodi tukšo dzelzs tapu, kur trūkst zvaigznes.', hint: 'Atlaid [Q] un paskaties augšā, kur ribas saiet kopā pie ziemeļu sienas, kāpņu pusē.', log: 'Tapa ir saliekta. Tā rāda uz ziemeļu sienu, uz mazu, tumšu caurumu.' },
  channel: { goal: 'Ieskaties caurumā ziemeļu sienā.', hint: 'Tas ir augstu ziemeļu sienā, netālu no stūra pie kāpnēm.', log: 'Caurums iet slīpi augšup caur sienu. Tas iznāk kaut kur augstāk, kāpnēs.' },
  listen: { goal: 'Uzkāp pa kāpnēm un paklausies cauruma otrā galā.', hint: 'Ej kādus trīs apļus augstāk par istabu un atrodi caurumu kāpņu sienā. Pirms klausies, ar [F] aizsedz laternu.', log: 'Dzirdēju, kā lejā runā {f1}. Un tad dzirdēju vēl kādu.' },
  stone: { goal: 'Deviņi pakāpieni lejup no cauruma.', hint: 'Noskaiti deviņus pakāpienus lejup no cauruma un pamēģini akmeni sienā.', log: 'Deviņus pakāpienus zemāk bija vaļīgs akmens. Aiz tā puse no zīmējuma: apaļš tornis ar kāpnēm iekšā.' },
  eyes: { goal: 'Ej atpakaļ lejā.', hint: 'Pa kāpnēm līdz pašam pirmajam stāvam.', log: 'Tas bija kāpņu lejā. Divas sarkanas acis. Tas nerēja.' },
  run: { goal: 'Laukā no torņa!', hint: 'Caur pirmā stāva istabu un eju uz vārtiem.', log: 'Mēs skrējām. Neviens nesaka, kurš sāka pirmais.' },
  south: { goal: 'Satiec pārējos pie Dienvidu torņa.', hint: 'Viņi ir pie mazajām durvīm austrumu pusē, netālu no šķūnīša. Uzmanies no sarga.', log: 'Zīmējumā ir Dienvidu tornis. Tajā ir kāpnes. Dienvidu tornī nav kāpņu.' },
  tally: { goal: 'Ieskaties cietumā zem grīdas.', hint: 'Ej iekšā un kāp pa lūku grīdas vidū.', log: 'Kāds uz cietuma sienas skaitījis dienas. Zemāk kāds maziņš uzzīmējis suni.' },
  rubble: { goal: 'Atrodi, kā tikt sienā iekšā.', hint: 'Pirmā stāva istabā ir zema eja. Pietupies ([C]), lien iekšā un novāc akmeņus.', log: 'Sienās iekšā ir ejas. Lai tur ietilptu, jābūt divpadsmit gadus vecam.' },
  hollow: { goal: 'Eja beidzas par ātru. Pieklauvē pie sienas.', hint: 'Pamēģini katru gala sienas vietu. Viena skan citādi.', log: 'Viena sienas vieta skanēja kā bungas. Tur bija tikai plāns apmetums un sīki akmeņi.' },
  shieldstone: { goal: 'Kāp pa kāpnēm, par kurām neviens nezina.', hint: 'Ej augšā. Apskati sienu ar iedegtu laternu.', log: 'Akmenī iecirsts vairogs. W K V A. Un vārdi latīniski: ja Dievs ir par mums, kas būs pret mums.' },
  letter: { goal: 'Uzkāp augšējā istabā.', hint: 'Kāp tālāk. Paskaties uz grīdas pie tālākās sienas.', log: 'Annas lente un Annas vēstule. Viņa bija šeit. Viņa palika dzīva.' },
  yard: { goal: 'Satiec pārējos pie muzeja.', hint: 'Viņi ir pagalmā aiz Jaunās pils, tajā pusē, kur nav lauka.', log: '{f1.g} doma: grāfi lika visu uzzīmēt. Ja ir veco pagrabu plāns, tas ir muzejā.' },
  portrait: { goal: 'Tiec garām uzraudzei un sameklē grāfu.', hint: 'Grāfa portrets ir istabā pa kreisi no ieejas. Turies tā, lai starp tevi un uzraudzi ir siena vai vitrīna.', log: 'Grāfs Karls fon Zīverss izskatās tā, it kā viņam tikko būtu pastāstīts joks. Viņa rakstāmgalds ir augšā, apaļajā tornī.' },
  desk: { goal: 'Atver grāfa rakstāmgaldu torņa kabinetā.', hint: 'Ej caur labās puses istabu uz apaļo torni un augšā pa kāpnēm. Slēdzeni atver ar gadskaitli. Viņa iniciāļus ar gadskaitli tu jau redzēji. Uz karotes.', log: '1770. Tas pats, kas uz karotes.' },
  match: { goal: 'Savieto mūsu zīmējumu ar grāfa plānu.', hint: 'Groz zīmējumu, līdz tā biezās sienas uzguļ plāna biezajām sienām.', log: 'Abi zīmējumi sader. Zem rietumu zāles bija krāsns, un aiz krāsns durvis.' },
  away: { goal: 'Tiec laukā no muzeja.', hint: 'Ej atpakaļ lejā un laukā pa galvenajām durvīm.', log: 'Aizgāju garām galdiņam pie ieejas, un sirds dauzījās kā bungas.' },
  night: { goal: 'Satiec pārējos pagalmā.', hint: 'Viņi ir pagalmā, tuvāk rietumu pusei.', log: 'Pēdējā brīvlaika nakts. Visi teica, ka nebaidās.' },
  stove: { goal: 'Rietumu pagrabos atrodi vietu, kur stāvēja krāsns.', hint: 'Nokāp atraktajos pagrabos pagalma rietumu pusē un turi [Q]. Meklē arku.', log: 'Ar bruņinieku acīm krāsns ir tur, un aiz tās arka.' },
  stones: { goal: 'Novāc akmeņus no arkas.', hint: 'Atlaid [Q]. Vaļīgie akmeņi ir pagraba rietumu sienā.', log: 'No akmeņu apakšas nāk auksts gaiss. Pārējie stāvēs sardzē. Cauri varu izlīst tikai es.' },
  hound: { goal: 'Ej pa eju.', hint: 'Ej tik uz leju. Vajadzīgā telpa ir trešā, labajā pusē.', log: 'Eja ir īsta. Viss bija īsts.' },
  calm: { goal: 'Tikai neskrien.', hint: 'Noliec atpakaļ, ja kaut ko paņēmi. Ar [F] aizsedz laternu, pieej tuvu un pasniedz žetonu.', log: 'Tas ilgi ošņāja žetonu. Tad apgūlās.' },
  chest: { goal: 'Atver lādi.', hint: 'Apskati vāku. Tas grib kaut ko no tevis.', log: 'Lādē palika {left}. Šķita, ka tā ir pareizi.' },
  out: { goal: 'Ej sunim līdzi.', hint: 'Tas iet pa eju tālāk, prom no vietas, kur tu ienāci.', log: 'Tas visu ceļu gāja pa priekšu un gaidīja pie līkumiem.' },
  hill: { goal: 'Suns aizgāja kalnā.', hint: 'Uzkāp Riekstu kalna pašā augšā.', log: 'Uzlēca saule, un tas bija ļoti vecs suns, un tad bija vienkārši rīts.' },
  friends: { goal: 'Sameklē {f1.a} un {f2.a}.', hint: 'Viņi ir kalna pakājē, pils pusē.', log: 'Viņi mani bija meklējuši visu nakti. {f2} man iesita un tad mani apskāva.' },
  back: { goal: 'Aiznes laternu atpakaļ sargam.', hint: 'Sargs ir pie šķūnīša, uz austrumiem no Dienvidu torņa.', log: 'Sargs zināja. Zināja jau kopš 1977. gada.' },
  tell: { goal: 'Vēra ir pie izrakuma. Izlem, ko teikt.', hint: 'Ej pie izrakuma grāvja nogāzē un parunā ar Vēru.', log: 'Izlēmu. Pēc divām stundām sākas skola.' },
  news: { goal: 'Saka, ka Dienvidu tornī kaut kas atklāts.', hint: 'Ej uz Dienvidu torni. Restaurators ir pie durvīm austrumu pusē.', log: 'Trīsdesmit seši gadi, un viņi to atrada tikai tagad.' },
  again: { goal: 'Vēlreiz apskati to akmeni.', hint: 'Ej pa eju sienā, tā tagad ir iztīrīta, un augšā pa kāpnēm.', log: 'Tas ir zemāk, nekā es atceros.' },
  last: { goal: 'Izej svaigā gaisā.', hint: 'Ej lejā, laukā no torņa, un paskaties uz veco izrakumu.', log: '' },
};

export const TALK: Record<string, Talk> = {
  meet: { lines: [
    ['f2', '{you.v}! Tu nokavēji. Livonijas ordenis jau ir iebrucis.'],
    ['f1', 'Savā pilī iebrukt nevar, {f2.v}. Ordenis te dzīvoja.'],
    ['f2', 'Tad es esmu Ivans Bargais, un es iebrūku. Ņem nūju.'],
    ['f1', 'Piecas dienas līdz skolai. Lūdzu pierakstīt, ka vienu no tām mēs iztērējām šādi.'],
  ] },
  duelStart: { lines: [['f2', 'Trīs trāpījumi, un uzvara. Zaudētājs nes nūjas mājās.']], choices: [{ id: 'fight', text: 'Sargies!' }, { id: 'skip', text: 'Tu uzvarēji, Ivan. (Izlaist cīņu)' }] },
  duelWon: { lines: [['f2', 'Man paslīdēja kāja.'], ['f1', 'Tu padevies. Es dzirdēju. Ejam, viņi grāvī kaut ko atraduši, es redzēju, kā visi stāv saliekušies.']] },
  duelLost: { lines: [['f2', 'Klanies savam caram!'], ['f1', 'Cars savu nūju var nest pats. Ejam, viņi grāvī kaut ko atraduši, es redzēju, kā visi stāv saliekušies.']] },
  dig: { lines: [
    ['arch', 'Uzmanīgi ar auklu, lūdzu. Aukla te ir pats svarīgākais.'],
    ['f2', 'Vai tas ir zelts?'],
    ['arch', 'Tā ir tējkarote.'],
    ['arch', 'Bet paskatieties. Sudrabs. Un otrā pusē: C, v, S un gads. 1770. Laikam kāds no grāfiem fon Zīversiem. Viņiem te kādreiz viss piederēja.'],
    ['f1', 'Tātad kāds to nometa?'],
    ['arch', 'Kāds to nometa, un kāds par to dabūja brāzienu, un pēc divsimt gadiem atnākat jūs trīs. Tā arī ir gandrīz visa arheoloģija.'],
    ['you', 'Un 1577. gads?'],
    ['arch', 'Ā. Par to jūs zināt.'],
    ['arch', 'Cara karaspēks piecas dienas stāvēja pie mūriem. Iekšā bija kādi trīssimt cilvēku, daudz sieviešu un bērnu. Viņi domāja, ka krist gūstā būs ļaunāk nekā mirt. Tad viņi visi kopā sagāja rietumu zālē un aizdedzināja šaujampulveri.'],
    ['arch', 'Dažus no viņiem mēs atradām pirms desmit gadiem. Es biju klāt. Tajā pusē mēs nespēlējamies. Sarunāts?'],
    ['f2', 'Sarunāts.'],
    ['f1', 'Vai visi nomira?'],
    ['arch', 'Nē. Viens cilvēks, kurš to tolaik pierakstīja, saka: visi, izņemot tos, kas bija paslēpušies citur pilī. Vairāk neko. Man vienmēr gribējies viņam pajautāt, kas tie bija.'],
  ] },
  token: { lines: [
    ['', 'Pelēka ripiņa, savam lielumam smaga. Svins. Kāds uz tās ieskrāpējis suni, kas sēž ļoti taisni.'],
    ['f2', 'Kas tas ir?'],
    ['you', 'Nekas. Pudeles korķis.'],
    ['f1', 'Tas nav pudeles korķis. {you.v}, tas viņai jāatdod.'],
    ['you', 'Atdošu. Rīt.'],
    ['f1', 'Tu taču zini, kas tas par suni? Zem pils ir dzelzs lāde, pilna ar zeltu un sudrabu, un uz tās sēž melns suns ar acīm kā uguns. Man vecmāmiņa stāstīja. Viens vīrs tur nokāpa. Iznāca laukā parkā, caur kalnu, ar sudraba svečturi rokā un līdz mūža galam vairs neteica ne vārda.'],
    ['f2', 'Tāpēc, ka nekādas dzelzs lādes nav.'],
    ['f1', 'Tad kāpjam Riekstu kalnā. No turienes redz visu pili. Ja nekā nav, tad jau tev nebūs iebildumu paskatīties.'],
  ] },
  window: { lines: [
    ['f2', 'Nu re. Redzat? Nekā. Tornis. Daži kovārņi.'],
    ['f1', '…{f2.v}.'],
    ['f2', 'Tur kāds pīpē.'],
    ['f1', 'Divas cigaretes? Vienu otrai blakus?'],
    ['', 'Abas sarkanās uguntiņas nodziest. Tad viena pēc otras atkal iedegas, mazliet tuvāk logam.'],
    ['f2', 'Man desmitos jābūt mājās.'],
  ] },
  plan: { lines: [
    ['f1', 'Es prasīju vecmāmiņai. Viņa saka, tas nedara pāri tiem, kas nav mantkārīgi.'],
    ['f2', 'Kā tas to zina?'],
    ['f1', 'Viņa saka, tas pajautā. Kā, to viņa neteica.'],
    ['you', 'Uzkāpjam Rietumu tornī un paskatāmies. Un viss. Tikai paskatāmies.'],
    ['f1', 'Bet ne ar kabatas lukturīti. Vajag īstu uguni. Sargam šķūnītī ir laterna.'],
    ['f2', 'Sargam ir arī nūja, un tā ir lielāka par manējo.'],
  ] },
  lantern: { lines: [['', 'Veca staļļa laterna ar pussveci, uz naglas pie durvīm. Ož pēc petrolejas un pelēm.'], ['f1', 'Aizņemamies. Tā ir aizņemšanās.'], ['you', 'Tagad uz pagalmu. Ja ir suns, tad kaut kur būs kaut kas par suni.']] },
  shield: { lines: [['you', 'Te bija pīlāri. Visapkārt, un augšā staigājama galerija. Un vairogi… {f1.v}, uz viena ir suns.'], ['f1', 'Uz kura? Kur tas stāvēja?']] },
  star: { lines: [['', 'Akmens iznāk kā atvilktne. Iekšā ir koka zvaigzne plaukstas lielumā. Koka rievās vēl ir mazliet zelta.'], ['f2', 'Dārgumi!'], ['f1', 'Tas ir koks.'], ['f2', 'Koka dārgumi!'], ['f1', 'Tur ir caurums naglai. Tā no kaut kā nokritusi. Varbūt no griestiem. Mestram bija griesti kā debesis.']] },
  climb: { lines: [['f2', 'Parasta istaba.'], ['f1', 'Tā ir Mestra istaba. No šejienes viņš pārvaldīja pusi Baltijas. Paskaties augšā.']] },
  sky: { lines: [['you', 'Tie bija zili. Tumši zili, ar zelta zvaigznēm visos krustpunktos. Izņemot vienu. Vienas trūkst.'], ['f1', 'Mūsējās. Kur?']] },
  pin: { lines: [['', 'Tukša dzelzs tapa, pavisam noliekta uz vienu pusi. No kritiena tā nesaliecas. Kāds to saliecis, lai tā rādītu.'], ['f2', 'Uz sienu?'], ['f1', 'Uz to caurumu.']] },
  channel: { lines: [['', 'Tumšs, četrstūrains caurums rokas platumā. No tā nāk gaiss. Tas iet slīpi augšup, dziļi mūrī.'], ['f1', 'Tas iet uz kāpnēm! Tur augšā varēja stāvēt un dzirdēt visu, ko saka Mestrs.'], ['f2', 'Spiegu caurums.'], ['f1', 'Tu kāp augšā un sameklē otru galu. Mēs paliksim te un kaut ko teiksim.'], ['f2', 'Kāpēc mums jāpaliek te?'], ['f1', 'Tāpēc, ka tu teici: parasta istaba.']] },
  listenLit: { lines: [['', 'Liesma šņāc un sprakšķ tev pie pašas auss. Aiz tās neko nevar dzirdēt.']] },
  listen: { lines: [
    ['', 'Tu pieliec ausi pie akmens. Tas ir auksts un klusi dūc, kā gliemežvāks.'],
    ['f2', '…un ja tas ir suns, tad tas ir tikai suns. Manam onkulim ir suns…'],
    ['f1', 'Kuš! {you}, vai tu mūs dzirdi?'],
    ['', 'Un tad, daudz tuvāk par viņiem abiem:'],
    ['voice', 'Viens. Divi. Trīs. Četri.'],
    ['voice', 'Pieci. Seši. Septiņi. Astoņi.'],
    ['voice', 'Deviņi uz leju no cauruma. Tur es to noliku. Nesaki nevienam.'],
    ['', 'Tas nav neviens, ko tu pazīsti.'],
  ] },
  stoneNo: { lines: [['', 'Stingrs. Nekust ne par matu.']] },
  stone: { lines: [['', 'Akmens zem rokas sašūpojas. Aiz tā, cieši saritināta, ir puse lapas no kaut kā biezāka par papīru.'], ['', 'Apaļš tornis, pārgriezts kā torte. Iekšā kāpnes, riņķī un riņķī. Pašā augšā kāds uzzīmējis meiteni. Meitenei blakus, ļoti taisni, sēž suns.'], ['f2', '{you}? {you}, vai mēs jau varam nākt augšā? Te lejā kaut kas staigā.']] },
  eyes: { lines: [['', 'Kāpņu lejā, zem pēdējā pakāpiena, tumsai ir divas sarkanas acis.'], ['', 'Tas nerej. Tas nenāk tuvāk. Tas skatās uz tavu kabatu, kur ir žetons.'], ['f2', 'SKRIENAM!']] },
  run: { lines: [['f2', 'Es nebēgu. Es skrēju pēc palīdzības.'], ['f1', 'Tas varēja mūs noķert. Tas ir suns. Mēs esam bērni. Tas pat nemēģināja.'], ['care', 'Kas tur ir? Kam ir mana laterna?'], ['f2', 'Tagad gan bēgam.']] },
  south: { lines: [
    ['f1', 'Tas ir šis tornis. Skaties, divas arku joslas. Tavā zīmējumā ir Dienvidu tornis.'],
    ['f2', 'Bet tajā nav kāpņu. To visi zina. Viena istaba, un apakšā cietums. Augšējos stāvus redz no ārpuses, un neviens tur nekad nav bijis.'],
    ['f1', 'Tātad vai nu kļūdās zīmējums, vai visi.'],
    ['f2', 'Es stāvēšu sardzē. Kādam jāstāv. Es nebaidos, es sargāju.'],
  ] },
  tally: { lines: [['', 'Apaļa akmens bedre. Četri soļi šķērsām, neviena loga. Tik klusi nav vairs nekur.'], ['', 'Uz sienas ir švīkas, pa piecām. Dienas. Pie četrdesmitās tu pārstāj skaitīt.'], ['', 'Un zemāk, kur aizsniegtu mazs bērns: suns. Tam blakus bulta. Tā rāda uz augšu un sāņus, sienā iekšā.']] },
  rubble1: { lines: [['f1', 'Tur iet tālāk! Tas ir sienā iekšā. Vai vari tos izkustināt?']] },
  rubble: { lines: [['f1', 'Es palikšu pie lūkas un klausīšos, vai nenāk sargs. Lien, {you.v}. Tu ietilpsi labāk nekā es.']] },
  hollowNo: { lines: [['', 'Klauvē, klauvē. Ciets akmens visā biezumā.']] },
  hollow: { lines: [['', 'Klauvē, klauvē. Nodun.'], ['', 'Tu spied ar abām kājām. Viss sienas gabals ieliecas, nopūšas un noslīd tumsā. Aiz tā ir pakāpiens. Un virs tā vēl viens.']] },
  shieldstone: { lines: [['', 'Vairogs, iecirsts akmenī bez steigas. Četri burti: W K V A.'], ['', 'Zem tā: SI DEUS PRO NOBIS QUIS CONTRA NOS.'], ['', 'Tu uzliec virsū burtnīcas lapu un berzē ar zīmuļa sānu, līdz tas iznirst no papīra, balts uz pelēka.'], ['you', 'Neviens to nav redzējis. Neviens te nav stāvējis. Simtiem gadu.']] },
  annaEyes: { lines: [['', 'Uz mirkli istabā ir sega un krūze, un meitene ar pierautiem ceļiem, viņas roka uz ļoti liela suņa kakla. Viņa tur pirkstu pie lūpām.']] },
  letter: { lines: [
    ['', 'Lente, kas kādreiz bija sarkana, apsieta ap salocītu lapu. Senā vācu valodā. {f1} to vēlāk lasa, lēnām, ar vārdnīcu un vecmāmiņas palīdzību. Tur teikts:'],
    ['anna', 'Mēs salikām savas labākās lietas lādē, lai karavīri tās nedabū. Manu zirdziņu, un Klausa karoti, un Dortes lentes māsu, un tās trīs monētas.'],
    ['anna', 'Tā ir zem rietumu zāles, aiz durvīm pie lielās krāsns. Es pateicu Nero, lai paliek pie tās, līdz mēs atnāksim. Viņš ir labs suns. Viņš paliek.'],
    ['anna', 'Tad viņi visi gāja uz rietumu zāli, bet es biju šeit augšā, jo mani sodīja par zvaigzni.'],
    ['anna', 'Es to dzirdēju. Es par to nerakstīšu.'],
    ['anna', 'Tagad es eju ar dzirnavnieka ļaudīm uz upi. Es viņu saucu un saucu. Viņš neatstāj lādi. Neviens viņam nav teicis, ka drīkst.'],
    ['anna', 'Ja tu to atrodi, lūdzu, pasaki viņam.'],
  ] },
  letterAfter: { lines: [['f2', 'Tātad tie nav dārgumi.'], ['f1', 'Tas ir suns, kam pateica palikt.'], ['you', 'Četrsimt gadu.'], ['f1', 'Neviens nezina, kur bija krāsns. No rietumu zāles palikušas tikai bedres. Bet grāfi lika uzzīmēt visu pili, pirms ierīkoja parku. Tas būs muzejā.']] },
  yard: { lines: [['f1', 'Tur ir viena uzraudze un trīs istabas. Grāfam apaļajā tornī bija kabinets. Papīri būs tur.'], ['f2', 'Bērni tikai pieaugušo pavadībā. Tā rakstīts uz durvīm.'], ['you', 'Tātad jāiet tā, lai neredz.'], ['f2', 'Ja neizdodas, nāc un pasaki man, es iešu iekšā un prasīšu, kur ir tualete. Ļoti, ļoti ilgi.']] },
  distract: { lines: [['f2', 'Gribi, lai eju ar to tualeti?']], choices: [{ id: 'yes', text: 'Ej ar tualeti.', then: [['f2', 'Lūk, līdz kam nonācis Ivans Bargais.']] }, { id: 'no', text: 'Vēl ne.' }] },
  spoon: { lines: [['', 'Karote no izrakuma, jau vitrīnā, uz zaļas drānas gabaliņa. Uz kartītes rakstīts: Sudrabs, C v S, 1770. Atrasta šonedēļ.'], ['', 'Tā ir nospodrināta. Dubļaina tā bija labāka.']] },
  portrait: { lines: [['', 'Grāfs Karls Eberhards fon Zīverss. Uz kartītes rakstīts: Majors. Cēsu pili nopirka 1777. gadā. Viņa rakstāmgalds apskatāms torņa kabinetā, iepriekš piesakoties. Slēdzene ir oriģināla un atverama ar gadskaitli.'], ['you', 'Ne jau 1777. Tad viņš dabūja pili. Kādu gadu cilvēks liek uz savām karotēm?']] },
  deskNo: { lines: [['', 'Slēdzene noklikšķ, padomā un paliek ciet.']] },
  desk: { lines: [['', 'Četri mazi misiņa ritenīši apgriežas. Vidējā atvilktne ar nopūtu atveras.'], ['', 'Rēķini. Sēklas. Vēstule par govi. Un apakšā, salocīts astoņās daļās: VECĀ PILS AR TĀS PAGRABIEM, KĀ ATRASTA.']] },
  match: { lines: [['you', 'Sader. Anna uzzīmēja otru pusi, pati to nezinādama. Tā ir rietumu zāle. Tā ir krāsns. Un aiz tās ir durvis, uz leju.'], ['', 'Tu to pārzīmē burtnīcā un noliec grāfa plānu tieši tā, kā bija, ar visu govi.']] },
  away: { lines: [['f2', 'Tagad es par tualetēm zinu visu. Tās ierīkoja 1961. gadā.'], ['f1', 'Vai atradi?'], ['you', 'Rītnakt. Tam jānotiek rīt. Pēc tam jau skola.']] },
  night: { lines: [
    ['f1', 'Nevienam tas nav jādara.'],
    ['f2', 'Zinu. Bet es te esmu. Lūdzu to atcerēties.'],
    ['f1', 'Tā ir tā pils puse, {you.v}. Kur viņi visi… Vēra teica, ka tur mēs nespēlējamies.'],
    ['you', 'Mēs nespēlējamies. Anna lūdza, lai viņam pasaka.'],
  ] },
  stove: { lines: [['you', 'Tur. Krāsns, liela kā kūts. Un aiz tās arka rietumu sienā, ar durvīm.'], ['f1', 'Tagad tur ir tikai akmeņu kaudze.']] },
  stones: { lines: [['', 'Pēdējais akmens aizripo. Caurums izelpo aukstumu, un sveces liesma noliecas.'], ['f2', 'Es netieku cauri. Es mēģināju. Goda vārds, mēģināju.'], ['f1', 'Mēs būsim tepat. Mēs nekur neiesim. Sauc, un mēs… sauksim pretī.']] },
  candle: { lines: [['', 'Dzega ar biezu putekļu kārtu. Putekļos tīrs, apaļš nospiedums svečtura lielumā.'], ['you', 'Tātad viņš tiešām to paņēma. Un neteica ne vārda.']] },
  serpent: { lines: [['', 'Kalts akmens no kādas durvju ailas: čūska ar pīles galvu. Izskatās, ka tai par to ir kauns.'], ['you', 'Tas ir otrs {f1.g} vecmāmiņas stāsts. Čūska ar pīles galvu. Tas ir kalums. Tas vienmēr bija tikai kalums.']] },
  gold: { lines: [['', 'Īsts zelts. Monētas, izbirušas pa grīdu kā graudi. Vienas iztrūkumu neviens nepamanītu.']], choices: [{ id: 'take', text: 'Paņemt vienu.', then: [['', 'Rūkoņa sākas tik zemu, ka vispirms to jūt kājas.']] }, { id: 'leave', text: 'Lai paliek.' }] },
  goldBack: { lines: [['', 'Tu noliec monētu tieši tur, kur tā bija. Rūkoņa kļūst zemāka, vēl zemāka un apklust.']] },
  hound: { lines: [['', 'Tas sēž uz lādes. Tik lielu suņu nemaz nav, un tas ir melnāks par tumsu aiz tā.'], ['', 'Tas tā sēž, ļoti taisni, jau četrsimt septiņus gadus.']] },
  calmLit: { lines: [['', 'Suns saraujas no liesmas un parāda tev visus savus zobus. Gaisma tam ir par spilgtu.']] },
  calmGold: { lines: [['', 'Tas neskatās uz žetonu. Tas skatās uz kabatu, kurā ir zelts.']] },
  calm: { lines: [
    ['', 'Tu pasniedz žetonu uz atvērtas plaukstas, kā zirgam. Roka gandrīz nemaz netrīc.'],
    ['', 'Silta elpa. Tas ilgi ošņā svinu. Ieskrāpēto suni. Vietu, kuru kādreiz berzēja mazs īkšķis.'],
    ['you', 'Nero.'],
    ['', 'Viena auss pakustas.'],
    ['you', 'Anna tika prom. Ar viņu viss bija labi. Viņa tevi sauca.'],
    ['you', 'Viņa saka, tagad tu drīksti iet.'],
    ['', 'Suns izelpo, it kā būtu elpu turējis visu šo laiku. Tas nokāpj no lādes, stīvi, pakaļkājas pēdējās. Apguļas un noliek galvu uz ķepām.'],
  ] },
  chest: { lines: [['', 'Atslēgas cauruma nav. Vākā iegriezti vārdi bērna burtiem, un tos tu jau vari uzminēt: VIENU LIETU IEKŠĀ, TAD SKATIES.'], ['', 'Tā grib kaut ko tavu. Kaut ko, ko tev būtu žēl.']], choices: [
    { id: 'best', text: 'Atstāt savu labāko atradumu: {best}.' }, { id: 'token', text: 'Atstāt žetonu ar suni.' }, { id: 'star', text: 'Atstāt zelta zvaigzni.' }, { id: 'coins', text: 'Atstāt visu kastīti ar monētām.' }] },
  chestOpen: { lines: [
    ['', 'Tu to noliec uz vāka. Iekšā kaut kas noklakšķ, kā ar mēli.'],
    ['', 'Koka zirdziņš ar trim kājām. Karote ar burtu K. Puse no sarkanas lentes. Trīs mazas monētas, kādas dod par izskriešanu līdz veikalam.'],
    ['', 'Nekāda zelta. Zelta tur nekad nebija. Tās bija viņu labākās lietas.'],
    ['', 'Tu apskati katru. Tu neko neņem. Tu noliec savējo pie pārējām un aizver vāku.'],
    ['', 'Suns pieceļas. Tas paiet tev garām uz izeju un paskatās atpakaļ pār plecu.'],
  ] },
  exit: { lines: [['', 'Saknes, tad lapas, tad pelēka gaisma, kas nav svece. Tu spied, un kalns tevi palaiž.']] },
  hill: { lines: [['', 'Tas sēž pašā augšā un skatās uz austrumiem. Tas vairs nesēž taisni.'], ['', 'Saules mala parādās pār pilsētu, pār Svētā Jāņa baznīcu, pār mūriem. Suņa acis nemaz nav sarkanas. Tās ir brūnas.'], ['', 'Tas tev pieglaužas, vienu reizi, kā to dara lieli suņi, tā ka tev jāpasper solis.'], ['', 'Tad ir tikai pieplakusi zāle, kas lēnām ceļas augšā.']] },
  friends: { lines: [
    ['f2', 'Tu taču iegāji TAJĀ pusē! Tajā! Mēs PIECAS STUNDAS bļāvām caurumā!'],
    ['f1', 'Vai tu viņam pateici?'],
    ['you', 'Pateicu.'],
    ['f1', 'Un?'],
    ['you', 'Viņš aizgāja.'],
    ['f2', '…Vai zelts bija?'],
    ['you', 'Bija zirdziņš ar trim kājām.'],
    ['', 'Kādu brīdi neviens neko nesaka. Tas ir labs klusums.'],
  ] },
  back: { lines: [
    ['care', 'Tā. Mana laterna pati atnākusi mājās, ko? Un trīs bērni piekārti klāt.'],
    ['you', 'Mēs to aizņēmāmies. Piedodiet.'],
    ['care', 'Jums māli līdz ceļiem, un tādu mālu virs zemes nav.'],
    ['care', 'Pirms septiņiem gadiem, rudenī, tieši tajā naktī apritēja četrsimt gadu. Es biju te iekšā. Un es viņus dzirdēju. Vispirms mūziku. Cilvēki runāja. Kāds bīdīja mēbeles kā pirms viesībām. Nekādu kliedzienu, nekā tāda. Tas bija… draudzīgi.'],
    ['care', 'Un tad suns, apkārt un apkārt, smilkst, lai laiž iekšā. Es piecēlos, atvēru durvis. Neviena nebija. Kopš tā laika es tās uz nakti vairs neaizbultēju.'],
    ['f1', 'Tagad jūs drīkstat aizbultēt.'],
    ['care', '…Drīkstu?'],
    ['care', 'Nu ja. Nu tad jau labi. Skrieniet vien. Nokavēsiet skolu.'],
  ] },
  tell: { lines: [['arch', 'Agri gan tu esi augšā. Vai tas ir par izrakumiem vai par to, kāpēc {you.d} matos ir lapas?'], ['', 'Žetons, kāpnes, vairogs akmenī. Viņa gribētu zināt. Viņa to gribējusi zināt visu mūžu.']], choices: [
    { id: 'all', text: 'Izstāstīt viņai visu.', then: [['', 'Tu izstāsti visu. Kāpnes, vēstuli, suni. Viņa nesmejas. Viņa pieraksta divus vārdus, tad beidz rakstīt un tikai klausās.'], ['arch', 'Suni es atskaitē ielikt nevaru. Un, ja ielikšu kāpnes, viņi atsūtīs vīrus ar urbjiem.'], ['arch', 'Lai paliek. Tas prot palikt. Reiz atnāks kāds, kas to izdarīs, kā nākas.'], ['arch', 'Tātad lūk, kas bija paslēpies. Anna. Paldies.']] },
    { id: 'some', text: 'Pateikt tikai to, ka kāds izdzīvoja.', then: [['you', 'Tie, kas bija paslēpušies. Vienu sauca Anna. Viņa tika prom, uz upi, ar dzirnavnieka ļaudīm.'], ['arch', 'Kā gan tu to vari zināt?'], ['you', 'To es vēl nevaru teikt.'], ['arch', '…Vēl ir labi. Šajā darbā vēl ir ļoti labi.']] },
    { id: 'none', text: 'Neko neteikt.', then: [['you', 'Es tikai gribēju novēlēt veiksmi. Ar auklu.'], ['arch', 'Paldies. Tā ir laba aukla.'], ['', 'Tie nav meli. Tas ir tikai kaut kas, ko zina trīs cilvēki, un tagad tā būs vienmēr.']] }] },
  tellEnd: { lines: [['f2', 'Kurš ātrāk! Pēdējais skolā ir Ivans Bargais.'], ['f1', 'Nākamvasar tajā pašā laikā?'], ['you', 'Nākamvasar tajā pašā laikā.']] },
  news: { lines: [
    ['rest', 'Uzmanīgi, kabelis. Jūs uzraksta dēļ? Jūs un puse Latvijas avīžu.'],
    ['rest', 'Tur iekšā ir vītņu kāpnes, kurām gadsimtiem neviens nav ticis klāt. Mēs iztīrījām eju, un lūk. Vairogs, iniciāļi, rinda latīniski. Neviens neko nenojauta.'],
    ['you', 'Neviens?'],
    ['rest', 'Nu, tas jau ir dīvainākais. Burtos ir zīmuļa putekļi. It kā kāds reiz būtu tos pārkopējis uz papīra.'],
    ['rest', 'Kāpiet augšā, ja gribat. Izskatās, ka jums bijis garš ceļš.'],
  ] },
  again: { lines: [['', 'W K V A. Ja Dievs ir par mums, kas būs pret mums.'], ['', 'Kādreiz, lai to aizsniegtu, bija jāstiepjas.'], ['', 'Zemu, pie pakāpiena, kur neviens nav skatījies, jo tur jābūt kādus divpadsmit gadus vecam, ir vēl četras zīmes. Tu atceries naglu. Tu atceries, kā {f2} turēja sveci un žēlojās.'], ['', 'Trīs iniciāļi. Un suns, kas sēž ļoti taisni.']] },
  last: { lines: [['', 'Pie vecā izrakuma ir suns. Melns, liels, diezgan vecs. Bez siksnas. Tas guļ saulē, it kā tam vairs nekur nebūtu jābūt.'], ['', 'Tas paceļ galvu un paskatās uz tevi. Brūnas acis. Aste uzsit pa zāli vienreiz, otrreiz.'], ['', 'Uz akmens tam blakus kāds kaut ko atstājis. Tu zini, kas tas ir, vēl pirms noliecies. Tur ir {left}.'], ['you', 'Labs suns.']] },
  caught: { lines: [['care', 'Laukā! Laukā, laukā, laukā! Šis ir kultūras piemineklis, nevis rotaļu laukums!'], ['', 'Tevi aiz auss aizved līdz vārtiem. Paiet labs brīdis, līdz tu tiec atpakaļ.']] },
  caughtAtt: { lines: [['att', 'Un kur ir tavi pieaugušie? Nav? Tad muzejs tev ir slēgts, jaunais cilvēk.'], ['', 'Tevi pavada līdz durvīm. Lietus nav kļuvis labāks.']] },
  scared: { lines: [['', 'Tu neatceries, kurā brīdī sāki skriet. Tu esi laukā, svaigā gaisā, ar rokām uz ceļiem. Viss atrastais vēl ir kabatā.']] },
};

export const CHAT: Record<string, readonly Line[]> = {
  1: [['f2', 'Ja atradīsim zeltu, es pirkšu motociklu.'], ['f1', 'Saka, ka 1971. gadā ekskavators izbraucis cauri podam ar sudrabu. Gandrīz tūkstoš monētu. Vecmāmiņa saka, visu tā arī neatrada.'], ['f2', 'Turi [Q] un samiedz acis. Ar samiegtām labāk strādā.']],
  2: [['f1', 'Turies pie gaismas, tad nav tik traki.'], ['f2', 'Es neturos pie tavas piedurknes. Es pārbaudu audumu.'], ['f1', 'Divdesmitajos gados viens puika teica, ka tur lejā redzējis čūsku ar pīles galvu. Viņš iznāca Svētā Jāņa baznīcā, pašā sprediķa vidū.']],
  3: [['f2', 'Viss mierīgi. Nav ko ziņot. Lūdzu, ātrāk.'], ['f1', 'Ja viņa kāpnes uzzīmēja, tad viņa pa tām gāja.']],
  4: [['f1', 'Grāfa galds. Grāfa plāns. Iekšā un ārā.'], ['f2', 'Pilna kaujas gatavība. Tualete. Tikai pasaki.']],
  5: [['f1', 'Es mammai teicu, ka esmu pie {f2.g}.'], ['f2', 'Es mammai teicu, ka esmu pie {f1.g}.']],
  6: [['f2', 'Es matemātikā aizmigšu.'], ['f1', 'Nero. Labs vārds sunim.']],
};

export const PROMPT: Record<string, string> = {
  talk: 'Runāt', token: 'Pacelt', lantern: 'Paņemt laternu', star: 'Izvilkt akmeni', pin: 'Apskatīt dzelzs tapu', channel: 'Ieskatīties caurumā', listen: 'Klausīties', stone: 'Pamēģināt šo akmeni',
  hatchDown: 'Kāpt lejā cietumā', hatchUp: 'Kāpt laukā', tally: 'Apskatīt švīkas', rubble: 'Novākt akmeņus', knock: 'Pieklauvēt', shieldstone: 'Apskatīt kalumu', letter: 'Pacelt lenti',
  spoon: 'Ieskatīties vitrīnā', portrait: 'Apskatīt portretu', desk: 'Atvērt rakstāmgaldu', stones: 'Novākt akmeņus', enter: 'Izspraukties cauri spraugai', candle: 'Apskatīt dzegu', serpent: 'Apskatīt kalumu',
  gold: 'Apskatīt zeltu', goldBack: 'Nolikt monētu atpakaļ', calm: 'Pasniegt žetonu', chest: 'Apskatīt lādi', exit: 'Spraukties cauri saknēm', find: 'Pacelt', again: 'Pieskarties akmenim', dog: 'Apsēsties sunim blakus', caveShut: 'Ieskatīties alā',
};
export const THOUGHT: Record<string, string> = {
  dark: 'Par tumšu. Palīdzētu laterna. ([F])', noLantern: 'Tur ir tumšs kā maisā. Bez gaismas neiešu.', courage: 'Kļūst bail. Ej pie gaismas vai pie draugiem.', edge: 'Mājas ir tajā pusē. Vēl ne.',
  crouch: 'Ļoti zems. Vispirms pietupies. ([C])', caveShut: 'Saknes un dzelzs režģis. No turienes nāk auksts gaiss. Ož pēc māla.', seen: 'Kāds kaut ko pamanīja!', chapter3: 'Zīmējums kabatā, māli uz ceļiem.', gold: 'Kabata šķiet ļoti smaga.', saved: 'Saglabāts', keep: 'Šodien muzejs tev ir ciet. Mēģini vēlreiz, klusāk.',
};

export const FINDS: Record<string, readonly [string, string]> = {
  schilling: ['Rīgas šiliņš', 'Plāns kā lapa. Var aizpūst.'], ferding: ['Sudraba ferdings', 'Vecāks par sprādzienu. {f1} saka, lai netīra.'], kopek: ['Trīs kapeikas, 1961', 'Limonādes automātam. Kas atrod, tam pieder.'],
  button: ['Zaldāta poga', 'Misiņš. Kāds zaldāts mājās gāja ar vaļēju mēteli.'], shard: ['Zaļi glazēta lauska', 'Gabaliņš no krāsns, saka Vēra. Ar gabaliņu no sejas.'], ore: ['Zviedru ēre', 'Liela kā cepums. Kabatām kaitīga.'],
  bead: ['Zila stikla pērlīte', 'Kāds to ilgi meklēja.'], ball: ['Musketes lode', 'Izkausēts logu svins. To man pateica {f1}. {f1} zina visu.'], nail: ['Kalta nagla', 'Četrkantīga. Katra citāda.'],
  key: ['Maza atslēdziņa', 'Durvīm par mazu. Varbūt dienasgrāmatai.'], marble: ['Māla lodīte', 'Tātad arī viņi te spēlējās.'], solidus: ['Polijas solids', 'Karalis ar nodilušu degunu.'],
  bone: ['Kaula kauliņš', 'Vienmēr uzkrīt divi. Kāds šmaucās.'], thimble: ['Uzpirkstenis', 'Der manam mazajam pirkstiņam.'], pfennig: ['Feniņš', 'No aizpagājušā kara.'], horseshoe: ['Ponija pakavs', 'Nes laimi. Kastītē nelien.'],
  buckle: ['Jostas sprādze', 'Rakstīts W. Strick? Vai vienkārši skrāpējumi.'], whistle: ['Kaula svilpe', 'Vēl darbojas. Naktī nepūst.'], tile: ['Dakstiņš ar ķepas nospiedumu', 'Pa to gājis suns, kamēr tas bija mitrs. Liels suns.'], seal: ['Sarkana vaska pika', 'Puse lauvas.'],
};

export const UI = {
  title: 'Cēsu Melnais suns', tag: 'Cēsu pils, 1984. gada augusts. Tev ir divpadsmit gadu, un līdz tumsai pils ir tava.',
  begin: 'Jauna spēle', resume: 'Turpināt', free: 'Brīva pastaiga', settings: 'Iestatījumi', credits: 'Par spēli', back: 'Atpakaļ', start: 'Sākt',
  you: 'Tavs vārds', f1: 'Kurš no draugiem zina visas teikas', f2: 'Kurš no draugiem ir drosmīgs dienas gaismā', best: 'Labākais, ko tu bērnībā atradi', bestDefault: 'zaļa stikla lodīte', youDefault: 'Robin', f1Default: 'Ilze', f2Default: 'Andris', nobody: 'Tu',
  overwrite: 'Tas aizstās tavu saglabāto spēli.',
  matchbox: 'Sērkociņu kastīte', now: 'Tagad', nothing: 'Vēl nekā.', hintAsk: 'Netieku tālāk, vajag padomu',
  duel: 'Atsit nūju tajā pusē, no kuras tā nāk: A no kreisās, W no augšas, D no labās', duelSkip: 'X izlaiž cīņu', lock: 'W un S griež ritenīti, A un D maina ritenīti, E atver', match: 'A un D groza mūsu zīmējumu. E, kad sader.', closeKey: 'X, lai aizietu', fits: 'Vēl ne. Biezās sienas nesakrīt.',
  tabs: ['Dienasgrāmata', 'Karte', 'Skices', 'Kastīte'], bookKeys: '1 līdz 4 šķir lapas, H dod padomu, Tab aizver', mapKeys: 'Tab aizver', pin: 'Ko tu atceries par šo vietu?', pinPlace: 'Te siena bija zemāka, un mēs kāpām tai pāri', pinIt: 'Piespraust', cancel: 'Atcelt', copy: 'Kopēt manas atmiņas', copied: 'Nokopēts', outside: 'ārā',
  keys: [['W S, ↑ ↓', 'Iet uz priekšu un atpakaļ'], ['A D, ← →', 'Griezties pa kreisi un pa labi'], ['Z X', 'Solis sānis'], ['T G', 'Skatīties augšup un lejup'], ['Pele', 'Skatīties apkārt'], ['E', 'Runāt, ņemt, lietot'], ['Q (turēt)', 'Bruņinieku acis: redzēt, kā bija'], ['F', 'Laterna: iedegt vai aizsegt'], ['C', 'Pietupties'], ['Shift, atstarpe', 'Skriet, lēkt'], ['Tab', 'Burtnīca, karte un padomi'], ['N', 'Piespraust šai vietai īstu atmiņu'], ['Esc', 'Pauze']],
  freeKeys: 'V lidot (E augšup, Z lejup) · 1 līdz 9, 0 pārlēkt uz vietu · Tab karte · N piespraust atmiņu · Esc izvēlne', freeNote: 'Staigā pa visu pili. Nekas nav slēgts, un neviens tevi neķer. Ar N jebkur vari piespraust atmiņu.', pause: 'Pauze', goOn: 'Turpināt', toTitle: 'Uz sākumu', nothingFound: 'Tukša. Ož pēc sērkociņiem.', loading: 'Būvējam pili…',
  set: { lang: 'Valoda', text: 'Teksta lielums', small: 'Mazs', medium: 'Vidējs', large: 'Liels', volume: 'Skaņa', music: 'Mūzika', captions: 'Svarīgas skaņas aprakstīt vārdiem', calm: 'Mazāk galvas kustību', bright: 'Gaišāka tumsa', skip: 'Vienmēr izlaist nūju cīņas', speed: 'Griešanās un peles ātrums', quality: 'Asāks attēls (vajag ātrāku datoru)', strafe: 'A un D sper soli sānis, nevis griež' },
  endStats: 'Atrastās mazās lietas: {n} no {m}.', again: 'Katrās beigās uz akmens paliek kas cits.',
  next: 'E', end: 'Beigas', thanks: 'Visiem, kas tur jebkad meklējuši dārgumus un gājuši mājās ar dubļainiem ceļiem.',
  touch: {
    walk: 'Velc ar īkšķi šeit, lai ietu', look: 'Velc šeit, lai skatītos apkārt',
    home: 'Lai spēlētu pa visu ekrānu, pieskaries „Kopīgot”, tad „Pievienot sākuma ekrānam” un sāc spēli no turienes.',
    eyes: 'Acis', lamp: 'Laterna', crouch: 'Tupus', jump: 'Lēkt', up: 'Augšup', down: 'Lejup', fly: 'Lidot', book: 'Burtnīca', pause: 'Pauze', close: 'Aizvērt', skip: 'Izlaist', leave: 'Aiziet', open: 'Atvērt', fits: 'Sader', pin: 'Piespraust te atmiņu',
    duel: 'Pieskaries tai pusei, no kuras nāk nūja: pa kreisi, augšā vai pa labi', lock: 'Pieskaries virs skaitļa vai zem tā, lai grieztu ritenīti', match: 'Velc ar pirkstu un groz mūsu zīmējumu, līdz tas sader',
    keys: [['Kreisais īkšķis', 'Iet. Pavelc tālāk, lai skrietu'], ['Labais īkšķis', 'Skatīties apkārt'], ['Pieskāriens', 'Runāt, ņemt, lietot to, kas priekšā'], ['Acis', 'Bruņinieku acis: turi vai pieskaries, lai paliek vaļā'], ['Laterna', 'Iedegt vai aizsegt'], ['Burtnīca', 'Uzdevums, karte un padomi']],
    free: 'Staigā pa visu pili. Nekas nav slēgts, un neviens tevi neķer. Pauzes izvēlnē vari pārcelties uz kādu vietu vai piespraust atmiņu tur, kur stāvi.',
  },
  north: 'Z', metres: 'm',
};
export const CAPTIONS: Record<string, string> = { howl: 'Dziļi lejā gaudo suns', growl: 'Dziļa rūkoņa', breath: 'Elpo kaut kas liels', whine: 'Smilkst suns', boom: 'Siena nodun kā bungas', train: 'Tālumā vilciens', bell: 'Svētā Jāņa baznīcas zvans' };
export const LEFT: Record<string, string> = { token: 'svina žetons ar suni', star: 'zelta zvaigzne', coins: 'sērkociņu kastīte ar vecām monētām' };
export const SKETCH: Record<string, string> = { token: 'Žetons. Svins, ļoti smags.', sky: 'Mestra griesti. Vienas zvaigznes trūkst.', stone: 'Puse no zīmējuma, kas bija aiz devītā akmens.', eyes: 'Kas bija kāpņu lejā.', shieldstone: 'Nospiedums. Dienvidu tornis, kāpnes, par kurām neviens nezina.', match: 'Grāfa plāns, pārzīmēts. Krāsns un aiz tās durvis.', chest: 'Tam ir trīs kājas. Tas bija labākais, kas Annai bija.' };
export const PLACE: Record<string, string> = {
  'East gate': 'Austrumu vārti', Bridge: 'Tilts', Courtyard: 'Pils pagalms', 'Great hall': 'Lielā zāle', 'Under the North Tower': 'Zem Ziemeļu torņa', 'Riekstu kalns': 'Riekstu kalns', 'Ruined west tower': 'Sagruvušais rietumu tornis', 'New Castle yard': 'Jaunās pils pagalms', Moat: 'Grāvis', 'Master’s Chamber': 'Mestra istaba',
  'Great hall, east wing': 'Lielā zāle, austrumu korpuss', Chapel: 'Kapela', 'South wing': 'Dienvidu korpuss', 'West wing cellars': 'Rietumu korpusa pagrabi', 'Gate passage': 'Vārtu eja', 'South bailey': 'Dienvidu priekšpils', 'Castle park': 'Pils parks',
  'West Tower': 'Rietumu tornis', 'South Tower': 'Dienvidu tornis', 'North Tower': 'Ziemeļu tornis', 'Ruined tower': 'Sagruvušais tornis', 'Lademacher Tower': 'Lademahera tornis', 'New Castle': 'Jaunā pils', 'New Castle, museum': 'Jaunā pils, muzejs',
  'West Tower, cellar': 'Rietumu tornis, pagrabs', 'West Tower, ground floor': 'Rietumu tornis, pirmais stāvs', 'West Tower, Master’s Chamber': 'Rietumu tornis, Mestra istaba', 'West Tower, stair': 'Rietumu tornis, kāpnes', 'West Tower, third floor': 'Rietumu tornis, trešais stāvs', 'West Tower, attic': 'Rietumu tornis, bēniņi', 'South Tower, prison': 'Dienvidu tornis, cietums', 'South Tower, top room': 'Dienvidu tornis, augšējā istaba',
};
export const CREDITS = [
  'Pils, 1577. gada aplenkums, 1984. gada karote, klausīšanās caurums un 2020. gadā atrastais uzraksts ir īsti. Īsta ir arī teika par melno suni un stāsts par čūsku ar pīles galvu. Anna, Nero, vēstule, zvaigzne, eja un visi, ko tu satiec, ir izdomāti.',
  '1577. gada septembrī pilī gāja bojā ap trīssimt cilvēku. Šis stāsts ir stāstīts ar cieņu pret viņiem.',
  'Izvietojums izmērīts pēc pils plāna, autors CesisCastle, Wikimedia Commons, CC BY-SA 4.0. Kalns, dīķis, baznīca un pilsēta © OpenStreetMap dalībnieki, ODbL.',
  'Vēsture: Vikipēdija (angļu un latviešu), medievalheritage.eu, ambermarks.com, Cēsīm 810 un Z. Apalas un I. Dirveika raksti par Cēsu pili.',
  'Akmens, zeme, koks, audums un debesis: skenējumi un fotogrāfijas no Poly Haven, CC0. Koki audzēti ar ez-tree, autors Daniel Greenheck, MIT licence.',
  'Ilzes un Andra gaita un skrējiens: īsta cilvēka kustību ieraksti no datu kopas 100STYLE (Ian Mason, Sebastian Starke, Taku Komura), CC BY 4.0 (zenodo.org/records/8127870), vidējoti un pielāgoti viņiem. Tas, kā viņi stāv, skatās un mirkšķina: Humanoit, © 2026 Avetis Zakharyan and Humanoit contributors, MIT licence.',
  'Cilvēki veidoti ar Humanoit. The Black Dog of Cēsis uses Unreal® Engine. Unreal® is a trademark or registered trademark of Epic Games, Inc. in the United States of America and elsewhere. Unreal® Engine, Copyright 1998 – 2026, Epic Games, Inc. All rights reserved.',
];
export const LABELS: Record<string, [string, string, string]> = {
  count: ['Grāfs Karls Eberhards fon Zīverss', 'J. G. Vendlers, 1779. Audekls, eļļa', 'Majors. Cēsu pili nopirka 1777. gadā.'],
  young: ['Grāfs jaunībā', 'Nezināms mākslinieks, bez datējuma. Audekls, eļļa', 'Ar medību šauteni un suni, kura vārdu neviens nav pierakstījis.'],
  hound: ['Melnais suns', 'Nezināms mākslinieks. Audekls, eļļa', 'Otrā pusē rakstīts: „Nāk, kad pats grib.”'],
  s1: ['Grāfa pārvaldnieks', 'J. G. Vendlers, 1781. Audekls, eļļa', 'Veda muižas grāmatas un pierakstīja katru sveci.'],
  s2: ['Dāma zilā atlasā', 'Nezināms gleznotājs, ap 1840. Audekls, eļļa', 'Vārds nav zināms. Pērles pozēšanai aizņemtas.'],
  s3: ['Lauku mācītājs', 'H. Treibergs, 1768. Audekls, eļļa', 'Vāca senos nostāstus par pili un tās melno suni.'],
  s4: ['Jaunās pils saimniecības vadītāja', 'M. Ozolkalne, 1852. Audekls, eļļa', 'Četrdesmit gadus nēsāja visas atslēgas, izņemot vienu.'],
  castle: ['Vecā pils saulrietā', 'H. Treibergs, 1793. Audekls, eļļa', 'Gleznotājs torņiem uzlika jaunus jumtus. Īstenībā to nebija.'],
  winter: ['Ziema pie pils', 'P. Sudmalis, 1868. Audekls, eļļa', 'Pilsētnieki ar ragavām šķērso ledu.'],
  winter2: ['Ziema pie pils', 'Krāsu spiedums pēc P. Sudmaļa gleznas, 1901', 'Pati glezna karājas zaļajā istabā.'],
  still: ['Maize, citrons un svece', 'Nezināms gleznotājs, 18. gs. Audekls, eļļa', 'Svece tikko nodzisusi.'],
  sea: ['Kuģi pie Rīgas', 'A. Lindvarts, 1825. Audekls, eļļa', 'Tirdzniecības kuģi gaida vēju.'],
  sea2: ['Kuģi pie Rīgas', 'A. Lindvarta skolnieka kopija, ap 1830', 'Pirmā karājas šajā pašā istabā. Vai atšķirsi?'],
  mill: ['Vējdzirnavas krēslā', 'M. Ozolkalne, 1860. Audekls, eļļa', 'Dzirnavnieks vēl neguļ.'],
  wood: ['Briedis pie meža strauta', 'P. Sudmalis, 1874. Audekls, eļļa', 'Gleznots Gaujas krastu mežos.'],
  river: ['Plostnieki uz Gaujas', 'P. Sudmalis, 1871. Audekls, eļļa', 'Aiz viņiem sarkanās smilšakmens klintis.'],
  plan: ['Vendenes pils un pilsēta', 'Ap 1575. gada manierē. Gravīra, izkrāsota ar roku', 'Vendene ir senais vāciskais Cēsu nosaukums.'],
  livonia: ['Livonijas karte', 'Ap 1575. gada manierē. Gravīra, izkrāsota ar roku', 'Sameklē Wenden: tās ir Cēsis.'],
};
