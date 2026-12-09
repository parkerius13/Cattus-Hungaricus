// Each guide points to existing bilingual sentence records. The answer selects one of its two examples.
const LESSON_GUIDES = [
  {"lessons": ["plural-0", "core-0", "core-8"], "pair": ["Rana natat", "Ranae natant"], "scene": "A vízparton előbb egy békát látsz, majd többet. Olvasd el, hogyan változik az állat neve és az ige együtt.", "question": "Melyik mondat ír le több úszó állatot?", "answer": 1},
  {"lessons": ["plural-1", "core-9", "verbs-1", "core-5"], "pair": ["Rosa bona est", "Rosae pulchrae sunt"], "scene": "A kertben egy rózsát, majd több rózsát jellemeznek. Keresd meg mindkét mondatban a létigét.", "question": "Melyik mondatban áll többes számban a létige?", "answer": 1},
  {"lessons": ["accusative-0", "core-1", "accusative-2"], "pair": ["Regina litteram legit", "Regina litteras scribit"], "scene": "A királynő asztalán levelek vannak. A tárgy alakjából az is kiderül, egyetlen levélről van-e szó.", "question": "Melyik mondat tárgya egyetlen levél?", "answer": 0},
  {"lessons": ["accusative-1"], "pair": ["Regina litteram mittit", "Regina litterās mittit"], "scene": "Két küldemény indul az udvarból. Csak a tárgy végződése árulja el, melyikben van több levél.", "question": "Melyik mondatban küld a királynő több levelet?", "answer": 1},
  {"lessons": ["verbs-0", "core-4"], "pair": ["Agricola terram amat", "Nautae patriam amant"], "scene": "A földműves a földjéről, a hajósok a hazájukról beszélnek. Hasonlítsd össze az amat és az amant alakot.", "question": "Melyik mondatban van több cselekvő?", "answer": 1},
  {"lessons": ["verbs-2"], "pair": ["Puella bona est", "Portae magnae sunt"], "scene": "Egy lányt és több kaput jellemeznek. Nézd meg, hogyan igazodik a tulajdonságot jelölő szó a főnévhez.", "question": "Melyik mondatban jellemez több dolgot a melléknév?", "answer": 1},
  {"lessons": ["verbs-3"], "pair": ["Poeta, patriam lauda!", "Poeta bonus fabulam narrat."], "scene": "Az egyik beszélő a költőhöz fordul, a másik egy költőről mesél. Figyeld meg az igealakokat is.", "question": "Melyik mondat szól közvetlenül a költőhöz?", "answer": 0},
  {"lessons": ["genitive-0"], "pair": ["Littera reginae", "Reginae litteram dō"], "scene": "Egy levél gazdáját és egy levél címzettjét keresed. Ugyanaz a reginae két külön szerepet kaphat.", "question": "Melyik kifejezésből derül ki, hogy kié a levél?", "answer": 0},
  {"lessons": ["dative-0"], "pair": ["Regina feminae litteram mittit", "Femina reginae pecuniam dat"], "scene": "Két küldemény jár kézről kézre. Keresd meg, melyik szereplő a küldő és melyik a címzett.", "question": "Melyik mondatban a királynő kap valamit?", "answer": 1},
  {"lessons": ["dative-1", "dative-2"], "pair": ["Regina feminae litteram mittit", "Litterās fēminīs mittimus"], "scene": "Az első levelet egy nőnek címezik, a második küldeménynek több címzettje van. Figyeld meg a femina alakját.", "question": "Melyik mondatban kap több nő levelet?", "answer": 1},
  {"lessons": ["ablative-0", "core-6"], "pair": ["Femina in villa ambulat", "Regina ex provincia venit"], "scene": "Az egyik szereplőt egy helyszínen látjuk, a másik megérkezik valahonnan. Figyeld az elöljárót.", "question": "Melyik mondat nevezi meg, honnan érkezik valaki?", "answer": 1},
  {"lessons": ["firstDeclension-0", "firstDeclension-1"], "pair": ["Regina litteram mittit", "Reginae litterās scrībunt"], "scene": "Az udvari levelezésben a küldők és a levelek száma is változik. Keresd meg a tárgy végződését.", "question": "Melyik mondatban többes számú az alany és a tárgy is?", "answer": 1},
  {"lessons": ["firstDeclension-2", "firstDeclension-3"], "pair": ["Magistra fīliae litteram dat", "Magistra puellam laudat"], "scene": "A tanárnő az egyik lánynak átad valamit, a másikat megdicséri. A lány szerepét a végződéséből olvasd ki.", "question": "Melyik mondatban címzett a lány?", "answer": 0},
  {"lessons": ["secondDeclension-0", "secondDeclension-1"], "pair": ["Dominus litteram mittit", "Dominō litteram dō"], "scene": "Egy levél elindul, egy másik gazdát cserél. Az úr először küldő, aztán címzett.", "question": "Melyik mondatban kap levelet az úr?", "answer": 1},
  {"lessons": ["secondDeclension-2", "secondDeclension-3", "core-2"], "pair": ["Dominus puerum laudat", "Puer amicum videt"], "scene": "Ugyanaz a fiú az egyik jelenetben a dicséretet kapja, a másikban ő vesz észre valakit.", "question": "Melyik mondatban a fiú a cselekvő?", "answer": 1},
  {"lessons": ["thirdDeclension-0", "thirdDeclension-1"], "pair": ["Rex puellas audit", "Provincia auxilium regis petit"], "scene": "A király meghallgat valakit, a tartomány pedig segítséget kér. Keresd meg, mikor jelöl a rex szava birtokost.", "question": "Melyik mondat árulja el, kinek a segítségét kérik?", "answer": 1},
  {"lessons": ["thirdDeclension-2", "thirdDeclension-3", "thirdDeclension-4", "core-3"], "pair": ["Miles urbem spectat", "Rex in urbe est"], "scene": "A várost egyszer nézi valaki, egyszer ott tartózkodik. Az urb- tő mindkét alakban látszik.", "question": "Melyik mondatban helyszín a város?", "answer": 1},
  {"lessons": ["fourthDeclension-0", "fourthDeclension-1"], "pair": ["Exercitus auxilium accipit", "Rex exercitum in castra mittit"], "scene": "A hadsereg az egyik jelenetben segítséget kap, a másikban a király rendelkezik róla.", "question": "Melyik mondatban tárgy a hadsereg?", "answer": 1},
  {"lessons": ["fifthDeclension-0", "fifthDeclension-1"], "pair": ["Fides magna est", "Dies fidem servat"], "scene": "Vesd össze a fides és a fidem szerepét. Melyik állít valamit magáról a hűségről?", "question": "Melyik mondatban a hűség az alany?", "answer": 0},
  {"lessons": ["past-0"], "pair": ["Puella amābat", "Puella amāvit"], "scene": "Két elbeszélő ugyanarról az érzésről beszél. Az egyik folyamatként, a másik lezárt eseményként mutatja be.", "question": "Melyik mondatban szemléli az elbeszélő folyamatában a múltbeli cselekvést?", "answer": 0},
  {"lessons": ["future-0", "core-7"], "pair": ["Puella amābat", "Puella amābit"], "scene": "Hallgasd két időpont felől a lány történetét. Az egyik alak visszatekint, a másik előre.", "question": "Melyik mondat irányítja a figyelmet a jövőre?", "answer": 1},
  {"lessons": ["thirdConjugation-0", "thirdConjugation-1", "thirdConjugation-2", "core-11"], "pair": ["Discipuli epistulas legunt", "Epistulae a magistro leguntur"], "scene": "Az iskolában leveleket olvasnak. Keresd a mondat alanyát: ki olvas, és mit olvasnak?", "question": "Melyik mondatban maguk a levelek alkotják a nyelvtani alanyt?", "answer": 1},
  {"lessons": ["aci-0", "aci-1"], "pair": ["Scio reginam venire.", "Scio reginam venisse."], "scene": "A királynő érkezéséről kapsz hírt. Keresd, hogy az érkezés a tudással egy időben vagy korábban történik.", "question": "Melyik mondatban történt már meg az érkezés?", "answer": 1},
  {"lessons": ["aci-2", "exam-1"], "pair": ["Scio reginam venisse.", "Scio reginam venturam esse."], "scene": "A beszélő ugyanannak a személynek az érkezéséről tud. Az infinitivusból döntsd el, várja-e még.", "question": "Melyik mondatban követi az érkezés a tudás időpontját?", "answer": 1},
  {"lessons": ["ablativeAbsolute-0", "ablativeAbsolute-1"], "pair": ["Rege veniente, nuntius litteras mittit", "Litteris acceptis, rex responsum dat"], "scene": "A hírnök és a király levelet vált. A mondat eleje jelzi, hogy két cselekvés egyidejű, vagy az egyik már lezárult.", "question": "Melyik mondatban előzi meg az átvétel a főige cselekvését?", "answer": 1},
  {"lessons": ["ablativeAbsolute-2"], "pair": ["Rege duce, milites flumen transeunt.", "Rege veniente, nuntius litteras mittit"], "scene": "Egy hadjáratban a király lehet vezető és érkező szereplő is. Figyeld meg a rege mellett álló szót.", "question": "Melyik mondatban jelöl vezetői szerepet egy főnév?", "answer": 0},
  {"lessons": ["gerund-0", "gerund-1"], "pair": ["Ad legendum venio", "Scribendo laboramus"], "scene": "A tanulásban más az, amiért odamegyünk, és más az, amivel dolgozunk. Figyeld meg az ad szerepét.", "question": "Melyik mondat nevezi meg az odajövetel célját?", "answer": 0},
  {"lessons": ["gerundive-0", "gerundive-2"], "pair": ["Cupidus urbem videndi sum.", "Cupidus urbis videndae sum."], "scene": "Mindkét beszélő szeretné látni a várost. Nézd meg, melyik változatban követi az igenév a város nemét, számát és esetét.", "question": "Melyik mondatban egyezik az igenév az urbis alakkal?", "answer": 1},
  {"lessons": ["gerundive-1", "periphrastic-0"], "pair": ["Regina litteras scriptura est.", "Litterae scribendae sunt"], "scene": "Készül valaki megírni a leveleket, vagy előírt feladat az írás? A két igenév más jelentést ad az esse mellett.", "question": "Melyik mondat fejez ki kötelezettséget?", "answer": 1},
  {"lessons": ["exam-0"], "pair": ["Puer amicum videt", "Dominus puerum laudat"], "scene": "Két rövid jelenetben azonosítsd a fiút. A szerepét a végződése árulja el.", "question": "Melyik mondatban a fiú kapja a dicséretet?", "answer": 1},
  {"lessons": ["adj1-0"], "pair": ["Puer dona nova portat.", "In horto rosas pulchras video."], "scene": "A fiú ajándékot visz, a kertben rózsák láthatók. Keresd meg, melyik jelző követi egy semlegesnemű tárgy alakját.", "question": "Melyik mondatban egyezik a jelző semlegesnemű többes számú főnévvel?", "answer": 0},
  {"lessons": ["possessives-0"], "pair": ["Pater filio suum stilum ostendit.", "Puer patrem salutat et librum eius legit."], "scene": "Az apa és a fiú íróeszközt és könyvet használ. Döntsd el, a mondat alanya-e a megnevezett tulajdonos.", "question": "Melyik mondatban tartozik a megnevezett tárgy a saját mondatának alanyához?", "answer": 0},
  {"lessons": ["passive-0"], "pair": ["Porta a servis clauditur.", "Epistula stilo scribitur."], "scene": "Egy kaput bezárnak, egy levelet megírnak. A végrehajtót és az eszközt keresd a két mondatban.", "question": "Melyik mondat nevezi meg azokat, akik a cselekvést végzik?", "answer": 0},
  {"lessons": ["adj3-0"], "pair": ["Verba brevia memini.", "Nuntius viam difficilem eligit."], "scene": "Rövid szavak és egy nehéz út szerepelnek a példákban. Nézd meg a két jelző számát és esetét.", "question": "Melyik mondatban többes számú a jelzett tárgy?", "answer": 0},
  {"lessons": ["numbers-0"], "pair": ["Mercator duas rosas vendit.", "Puella tria dona numerat."], "scene": "Ketten számolnak a piacon. A számnévből és a főnévből derítsd ki, ki számol három dolgot.", "question": "Melyik mondatban jelöl a számnév három ajándékot?", "answer": 1},
  {"lessons": ["conj4-0"], "pair": ["Nautae voces audiunt.", "Cras verba tua audiam."], "scene": "A hajósok most hallanak valamit, egy másik beszélő a holnapra gondol. Vizsgáld az audio alakjait.", "question": "Melyik mondatban számít a beszélő későbbi hallásra?", "answer": 1},
  {"lessons": ["personal-0"], "pair": ["Regina mihi librum dat.", "Mercator sibi equum emit."], "scene": "A királyné és a kereskedő más-más személy javára cselekszik. Kire mutat a mihi, és kire a sibi?", "question": "Melyik mondatban szerzi meg az alany saját magának a tárgyat?", "answer": 1},
  {"lessons": ["demonstratives-0"], "pair": ["Hanc viam sequimur.", "Illud templum procul videmus."], "scene": "Út közben egy közeli útra és egy távoli épületre mutatnak. Figyeld a mutató névmásokat.", "question": "Melyik mondat mutat rá távoli dologra?", "answer": 1},
  {"lessons": ["comparative-0", "superlative-0"], "pair": ["Haec via brevior est quam illa.", "Haec via longissima est."], "scene": "Két útleírást olvasol. Keresd meg, hol mondják meg azt is, melyik másik úthoz mérik az utat.", "question": "Melyik mondat hasonlít össze kifejezetten két utat?", "answer": 0},
  {"lessons": ["participles-0"], "pair": ["Puerum in horto legentem video.", "Puer epistulam lectam patri reddit."], "scene": "A fiú az egyik jelenetben éppen olvas, a másikban már túl van az olvasáson. Figyeld, melyik főnévvel egyezik a participium.", "question": "Melyik mondatban van már befejezve a levél olvasása?", "answer": 1},
  {"lessons": ["relatives-0"], "pair": ["Puer, quem vides, filius meus est.", "Puella, cui scribis, in urbe habitat."], "scene": "Egy fiút és egy lányt mellékmondatból azonosítasz. Az egyiküket látod, a másikuknak írsz.", "question": "Melyik mondatban címzett a mellékmondat szereplője?", "answer": 1},
  {"lessons": ["questions-0"], "pair": ["Quem in foro exspectas?", "Cui epistulam mittis?"], "scene": "Bővebb felvilágosítást kérsz egy személyről. Döntsd el, a kérdés tárgyra vagy címzettre vonatkozik.", "question": "Melyik kérdésre válaszolhatnád, hogy „a királynak”?", "answer": 1},
  {"lessons": ["indefinite-0"], "pair": ["Aliquis ad portam stat.", "Nemo litteras legit."], "scene": "A szereplő neve egyik helyen sem hangzik el. Döntsd el, melyik beszélő állítja, hogy valaki mégis jelen van.", "question": "Melyik mondat beszél létező, de meg nem nevezett személyről?", "answer": 0},
  {"lessons": ["verbSystem-0"], "pair": ["Legatus in taberna scribebat.", "Legatus epistulam scripsit."], "scene": "A követ munkáját egyszer írás közben látod, egyszer pedig kész a levele. Vizsgáld a praesens- és a perfectumtövet.", "question": "Melyik mondat mutatja lezártként a levél megírását?", "answer": 1},
  {"lessons": ["irregular-0"], "pair": ["Hodie domi sumus.", "Hic manere volumus."], "scene": "Többen beszélnek arról, hol vannak és hol szeretnének maradni. Keresd meg a szándékot kifejező igét.", "question": "Melyik mondat fejezi ki a beszélők akaratát?", "answer": 1},
  {"lessons": ["irregular-1"], "pair": ["Legati de pace loquuntur.", "Regina in foro locuta est."], "scene": "Az egyik szereplő már elmondta a mondandóját, a többiek most beszélnek. Figyeld meg a loquor alakjait.", "question": "Melyik mondatban beszéltek már korábban?", "answer": 1},
  {"lessons": ["caseUse-0"], "pair": ["Legatus regem consulit.", "Legatus regi consulit."], "scene": "A követ tárgyal a királlyal. Egyetlen esetrag dönti el, hogy tanácsot kér tőle, vagy az érdekében cselekszik.", "question": "Melyik mondatban tesz a követ a király érdekében?", "answer": 1},
  {"lessons": ["caseUse-1"], "pair": ["Legatus Romae habitat.", "Mercator Romam proficiscitur."], "scene": "A Rómáról szóló hírekben az egyik ember ott lakik, a másik oda indul. Nézd meg a helynév alakját.", "question": "Melyik mondat adja meg Rómát úti célként?", "answer": 1},
  {"lessons": ["nci-0"], "pair": ["Legati venisse dicuntur.", "Legati pacem petitum venerunt."], "scene": "Mindkét mondat követek érkezéséhez kapcsolódik. Keresd meg, hol jelzi a főige, hogy mások közlését hallod.", "question": "Melyik mondat jelentése kezdődhet így: „Azt mondják, hogy…”?", "answer": 0},
  {"lessons": ["sequence-0"], "pair": ["Quaero ubi legatus maneat.", "Rex quaesivit ubi legatus maneret."], "scene": "Ugyanaz a kérdés elhangozhat most, vagy egy korábbi beszélgetésben. Kösd a mellékmondat igéjét a kérdezés idejéhez.", "question": "Melyik mondat számol be korábban föltett kérdésről?", "answer": 1},
  {"lessons": ["oblique-0"], "pair": ["Mandamus tibi ut litteras mittas.", "Mandavimus tibi ut litteras mitteres."], "scene": "Kézbesíteni kell a leveleket. Az egyik beszélő most ad utasítást, a másik egy korábbi parancsot idéz fel.", "question": "Melyik mondat közli, hogy az utasítás már elhangzott?", "answer": 1},
  {"lessons": ["clauses-0"], "pair": ["Rogo ne veniat.", "Timeo ne veniat."], "scene": "Az egyik beszélő kér, a másik fél. Ugyanazt a ne veniat tagmondatot másképp kell magyarra fordítanod.", "question": "Melyik mondatban fél a beszélő attól, hogy valaki eljön?", "answer": 1},
  {"lessons": ["clauses-1"], "pair": ["Si venis, gaudeo.", "Si venisses, te vidissem."], "scene": "Két találkozásról van szó. A második beszélő utólag elképzel egy elmaradt találkozást.", "question": "Melyik mondatban szerepel múltbeli, meg nem valósult feltétel?", "answer": 1},
  {"lessons": ["adverbs-0"], "pair": ["Iam melius scribis.", "Puer optime legit."], "scene": "Az írást és az olvasást értékelik. Figyeld meg, hol jelez a határozószó javulást.", "question": "Melyik mondat mondja, hogy valaki már jobban csinál valamit?", "answer": 0},
  {"lessons": ["plural-2", "core-10"], "pair": ["Magistra litteram scrībit", "Magistrae litterās scrībunt"], "scene": "Az iskolában levelet írnak. A beszámolókban keresd a tanárnők számát jelző igevégződést.", "question": "Melyik mondatban végzi több tanárnő az írást?", "answer": 1},
];

// Additional practice in the same topic, taken from other lessons in the shared bank.
const TRANSFER_EXAMPLES = {
  "thirdConjugation-1": ["Litterae a rege leguntur.", "Porta a servis clauditur."],
  "aci-2": ["Rex dicit reginam venisse", "Nuntius dicit reginam litteras mittere"],
  "ablativeAbsolute-2": ["Litteris acceptis, rex responsum dat", "Sole occidente, milites castra ponunt."],
  "gerundive-2": ["Ad urbem defendendam venimus", "Ad legendum venio"],
  "adj1-0": ["Rosa bona est", "Portae magnae sunt"],
  "possessives-0": ["Qualis est terra vestra?", "Coniunx mea cornu audit."],
  "passive-0": ["Epistulae a magistro leguntur", "Littera ad rēgem mittitur"],
  "adj3-0": ["Post durum laborem otium dulce est.", "Quam fortis pater, tam fortis filius est."],
  "numbers-0": ["Tres viri navem trahunt.", "Tres ex equitibus supersunt."],
  "conj4-0": ["Rex puellas audit", "Manus epistulam capit"],
  "personal-0": ["Ipse respondeo, si vos me interrogatis.", "Conscientia mea me reprehendit."],
  "demonstratives-0": ["Haec gens bellum non gerit.", "Hoc quidem credo, quod ipse vidi."],
  "comparative-0": ["Iam melius scribis.", "Decus patriae pluris quam praemium aestimo."],
  "superlative-0": ["Consilium tuum melius est.", "Puer optime legit."],
  "participles-0": ["Rege veniente, nuntius litteras mittit", "Litteris acceptis, rex responsum dat"],
  "relatives-0": ["Oportet auxilium ferre civibus qui aqua carent.", "Sapit qui iram suam regit."],
  "questions-0": ["Quis pecuniam aurumque rapuit?", "Cui legioni praees?"],
  "indefinite-0": ["Homo quidam apud nos adhuc habitat.", "Praeter te nemo super hac re loquitur."],
  "verbSystem-0": ["Regina litteras scribit", "Regina litteras scriptura est."],
  "irregular-0": ["Puella aquam patri fert.", "Malo in pace vivere quam malum pati.", "Aut nunc proficiscimur aut hic manemus."],
  "irregular-1": ["Mercator Romam proficiscitur.", "Praeter te nemo super hac re loquitur."],
  "caseUse-0": ["Epistula lecta, mater filio respondet.", "Cui legioni praees?"],
  "caseUse-1": ["Propter frigus saepe domi manemus.", "Legati Romam eunt."],
  "nci-0": ["Imperator milites oppidum defendere iubet", "Nuntius dicit reginam litteras mittere"],
  "sequence-0": ["Dux quaesivit num milites flumen transire possent.", "Nuntius rogavit num rex adesset."],
  "oblique-0": ["Rex dixit legatos venturos esse.", "Rogo ut litterae clare scribantur."],
  "clauses-0": ["Dux imperavit ne milites abirent.", "Petimus ut frumentum ante hiemem mittatur."],
  "clauses-1": ["Si frumentum acceperimus, in arce manebimus.", "Sic respondeo, quia ita sentio."],
  "periphrastic-0": ["Litterae scribendae sunt", "Urbs nobis defendenda est"],
  "adverbs-0": ["Primus civis male loquitur nec respondet.", "Rogo ut litterae clare scribantur."],
};

// A phrase is practised in its own existing sentence. Each gap is a verbatim span of that sentence.
const PHRASE_GROUPS = [
  {id:"help", title:"Segítséget kérni, nyújtani, segítségére jönni", entries:[
    {phrase:"auxilium petere", meaning:"segítséget kérni", uses:[["Mercator quidam auxilium petit.","auxilium petit"],["Provincia auxilium regis petit","auxilium regis petit"]]},
    {phrase:"auxilium ferre", meaning:"segítséget vinni, nyújtani", uses:[["His civibus auxilium ferimus.","auxilium ferimus"],["Humanum est humilibus auxilium ferre.","auxilium ferre"]]},
    {phrase:"auxilio venire", meaning:"valakinek a segítségére jönni", uses:[["Copiae civibus auxilio veniunt.","auxilio veniunt"]]}
  ]},
  {id:"letters", title:"Levelet írni, küldeni, olvasni", entries:[
    {phrase:"litteras scribere", meaning:"levelet írni", uses:[["Regina litteras scribit","litteras scribit"],["Magistrae litterās scrībunt","litterās scrībunt"]]},
    {phrase:"litteras mittere", meaning:"levelet küldeni", uses:[["Regina litterās mittit","litterās mittit"],["Rege veniente, nuntius litteras mittit","litteras mittit"]]},
    {phrase:"litteras legere", meaning:"levelet olvasni", uses:[["Rex litteras legit.","litteras legit"],["Nemo litteras legit.","litteras legit"]]}
  ]},
  {id:"peace", title:"Békét kérni, megkötni, megőrizni", entries:[
    {phrase:"pacem petere", meaning:"békét kérni", uses:[["Civitas pacem petit","pacem petit"],["Cīvēs pācem petunt","pācem petunt"]]},
    {phrase:"pacem facere", meaning:"békét kötni", uses:[["Pace facta, legati domum redeunt.","Pace facta"]]},
    {phrase:"pacem servare", meaning:"megőrizni a békét", uses:[["Consensus pācem servat","pācem servat"],["Fidēs reginae pācem servat","pācem servat"]]}
  ]},
  {id:"advice", title:"Tanácsot adni, fogadni, elvetni", entries:[
    {phrase:"consilium dare", meaning:"tanácsot adni", uses:[["Imperātor cīvibus cōnsilium dat","cōnsilium dat"]]},
    {phrase:"consilium accipere", meaning:"tanácsot kapni", uses:[["Rex consilium a civibus accipit","consilium a civibus accipit"]]},
    {phrase:"consilium spernere", meaning:"elvetni, megvetni a tanácsot", uses:[["Stultus consilium sapientis spernit.","consilium sapientis spernit"]]}
  ]}
];

// The index identifies a sentence in the original Felis reading. Each quotation must be present in it.
const ABSTRACT_GUIDES = [
  {id:"royal-letter",title:"Levél a királynak", prompt:"Foglalj össze egy levélváltást. Ki adja át a levelet, kinek, és mi következik az elolvasása után?",
   model:"A követ átadja a levelet a királynak. A király elolvassa, majd válaszol a követnek.",
   evidence:[[0,"litteras regi tradit","A követ adja át a levelet a királynak."],[2,"Litteris lectis","A válasz az olvasást követi."],[2,"rex legato respondet","A király válaszol a követnek."]]},
  {id:"river-report",title:"Jelentés a megáradt folyóról",prompt:"A jelentésből emeld ki az átkelés akadályát, a parancsnok kérdését és az elrendelt intézkedést.",
   model:"Az áradás után a követek a parton maradtak. Egyikük a híd megrongálódásáról írt, a parancsnok pedig az átkelés lehetőségéről érdeklődött, majd elrendelte a híd helyreállítását.",
   evidence:[[0,"Flumine aucto","A folyó megáradt."],[1,"pontem fractum esse","A híd megrongálódott."],[2,"num milites flumen transire possent","A kérdés az volt, átkelhetnek-e a katonák."],[3,"pontem refici iussit","A parancsnok elrendelte a híd helyreállítását."]]},
  {id:"castle-request",title:"Kérés a várból",prompt:"Foglald össze, mit kérnek a levélírók az uralkodótól, miért, és milyen feltétellel maradnak a várban.",
   model:"A vár őrei élelmiszerhiány miatt azt kérik az uralkodótól, hogy még tél előtt küldjön gabonát. Ha megkapják, a várban maradnak.",
   evidence:[[0,"Maiestati vestrae","A felség a címzett."],[1,"cibum non habent","A katonáknak nincs élelmük."],[2,"frumentum ante hiemem mittatur","Gabona küldését kérik még a tél előtt."],[3,"Si frumentum acceperimus","Az ottmaradás feltétele a gabona átvétele."]]}
];
const CASTLE_INFERENCE = {
  title:"Kérés a várból", question:"Milyen feltétellel maradnak a katonák a várban?",
  choices:["Ha megkapják a gabonát.","Ha beköszönt a tél.","Ha kinyitják a kapukat."],
  evidence:"Si frumentum acceperimus"
};

const TRANSLATION_NOTES = {
  "Rex dixit legatos venturos esse.": {points:[["Ki közölte a hírt?","A király."],["Kik jönnek?","A követek."],["Mikor érkeznek a közléshez képest?","A közlés után."]],variants:["A király azt mondta, hogy eljönnek majd a követek.","A király azt mondta, hogy a követek meg fognak érkezni."]},
  "Scio reginam venisse.": {points:[["Ki tud az érkezésről?","A beszélő."],["Ki jött meg?","A királynő."],["Milyen az időviszony?","Az érkezés a tudás időpontjánál korábbi."]],variants:["Tudom, hogy a királynő már megérkezett."]},
  "Scio reginam venire.": {points:[["Ki érkezik?","A királynő."],["Mikor?","A tudással egy időben."]]},
  "Scio reginam venturam esse.": {points:[["Kinek az érkezéséről van szó?","A királynőéről."],["Mikorra várható?","A tudáshoz képest későbbre."]]},
  "Litteris lectis, rex legato respondet.": {points:[["Mi történt először?","Elolvasták a levelet."],["Ki válaszol kinek?","A király a követnek."]],variants:["A levél elolvasása után a király válaszol a követnek."]},
  "Epistula lecta, mater filio respondet.": {points:[["Mi előzi meg a választ?","A levél elolvasása."],["Ki kap választ kitől?","A fiú az anyjától."]]},
  "Legati nobis respondent.": {points:[["Ki válaszol?","A követek."],["Kinek szól a válasz?","Nekünk."]],variants:["Nekünk válaszolnak a követek."]},
  "Legatus regem consulit.": {points:[["Ki kér tanácsot?","A követ."],["Kitől?","A királytól. A regem a consulit tárgya."]],variants:["A követ a királytól kér tanácsot."]},
  "Legatus regi consulit.": {points:[["Ki cselekszik?","A követ."],["Kinek az érdekében?","A király érdekében (regi)."]],variants:["A követ a király érdekében jár el."]},
  "Rogo ne veniat.": {points:[["Mit tesz a beszélő?","Kér."],["Mi a kérése?","Hogy az illető ne jöjjön."]]},
  "Timeo ne veniat.": {points:[["Mit érez a beszélő?","Félelmet."],["Melyik eseménytől fél?","Attól, hogy az illető eljön."]]},
  "Copiae civibus auxilio veniunt.": {points:[["Kik jönnek?","A csapatok."],["Kinek a javára?","A polgárok javára."],["Mi a cél?","Segítségnyújtás."]]},
  "Rege duce, milites flumen transeunt.": {points:[["Ki vezet?","A király."],["Mit tesznek a katonák?","Átkelnek a folyón."]]},
  "Litterae scribendae sunt": {points:[["Mire vonatkozik a feladat?","A levelekre."],["Lehetőség vagy kötelesség az írás?","Kötelesség: meg kell írni őket."]]},
  "Urbs nobis defendenda est": {points:[["Mit kell megvédeni?","A várost."],["Kire hárul a kötelesség?","Ránk."]],variants:["Meg kell védenünk a várost."]},
  "Petimus ut frumentum ante hiemem mittatur.": {points:[["Mit kérnek a levélírók?","Gabona küldését."],["Meddig?","Még tél előtt."]]},
  "Si frumentum acceperimus, in arce manebimus.": {points:[["Mi az ottmaradás feltétele?","Megkapjuk a gabonát."],["Hol és mikor maradunk?","A várban, a feltétel teljesülése után."]],variants:["Ha megkapjuk a gabonát, a várban fogunk maradni."]},
  "Dux quaesivit num milites flumen transire possent.": {points:[["Ki kérdezett?","A parancsnok."],["Mire kérdezett rá?","Arra, át tudnak-e kelni a katonák a folyón."]]},
  "Responsum accepit et pontem refici iussit.": {points:[["Mi történt előbb?","Választ kapott."],["Mit rendelt el ezután?","A híd helyreállítását."]]},
  "Legati venisse dicuntur.": {points:[["Kikről beszélnek?","A követekről."],["Mikor érkeztek?","A közlés előtt."]],variants:["Azt mondják, a követek megérkeztek."]}
};
