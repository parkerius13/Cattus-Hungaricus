# A haladás átvitele Felis 1.55-ből

Az 1.56 a **Felis – latin gyakorló** néven jelenik meg. Az 1.55 mellette marad a telefonon, a leckéiddel és a pontjaiddal együtt. Az új alkalmazást azonnal használhatod. Ha a korábbi állásból folytatnád, az átvitelhez számítógép és USB-kábel szükséges.

1. Telepítsd az 1.56-os APK-t. Az átvitel a legegyszerűbb az első megnyitás előtt. Ha épp leckét oldasz meg az 1.55-ben, előbb fejezd be.
2. Csomagold ki az [Android SDK Platform-Tools](https://developer.android.com/tools/releases/platform-tools) csomagot. Mentsd a [felis-atvitel.sh fájlt](https://raw.githubusercontent.com/parkerius13/Cattus-Hungaricus/main/scripts/felis-atvitel.sh) a kicsomagolt mappába.
3. A telefon fejlesztői beállításaiban kapcsold be az **USB-hibakeresést**. Csatlakoztasd a telefont a számítógéphez, és a telefon képernyőjén engedélyezd ezt a számítógépet.
4. Windows alatt nyiss **Parancssort** a kicsomagolt mappában, majd futtasd az alábbi parancsot.

```bat
adb.exe shell -T sh -s < felis-atvitel.sh
```

macOS vagy Linux terminálban ugyanabban a mappában használd ezt a parancsot.

```sh
./adb shell -T sh -s < felis-atvitel.sh
```

Az **Átvitel kész** üzenet után nyisd meg a **Felis – latin gyakorló** alkalmazást. Ellenőrizd a korábban teljesített leckédet vagy a profilod pontszámát. Az USB-hibakeresést ezután kikapcsolhatod.

## Ha az 1.56-ot már használtad

Az alapértelmezett átvitel megáll, ha már van állásod az új appban. A `--csere` kapcsolóval az 1.55-beli állás válik aktívvá, és az 1.56-os addigi állás külön másolatban megmarad. A két állást a program külön őrzi. Windowsos Parancssorban futtasd az alábbi parancsot.

```bat
adb.exe shell -T sh -s -- --csere < felis-atvitel.sh
```

Az átvitel előtti állás visszaállításához használd a `--vissza` kapcsolót. Az 1.55 eredeti adatai végig a régi alkalmazásban maradnak.

```bat
adb.exe shell -T sh -s -- --vissza < felis-atvitel.sh
```
