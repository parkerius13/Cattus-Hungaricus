// Latin paradigms shared by the dictionary, tables and written exercises.
const caseKeys = ["nom", "gen", "dat", "acc", "abl", "voc"];
const caseLabels = ["nominativus", "genitivus", "dativus", "accusativus", "ablativus", "vocativus"];
function numberLabel(plural) {
  return plural ? "pluralis" : "singularis";
}
function nounTarget(caseKey, plural) {
  return numberLabel(plural) + " " + caseLabels[caseKeys.indexOf(caseKey)];
}
// Read the target after the citation. Old exercises and saved reviews can use either word order.
function nounPromptTarget(prompt) {
  const separator = prompt.indexOf(" — ");
  if (separator < 0) return null;
  const label = prompt.slice(separator + 3).trim().toLowerCase()
    .replace("egyes szám", "singularis").replace("többes szám", "pluralis");
  if (label === "megszólítás") return {caseKey:"voc", plural:false};
  const number = label.match(/\b(singularis|pluralis)\b/);
  if (!number) return null;
  const name = label.replace(number[0], "").replace(/^[\s,]+|[\s,]+$/g, "");
  const legacy = {"alanyeset":"nom", "birtokos eset":"gen", "részes eset":"dat",
    "tárgyeset":"acc", "eszközhatározói eset":"abl", "megszólítás":"voc"};
  const caseKey = caseKeys[caseLabels.indexOf(name)] || legacy[name];
  return caseKey ? {caseKey, plural:number[0] === "pluralis"} : null;
}
const pluralNouns = new Set("induciae athenae arma castra gemini liberi maiores moenia".split(" "));
const singularPractice = new Set("roma romulus tiberis venus capitolium vulgus fames ditio fides pernicies requies salus iussus iunius Iulia aes plebs meridies".split(" "));
const mixedI = new Set("aedes ars arx nubes trabs auris avis caedes civis collis consors ensis finis fons frons gens hostis ignis mens mensis merx mons mors navis nox orbis pars pons sedes sors testis urbs vates".split(" "));
const bothGen = new Set("vates".split(" "));
const nounOverrides = {
  vas:[null,["vāsa","vāsōrum","vāsīs","vāsa","vāsīs","vāsa"]],
  vis:[["vīs","","","vim","vī","vīs"],["vīrēs","vīrium","vīribus","vīrēs","vīribus","vīrēs"]],
  bos:[null,["bovēs","boum|bovum","bōbus|būbus","bovēs","bōbus|būbus","bovēs"]],
  deus:[["deus","deī","deō","deum","deō","deus"],["deī|dī|diī","deōrum|deum","deīs|dīs|diīs","deōs","deīs|dīs|diīs","deī|dī|diī"]],
  domus:[["domus","domūs|domī","domuī|domō","domum","domō|domū","domus"],["domūs","domuum|domōrum","domibus","domōs|domūs","domibus","domūs"]],
  "res publica":[["rēs pūblica","reī pūblicae","reī pūblicae","rem pūblicam","rē pūblicā","rēs pūblica"],["rēs pūblicae","rērum pūblicārum","rēbus pūblicīs","rēs pūblicās","rēbus pūblicīs","rēs pūblicae"]],
  requies:[["requiēs","requiētis|requiēī","requiētī|requiēī","requietem|requiem","requiēte|requiē","requiēs"]],
  ops:[["","opis","","opem","ope",""],["opēs","opum","opibus","opēs","opibus","opēs"]],
  frux:[["","frūgis","frūgī","frūgem","frūge",""],null],
  iussus:[["","","","","iussū",""]],
  ditio:[["","ditiōnis","ditiōnī","ditiōnem","ditiōne",""]],
  tiberis:[["Tiberis","Tiberis","Tiberī","Tiberim","Tiberī","Tiberi"]],
  fames:[["famēs","famis","famī","famem","famē","famēs"]]
};
function prepareNouns(words) {
  words.forEach(function(w) {
    if (!w.declension) return;
    if (w.vocabularyOnly) { w.courseSupplement = true; delete w.vocabularyOnly; }
    if (pluralNouns.has(w.key)) w.pluralOnly = true;
    if (w.key === "maiores") w.declension = 3;
    if (w.key === "res publica") w.declension = 5;
  });
}
const dictionaryGenders = {m:"hímnemű", f:"nőnemű", n:"semlegesnemű"};

function expandGenderMarks(citation) {
  return citation.replace(/\b(m\.\/f\.|[mfn]\.)(?!\w)/g, (mark, _, offset) => {
    const gender = mark === "m./f." ? "hímnemű vagy nőnemű" : dictionaryGenders[mark[0]];
    return citation[offset + mark.length] === ")" ? mark + " – " + gender : mark + " (" + gender + ")";
  });
}

// The display keeps the bank's noun abbreviations. Older, spelled-out labels are also indexed for search.
function formatDictionaryEntry(word, withGenderNames = false) {
  const {key, part, form} = word;
  if (part === "noun") return withGenderNames ? expandGenderMarks(form) : form;
  if (!["adjective", "pronoun", "numeral"].includes(part)) return form;

  const note = form.match(/\s+\([^()]*\)$/)?.[0] || "";
  const forms = (note ? form.slice(0, -note.length) : form).split(/,\s*/);
  const [first, second] = forms;
  const common = "hím- és nőnemű";
  const tagged = (value, gender) => withGenderNames ? value + " (" + gender + ")" : value;

  if (forms.length === 3) {
    const genders = [key === "aliquis" ? common : dictionaryGenders.m, dictionaryGenders.f, dictionaryGenders.n];
    return forms.map((value, i) => {
      const full = value.startsWith("-") && first.endsWith("us") ? first.slice(0, -2) + value.slice(1) : value;
      return tagged(full, genders[i]);
    }).join(", ") + note;
  }
  if (forms.length === 2) {
    if ((part === "adjective" && second.endsWith("is")) || key === "nemo") {
      return tagged(first, key === "nemo" ? common : "mindhárom nemben") + ", gen. " + second + note;
    }
    if (part === "adjective" || ["qualis", "talis", "quis", "quisquam", "quisquis", "tres"].includes(key)) {
      const neuter = second === "-e" && first.endsWith("is") ? first.slice(0, -2) + "e" : second;
      return tagged(first, common) + ", " + tagged(neuter, dictionaryGenders.n) + note;
    }
  }
  if (key === "necesse" || key === "nihil") return tagged(first, dictionaryGenders.n) + note;
  return withGenderNames ? expandGenderMarks(form) : form;
}

function nounForm(w, c, plural) {
  const pos = caseKeys.indexOf(c);
  if (!w || pos < 0 || (w.pluralOnly && !plural) || (plural && singularPractice.has(w.key))) return "";
  if (["fas","nefas"].includes(w.key)) return !plural && (c === "nom" || c === "acc") ? w.key : "";
  if (!w.declension) return "";
  const irregular = nounOverrides[w.key];
  const row = irregular && irregular[Number(plural)];
  if (row) return row[pos];
  const parts = w.form.split(";")[0].split(",");
  const nom = parts[0].trim(), gen = parts[1].trim().split(/\s/)[0], d = w.declension;
  const neuter = /\bn\./.test(parts[1]);
  if (w.pluralOnly) {
    const stem = gen.slice(0, d === 3 ? (w.key === "moenia" ? -3 : -2) : -4);
    if (c === "nom" || c === "voc" || (c === "acc" && (d === 3 || neuter))) return nom;
    if (c === "gen") return gen;
    return stem + (c === "acc" ? (d === 1 ? "ās" : "ōs") : d === 3 ? "ibus" : "īs");
  }
  const stem = gen.slice(0, d === 2 ? -1 : -2);
  const pureI = ["mare","animal"].includes(w.key);
  if (!plural) {
    if (c === "nom") return nom;
    if (c === "gen") return gen;
    if (c === "voc") {
      if (w.key==="humus") return nom;
      if (["filius","iunius"].includes(w.key)) return stem.slice(0,-1)+"ī";
      return d === 2 && !neuter && /us$/.test(nom) ? stem+"e" : nom;
    }
    if (c === "dat") return d === 1 || d === 5 ? gen : stem + (d === 4 ? (neuter ? "ū" : "uī") : d === 3 ? "ī" : "ō");
    if (c === "acc" && w.key==="aer") return "āera|āerem";
    if (c === "acc") return neuter ? nom : stem + ["","am","um","em","um","em"][d];
    if (pureI) return stem+"ī";
    if (["navis","ignis","avis"].includes(w.key)) return stem+"e|"+stem+"ī";
    return stem + ["","ā","ō","e","ū","ē"][d];
  }
  if (d === 5 && !["dies","res"].includes(w.key) && ["gen","dat","abl"].includes(c)) return "";
  if (w.key === "locus" && ["nom","voc","acc"].includes(c)) return (c === "acc" ? "locōs" : "locī")+"|loca";
  if (c === "gen") {
    if (w.key === "os (ossis)") return "ossium";
    if (w.key === "cor") return "cordium";
    if (w.key === "caro") return "carnium";
    if (w.key === "frux") return "frūgum";
    if (bothGen.has(w.key)) return stem+"ium|"+stem+"um";
    return w.genitivePlural || stem + ["","ārum","ōrum",w.genitivePluralEnding || (pureI || mixedI.has(w.key) ? "ium" : "um"),"uum","ērum"][d];
  }
  if (c === "dat" || c === "abl") {
    if (["dea","filia"].includes(w.key)) return stem+"ābus|"+stem+"īs";
    return stem + ["","īs","īs","ibus","ibus","ēbus"][d];
  }
  if (c === "acc" && ["civis","navis","hostis","finis","urbs"].includes(w.key)) return stem+"ēs|"+stem+"īs";
  if (neuter) return stem+(d === 4 ? "ua" : pureI ? "ia" : "a");
  return stem+(c === "acc" ? ["","ās","ōs","ēs","ūs","ēs"] : ["","ae","ī","ēs","ūs","ēs"])[d];
}

const verbModels = {
  amo:[1,"am","amav","amat"], laudo:[1,"laud","laudav","laudat"],
  moneo:[2,"mon","monu","monit"], video:[2,"vid","vid","vis"], habeo:[2,"hab","habu","habit"],
  mitto:[3,"mitt","mis","miss"], lego:[3,"leg","leg","lect"], scribo:[3,"scrib","scrips","script"],
  capio:[3.5,"cap","cep","capt"], audio:[4,"aud","audiv","audit"]
};
const tenseNames = {pres:"praesens", impf:"imperfectum", fut:"futurum I", perf:"perfectum", plup:"plusquamperfectum", futp:"futurum II"};
const personOrdinals = ["prima","secunda","tertia"];
const agreementGenders = {m:"masculinum", f:"femininum", n:"neutrum"};
function personLabel(index) {
  return numberLabel(index >= 3) + " · persona " + personOrdinals[index % 3];
}
function verbTarget(person, mood, tense, voice, gender) {
  const labels = [personLabel(person), mood === "ind" ? "indicativus" : "coniunctivus",
    tenseNames[tense], voice === "act" ? "activum" : "passivum"];
  if (gender) labels.push(agreementGenders[gender]);
  return labels.join(" · ");
}
const indTenses = Object.keys(tenseNames), subTenses = ["pres","impf","perf","plup"];
function regularVerbForms(model, mood, tense, voice, gender) {
  if (!model || !(mood === "ind" ? indTenses : subTenses).includes(tense)) return [];
  const [conj, stem, perfect, participle] = model;
  const past = ["perf","plup","futp"].includes(tense), passive = voice === "pass";
  const add = (base, ends) => ends.split(" ").map(e => base + e);
  if (past && passive) {
    const aux = (mood === "ind" ? {perf:"sum es est sumus estis sunt",plup:"eram eras erat eramus eratis erant",futp:"ero eris erit erimus eritis erunt"} : {perf:"sim sis sit simus sitis sint",plup:"essem esses esset essemus essetis essent"})[tense].split(" ");
    const ends = gender === "f" ? ["a","ae"] : gender === "n" ? ["um","a"] : ["us","i"];
    return aux.map((v,i) => participle + ends[Number(i>2)] + " " + v);
  }
  if (past) {
    const ends = (mood === "ind" ? {perf:"i isti it imus istis erunt",plup:"eram eras erat eramus eratis erant",futp:"ero eris erit erimus eritis erint"} : {perf:"erim eris erit erimus eritis erint",plup:"issem isses isset issemus issetis issent"})[tense];
    return add(perfect,ends);
  }
  const thematic = conj === 1 ? "a" : conj === 4 ? "i" : "e";
  if (mood === "sub" || tense === "impf") {
    let base;
    if (mood === "sub" && tense === "pres") base = stem + ({1:"e",2:"ea",3:"a",3.5:"ia",4:"ia"})[conj];
    else if (mood === "sub") base = stem + thematic + "re";
    else base = stem + (conj >= 3.5 ? "ie" : thematic) + "ba";
    return add(base,passive ? "r ris tur mur mini ntur" : "m s t mus tis nt");
  }
  if (tense === "fut") {
    if (conj <= 2) return add(stem+thematic,passive ? "bor beris bitur bimur bimini buntur" : "bo bis bit bimus bitis bunt");
    return add(stem+(conj>=3.5?"i":""),passive ? "ar eris etur emur emini entur" : "am es et emus etis ent");
  }
  const active = {1:"o as at amus atis ant",2:"eo es et emus etis ent",3:"o is it imus itis unt",3.5:"io is it imus itis iunt",4:"io is it imus itis iunt"};
  const pass = {1:"or aris atur amur amini antur",2:"eor eris etur emur emini entur",3:"or eris itur imur imini untur",3.5:"ior eris itur imur imini iuntur",4:"ior iris itur imur imini iuntur"};
  return add(stem,(passive ? pass : active)[conj]);
}
function generatedVerbTasks() {
  const models=shuf(Object.keys(verbModels)), persons=shuf([0,1,2,3,4,5]);
  // Include all six indicative tenses and all four subjunctive tenses across the rotating pool.
  const combinations=shuf(indTenses.map(t=>["ind",t]).concat(subTenses.map(t=>["sub",t])));
  return persons.map(function(p,i) {
    const [mood,tense]=combinations[i], key=models[i], voice=i%2 ? "pass" : "act";
    const g=["m","f","n"][Math.floor(Math.random()*3)];
    const compound=voice==="pass" && ["perf","plup","futp"].includes(tense);
    const label=verbTarget(p,mood,tense,voice,compound ? g : null);
    const result=verbForms(key,mood,tense,voice,g)[p];
    const variants=compound ? result+"|"+result.split(" ").reverse().join(" ") : result;
    return [dictionaryForm(key)+" — "+label, variants,
      compound ? "A participium az alannyal egyezik, az esse jelöli az időt és a módot." : "A szótári alakból a kért időhöz tartozó tövet válaszd."];
  });
}
// The five simple rows are indicative present, imperfect and future, then
// subjunctive present and imperfect. The perfect system uses its own stem.
const irregularVerbs={
  sum:{perfect:"fu",rows:["sum es est sumus estis sunt","eram eras erat eramus eratis erant","ero eris erit erimus eritis erunt","sim sis sit simus sitis sint","essem esses esset essemus essetis essent"]},
  possum:{perfect:"potu",rows:["possum potes potest possumus potestis possunt","poteram poteras poterat poteramus poteratis poterant","potero poteris poterit poterimus poteritis poterunt","possim possis possit possimus possitis possint","possem posses posset possemus possetis possent"]},
  eo:{perfect:"iv",rows:["eo is it imus itis eunt","ibam ibas ibat ibamus ibatis ibant","ibo ibis ibit ibimus ibitis ibunt","eam eas eat eamus eatis eant","irem ires iret iremus iretis irent"]},
  fero:{perfect:"tul",ppp:"lat",rows:["fero fers fert ferimus fertis ferunt","ferebam ferebas ferebat ferebamus ferebatis ferebant","feram feres feret feremus feretis ferent","feram feras ferat feramus feratis ferant","ferrem ferres ferret ferremus ferretis ferrent"],
    passive:["feror ferris fertur ferimur ferimini feruntur","ferebar ferebaris ferebatur ferebamur ferebamini ferebantur","ferar fereris feretur feremur feremini ferentur","ferar feraris feratur feramur feramini ferantur","ferrer ferreris ferretur ferremur ferremini ferrentur"]},
  volo:{perfect:"volu",rows:["volo vis vult volumus vultis volunt","volebam volebas volebat volebamus volebatis volebant","volam voles volet volemus voletis volent","velim velis velit velimus velitis velint","vellem velles vellet vellemus velletis vellent"]},
  nolo:{perfect:"nolu",rows:[["nolo","non vis","non vult","nolumus","non vultis","nolunt"],"nolebam nolebas nolebat nolebamus nolebatis nolebant","nolam noles nolet nolemus noletis nolent","nolim nolis nolit nolimus nolitis nolint","nollem nolles nollet nollemus nolletis nollent"]},
  malo:{perfect:"malu",rows:["malo mavis mavult malumus mavultis malunt","malebam malebas malebat malebamus malebatis malebant","malam males malet malemus maletis malent","malim malis malit malimus malitis malint","mallem malles mallet mallemus malletis mallent"]},
  loquor:{type:"dep",model:[3,"loqu","","locut"]}, audeo:{type:"semi",model:[2,"aud","","aus"]},
  memini:{type:"def",perfect:"memin"},odi:{type:"def",perfect:"od"},coepi:{type:"def",perfect:"coep"}
};
function voiceOptions(key) {
  const x=irregularVerbs[key];
  if (!x || x.passive) return [["act","activum"],["pass","passivum"]];
  if (x.type==="dep") return [["dep","deponens"]];
  if (x.type==="semi") return [["semi","semideponens"]];
  return [["act","activum"]];
}
function availableTenses(key,mood) {
  const all=mood==="sub"?subTenses:indTenses;
  return irregularVerbs[key]?.type==="def" ? all.filter(t=>["perf","plup","futp"].includes(t)) : all;
}
function compoundVerb(key,voice,tense) {
  return ["perf","plup","futp"].includes(tense) && ["pass","dep","semi"].includes(voice);
}
function verbForms(key,mood,tense,voice,gender) {
  if (!availableTenses(key,mood).includes(tense) || !voiceOptions(key).some(pair=>pair[0]===voice)) return [];
  const x=irregularVerbs[key];
  if (!x) return regularVerbForms(verbModels[key],mood,tense,voice,gender);
  const completed=["perf","plup","futp"].includes(tense);
  if (x.model) {
    const inflectedVoice= x.type==="dep" || completed ? "pass":"act";
    return regularVerbForms(x.model,mood,tense,inflectedVoice,gender);
  }
  if (completed) return regularVerbForms([3,"",x.perfect,x.ppp],mood,tense,voice,gender);
  const i=mood==="sub" ? (tense==="pres"?3:4) : ["pres","impf","fut"].indexOf(tense);
  const row=(voice==="pass"?x.passive:x.rows)[i];
  return Array.isArray(row)?row.slice():row.split(" ");
}
