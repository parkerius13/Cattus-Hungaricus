"""Exercise both published apps and read their visible score on a disposable Android emulator."""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

OLD = "hu.patrik.felis.tanulout.beiras"
NEW = "hu.patrik.felis.tanulout.stabil"
TRANSFER = Path(__file__).with_name("felis-atvitel.sh").read_bytes()


def adb(*args, **kwargs):
    return subprocess.run(["adb", *args], check=True, stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, timeout=60, **kwargs).stdout.decode(errors="replace").strip()


def start(package):
    adb("shell", "am", "force-stop", package)
    adb("shell", "am", "start", "-W", "-n", package + "/hu.cattus.hungaricus.MainActivity")


def control(label="", role="", tap=False, contains=False):
    deadline = time.monotonic() + 40
    labels = []
    while time.monotonic() < deadline:
        output = adb("shell", "uiautomator", "dump", "/data/local/tmp/felis-screen.xml")
        if "dumped" not in output.lower():
            time.sleep(1)
            continue
        xml = adb("exec-out", "cat", "/data/local/tmp/felis-screen.xml")
        nodes = list(ET.fromstring(xml).iter("node"))
        labels = [n.get("text") or n.get("content-desc") or "" for n in nodes]
        for node in reversed(nodes):
            values = [node.get("text", ""), node.get("content-desc", "")]
            if role and node.get("class") != role:
                continue
            if label and not any(label == v.strip() or ((contains or label.startswith("◆")) and label in v) for v in values):
                continue
            x1, y1, x2, y2 = map(int, re.findall(r"\d+", node.get("bounds", "")))
            if x2<=x1 or y2<=y1:
                continue
            if tap:
                adb("shell", "input", "tap", str((x1+x2)//2), str((y1+y2)//2))
            return
        time.sleep(1)
    raise RuntimeError(f"Missing visible control {label or role!r}; screen: {[v for v in labels if v][:38]}")


def transfer(*args):
    print(adb("shell", "-T", "sh", "-s", "--", *args, input=TRANSFER), flush=True)


if adb("shell", "getprop", "ro.kernel.qemu") != "1":
    sys.exit("This integration check needs a disposable emulator.")
adb("install", "downloads/Felis_Magyar_v1.55.apk")
adb("install", "downloads/Felis_Magyar_v1.56.apk")
adb("shell", "input", "keyevent", "KEYCODE_WAKEUP")
adb("shell", "wm", "dismiss-keyguard")
adb("shell", "settings", "put", "system", "show_ime_with_hard_keyboard", "0")
start(OLD)
control("Ismétlés", tap=True)
control("Fordítás indítása", tap=True)
control(role="android.widget.EditText", tap=True)
adb("shell", "input", "text", "sajat")
adb("shell", "input", "keyevent", "66")
control("Azonos a jelentés", tap=True)
control("Folytatás")
time.sleep(2)  # WebView commits local storage asynchronously.
start(OLD)
control("◆ 5")
transfer()
start(NEW)
control("◆ 5")
control("Ismétlés", tap=True)
control("Korábbi hibáim gyakorlása")
adb("install", "-r", "Felis_Magyar.apk")
start(NEW)
control("◆ 5")
control("Profil", tap=True)
control("Latin–magyar szótár", tap=True)
control(role="android.widget.EditText", tap=True)
adb("shell", "input", "text", "poeta")
control("poeta, poetae m. (hímnemű)", contains=True, tap=True)
control("Fordítsd latinra")
control("poeta, poetae m. (hímnemű)", contains=True)
start(OLD)
control("◆ 5")
transfer("--vissza")
start(NEW)
control("◆ 0")
try:
    transfer()
except subprocess.CalledProcessError:
    pass
else:
    raise RuntimeError("An existing destination profile was replaced without --csere")
transfer("--csere")
start(NEW)
control("◆ 5")
transfer("--vissza")
start(NEW)
control("◆ 0")
print("Co-installation, saved score after the 1.56 upgrade, protected replacement and rollback passed.")
