#!/bin/bash
# Test w emulatorze Androida: bash android/test.sh <plik apk> <wersja gry>. Oficjalne demo Minecrafta, bez konta.
P=pl.bushstar.bushclient.debug; V=${2:-1.21.4}; T=$3; O=zrzuty; mkdir -p $O; L=/sdcard/Android/data/$P/files/latestlog.txt; n=0
shot() { n=$((n+1)); adb exec-out screencap -p > $O/$n-$1.png; echo "zrzut $n-$1 $(identify -format '%wx%h' $O/$n-$1.png)"; }
tap() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull -q /sdcard/u.xml u.xml >/dev/null 2>&1; python3 - "$1" <<'X'
import re,sys
t=open('u.xml',encoding='utf8').read()
for m in re.finditer(r'<node [^>]*>',t):
    s=m[0]
    if re.search(r'(text|resource-id)="[^"]*'+sys.argv[1],s):
        a=list(map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',s).groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
X
}
press() { c=$(tap "$1"); echo "dotyk $1: $c"; [ -n "$c" ] && adb shell input tap $c; }
log() { adb shell cat $L 2>/dev/null; }
adb install -g -r "$1" | tail -1
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; adb shell settings put global window_animation_scale 0
adb shell settings put global hide_error_dialogs 1; adb shell settings put secure immersive_mode_confirmations confirmed; [ "$V" = 1.8.9 ] || adb shell cmd locale set-app-locales $P --locales pl
S="am start -W -n $P/net.kdt.pojavlaunch.TestStorageActivity"
adb shell $S | tail -2; sleep 25; shot start
press mcAccountSpinner; press account_spinner; sleep 4; shot konto; adb shell input keyevent 4; sleep 2
adb shell settings put system user_rotation 0; sleep 4; shot pionowo; adb shell settings put system user_rotation 1; sleep 3
adb shell am force-stop $P
echo '{"accessToken":"0","clientToken":"0","profileId":"00000000-0000-0000-0000-000000000000","username":"Demo.Test","selectedVersion":"1.7.10","isMicrosoft":false,"msaRefreshToken":"0","expiresAt":9999999999999}' > k.json; adb push -q k.json /data/local/tmp/k.json; adb shell chmod 644 /data/local/tmp/k.json
adb shell "run-as $P sh -c 'mkdir -p accounts shared_prefs; cat /data/local/tmp/k.json > accounts/Demo.Test.json; echo \"<?xml version=\\\"1.0\\\" encoding=\\\"utf-8\\\" ?><map><string name=\\\"file\\\">Demo.Test</string></map>\" > shared_prefs/pojav_profile.xml; ls -la accounts shared_prefs'"
X=; case "$T" in opengles*) X=", \\\"pojavRendererName\\\": \\\"$T\\\"";; bez) adb shell "run-as $P sh -c 'sed -i \"s#</map>#<boolean name=\\\"bush_client\\\" value=\\\"false\\\" /></map>#\" shared_prefs/${P}_preferences.xml; cat shared_prefs/${P}_preferences.xml'";; esac
for f in $(adb shell "ls /sdcard/Android/data/$P/files/.minecraft/launcher_profiles.json /sdcard/Android/data/$P/files/*/launcher_profiles.json /data/data/$P/files/*/launcher_profiles.json 2>/dev/null"); do echo "profil $f"; adb shell "sed -i 's/\"lastVersionId\": *\"[^\"]*\"/\"lastVersionId\": \"$V\"$X/' $f"; done
adb shell settings put system user_rotation 1; sleep 2; adb shell $S | tail -1; sleep 20; press setting_button; sleep 3; shot ustawienia; adb shell input keyevent 4; sleep 2; shot glowny
adb logcat -c; press play_button; sleep 30; shot pobieranie
for i in $(seq 70); do adb shell dumpsys window | grep -q "mCurrentFocus.*ErrorDialog" && break; log | grep -qE "Sound engine started|Java Exit code|Starting up SoundSystem|Created: .*gui.png-atlas|Failed to open OpenAL" && break; sleep 8; [ $((i % 15)) = 0 ] && shot czekam; done; sleep 45; shot menu
if ! log | grep -qa "BushClient"; then press "POKA"; sleep 3; shot blad; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; echo "--- blad launchera"; adb shell cat /sdcard/u.xml | grep -o 'text="[^"]*"' | cut -c1-1500 | head -20; adb logcat -d | grep -aE "System.err|Exception|Caused" | cut -c1-260 | tail -40; fi
W=$(identify -format %w $O/$n-menu.png); H=$(identify -format %h $O/$n-menu.png)
tp() { adb shell input tap $((W*$1/1000)) $((H*$2/1000)); }
tp ${BX:-160} ${BY:-390}; sleep 15; shot klik
for i in $(seq 25); do log | grep -q "logged in with entity id" && break; sleep 6; done; sleep 30; shot swiat; tp 600 705; sleep 3; tp 600 705; sleep 3
tp 210 150; sleep 5; shot menu-klienta; echo "--- po dotknieciu"; log | grep -a klawisz | tail -5; if adb shell "cat $L" | grep -a klawisz | tail -1 | grep -q "menu true"; then OK=1; else adb shell input swipe $((W*210/1000)) $((H*150/1000)) $((W*210/1000)) $((H*150/1000)) 200; sleep 4; shot menu-klienta2; log | grep -a klawisz | tail -5; fi; adb shell input keyevent 111; sleep 4; shot zamkniete
adb shell input swipe $((W*${ZX:-300}/1000)) $((H*${MY:-150}/1000)) $((W*${ZX:-300}/1000)) $((H*${MY:-150}/1000)) 5000 & sleep 2; shot zoom; wait
adb shell input swipe $((W*${FX:-385}/1000)) $((H*${MY:-150}/1000)) $((W*520/1000)) $((H*260/1000)) 6000 & sleep 4; shot freelook; wait; sleep 2; shot po
echo "--- klawisze"; log | grep -aE "klawisz|freelook" | tail -60 | cut -c1-120; echo "--- klient"; log | grep -a "BushClient" | grep -v klawisz | cut -c1-300 | head -40
log > pelny.txt; echo "--- bledy"; grep -aE "Exception|ERROR|Error|fatal signal|abort" pelny.txt | cut -c1-260 | tail -25; echo "--- dziennik"; log | tail -40 | cut -c1-300; echo "--- logcat"; adb logcat -d 2>/dev/null | grep -E "BushClient|FATAL|AndroidRuntime|DEBUG  *:" | cut -c1-260 | tail -40
for f in $(ls $O/*.png | sort -V); do b=$(basename $f .png); convert $f -resize 900x900 -quality 60 x.jpg; echo "OBRAZ $V$T-$b $(base64 -w0 x.jpg)"; done
log | grep -qa "BushClient\] .*modulow" && ! log | grep -qaE "BushClient\] (wylaczony|nie wystartowal|zatrzymany)" && K=TAK || K=NIE; log | grep -qa "logged in with entity id" && Z=TAK || Z=NIE; echo "WYNIK Android $V $T: klient $K, swiat $Z"; [ $K$Z = TAKTAK ]
