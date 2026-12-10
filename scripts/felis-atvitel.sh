#!/system/bin/sh
# Run through an authorized adb shell. Only the two Felis apps' WebView local storage is involved.
set -eu
set -o pipefail
old=hu.patrik.felis.tanulout.beiras
new=hu.patrik.felis.tanulout.stabil
mode=${1:-}
case "$mode" in
  ""|--csere|--vissza) ;;
  *) echo "Használat: felis-atvitel.sh [--csere | --vissza]" >&2; exit 2 ;;
esac
run-as "$new" id >/dev/null || { echo "Előbb telepítsd az új Felist." >&2; exit 1; }
saved=files/felis-atvitel
if [ "$mode" = --vissza ]; then
  am force-stop --user current "$new"
  run-as "$new" sh -c '
    set -eu
    dir=$1
    [ -s "$dir/cel" ] || { echo "Nincs visszaállítandó átvitel."; exit 1; }
    target=$(cat "$dir/cel")
    case "$target" in "app_webview/Default/Local Storage"|"app_webview/Local Storage") ;; *) exit 1 ;; esac
    if [ -d "$target" ]; then
      archive=$(mktemp -d files/felis-megorzott.XXXXXXXX)
      mv "$target" "$archive/Local Storage"
    fi
    if [ -d "$dir/korabbi" ]; then mv "$dir/korabbi" "$target"; fi
    rm "$dir/cel"
    rmdir "$dir"
  ' sh "$saved"
  echo "Az átvitel előtti 1.56-os állapot ismét használható. Az 1.55 adatai is megmaradtak."
  exit 0
fi
run-as "$old" id >/dev/null || { echo "Az 1.55-ös alkalmazás nem érhető el ezen a készüléken." >&2; exit 1; }
am force-stop --user current "$old"
am force-stop --user current "$new"
has_folder() { run-as "$1" sh -c '[ -d "$1" ]' sh "$2"; }
source_dir=
for path in 'app_webview/Default/Local Storage' 'app_webview/Local Storage'; do
  if has_folder "$old" "$path"; then source_dir=$path; break; fi
done
[ -n "$source_dir" ] || { echo "A régi Felisben még nem található mentett helyi állapot." >&2; exit 1; }
target_dir=$source_dir
for path in 'app_webview/Default/Local Storage' 'app_webview/Local Storage'; do
  if has_folder "$new" "$path"; then target_dir=$path; break; fi
done
if has_folder "$new" "$saved"; then
  echo "Egy korábbi átvitel már megtörtént. A --vissza kapcsolóval visszaválthatsz." >&2
  exit 1
fi
if has_folder "$new" "$target_dir" && [ "$mode" != --csere ]; then
  echo "Az új Felisnek már van saját állapota. Az átvitelhez használd a --csere kapcsolót. A mostani állapotot félretesszük." >&2
  exit 1
fi
stage=$(run-as "$new" sh -c 'mkdir -p files && mktemp -d files/felis-beolvasas.XXXXXXXX')
cleanup() { run-as "$new" sh -c 'case "$1" in files/felis-beolvasas.*) rm -rf "$1";; esac' sh "$stage"; }
trap cleanup EXIT
run-as "$old" tar -C "$source_dir" -cf - . | run-as "$new" tar -C "$stage" -xf -
run-as "$new" sh -c '
  set -eu
  stage=$1
  target=$2
  dir=$3
  [ -n "$(ls -A "$stage")" ] || { echo "Üres a forrás, az átvitel leállt."; exit 1; }
  mkdir -p "${target%/*}"
  mkdir "$dir"
  echo "$target" > "$dir/cel"
  if [ -d "$target" ]; then mv "$target" "$dir/korabbi"; fi
  if ! mv "$stage" "$target"; then
    if [ -d "$dir/korabbi" ]; then mv "$dir/korabbi" "$target"; fi
    rm "$dir/cel"
    rmdir "$dir"
    exit 1
  fi
' sh "$stage" "$target_dir" "$saved"
echo "Átvitel kész. Nyisd meg a Felis – latin gyakorló alkalmazást. A régi példány is megmaradt."
