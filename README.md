# Bush Client

Launcher Minecraft Java Edition (wszystkie wersje: release, snapshot, beta, alpha) w stylu BUSHSTAR.PL.

## Funkcje
- logowanie Microsoft, wiele kont, konto domyślne, sesje odnawiane same, tokeny szyfrowane przez system
- aktualizacje launchera z GitHub Releases (wersja z instalatora), powiadomienia
- ekran startowy, serwery ze statusem i szybkim dołączaniem, wykresy wydajności, statystyki, aktualności, pomoc
- Discord Rich Presence, język polski i angielski
- rozpoznawanie przyczyn awarii gry, raporty błędów bez danych prywatnych
- profile gry, każdy z osobnym folderem: mody, konfiguracja, światy, resource packi, shadery, pamięć, Java, okno, argumenty
- loadery Fabric, Forge, NeoForge i Quilt dopasowywane do wersji gry
- instalacja z anulowaniem, ponawianiem i sprawdzaniem plików
- kopie zapasowe, eksport i import profili
- Modrinth w launcherze: mody, modpacki, resource packi i shadery z filtrami, stroną projektu i historią wersji
- zależności dodawane same, wykrywanie konfliktów, złego loadera i złej wersji gry, aktualizacje
- własne modpacki w formacie `.mrpack`
- biblioteka skinów z podglądem 3D i ustawianiem skina na koncie Minecraft
- motywy: 7 gotowych, własne, import i eksport, własne tło, tryb jasny i ciemny
- układ menu, skróty klawiszowe, rozmiar interfejsu, tryb wydajności
- automatyczne pobieranie właściwej Javy (8 / 17 / 21 / 25)

## Uruchomienie
```bash
npm install
npm start
```

## Testy
`npm test` sprawdza silnik na lokalnym serwerze udającym Mojang i loadery. Potrzebny jest JDK.

## Budowa pliku .exe
`npm run dist` buduje `dist/BushClient-Setup.exe` i `dist/latest.yml` (działa na Windowsie i Linuksie). `npm run portable` buduje wersję bez instalacji.

Instalator na Windowsie sprawdza `scripts/smoke.ps1`. Podpis cyfrowy: ustaw `CSC_LINK` (certyfikat .pfx) i `CSC_KEY_PASSWORD`. Bez certyfikatu Windows pokaże ostrzeżenie SmartScreen.

Parametry instalatora: `/S` (bez okna), `--dir="ŚCIEŻKA"`. Dziennik: `%TEMP%\BushClient-Setup.log`.
Na GitHubie: wypchnij tag, np. `git tag v2.0.0 && git push origin v2.0.0`. Workflow zbuduje `.exe` i doda je do Release.

## Strona internetowa
Folder `site/` to gotowa strona launchera. Działa na każdym hostingu plików, bez serwera i bazy danych.
- Przycisk pobiera `BushClient-Setup.exe` z najnowszego wydania na GitHubie. Repozytorium i nazwę pliku zmienisz w pierwszych wierszach `site/app.js`.
- Tło to świat 3D z `site/world.js` (zwykłe WebGL, bez bibliotek). Bez WebGL pokazuje się obraz `site/img/swiat.webp`.
- W świecie można kopać, budować i szukać pięciu skarbów. Osiągnięcia i dźwięk zapisują się w przeglądarce gościa, a przymierzalnia skinów niczego nie wysyła.
- `site/demo/` to pokaz launchera: interfejs z `src/` z przykładowymi danymi z `preview.js`.
- `npm run site` wpisuje do strony numer wersji, listę zmian i politykę prywatności.
- GitHub Pages: w ustawieniach repozytorium wybierz Pages, Source: GitHub Actions. Strona wyjdzie po każdej zmianie w `site/` na gałęzi `main`.

## Pliki
- `main.js` – okno, logowanie i polecenia dla interfejsu
- `boot.js` – wybiera rolę: launcher, instalator albo deinstalator
- `setup/` – instalator: `core` (pliki, sumy, cofanie zmian), `win` (rejestr i skróty), `main` (okno), `ui/` (ekrany)
- `client-any/` – Bush Client w grze na każdą wersję (agent Javy, bez modów); `client-any/tools/build.sh` buduje `assets/bush-any.jar`
- `client-mod/` – Bush Client w grze (mod Fabric 1.21.4, źródła i instrukcja budowania), `engine/ingame.js` – podanie klienta grze przy starcie (nic nie trafia do folderu modów)
- `engine/fps.js`, `engine/fpsmeter.js` – FPS Boost: dobór modów, ustawienia grafiki, wyniki licznika
- `tools/fps/` – licznik klatek w Javie; po zmianie uruchom `tools/fps/build.sh` (tworzy `assets/bush-fps.jar`)
- `engine/` – silnik: `net` (pobieranie), `install` (wersje i Java), `loaders`, `launch`, `profiles` (profile i kopie), `modpack`, `modrinth`, `servers`, `monitor`, `discord`, `news`, `content` (dodatki i zgodność), `meta` (opisy modów i porównywanie wersji), `zip`
- `src/app.js` – interfejs, `src/profiles.js` – profile i wersje, `src/addons.js` – mody, paczki, shadery i biblioteka, `src/account.js` – konta, powiadomienia i ustawienia, `src/extra.js` – start, serwery, wydajność, pomoc, `src/theme.js` – motywy, `src/i18n.js` – tłumaczenia, `src/scene.js` – tła, `src/skins.js` – skiny i podgląd 3D, `src/styles.css` – wygląd
- `src/help.js`, `src/helpdata.js` – Centrum pomocy: wygląd i działanie oraz treść artykułów po polsku i angielsku
- `config.json` – ustawienia launchera: `discordInvite` (zaproszenie na Discord pokazywane w Pomocy), `supportEmail` (adres do kontaktu), `newsUrl` (JSON z aktualnościami), `msClientId`, `updateRepo`

Podgląd 3D korzysta z biblioteki skinview3d (MIT), a opisy projektów z marked (MIT) i DOMPurify (Apache-2.0 / MPL-2.0).

## Własny identyfikator logowania Microsoft
Dopóki `msClientId` w `config.json` jest pusty, launcher używa publicznego identyfikatora klienta Minecrafta. Przed udostępnieniem launchera innym zarejestruj własną aplikację:
1. Azure Portal, App registrations, New registration. Typ kont: osobiste konta Microsoft. Redirect URI: Public client/native, `http://localhost`.
2. W Authentication włącz „Allow public client flows”.
3. Poproś Mojang o dostęp do API Minecrafta dla swojego identyfikatora (formularz jest opisany na help.minecraft.net). Bez zgody logowanie kończy się błędem 403.
4. Wpisz Application (client) ID w `msClientId`. Logowanie zacznie otwierać się w przeglądarce, z PKCE. Zapisane konta trzeba będzie zalogować ponownie, gdy stara sesja wygaśnie.

## Wydanie nowej wersji
1. Zmień `version` w `package.json` i dopisz zmiany w `CHANGELOG.md`.
2. `git tag v2.3.0 && git push origin v2.3.0`
3. GitHub Actions zbuduje i sprawdzi `BushClient-Setup.exe` oraz `latest.yml`. Z tego pliku launcher wie o aktualizacji i zna sumę kontrolną instalatora.

## Discord Rich Presence
Utwórz aplikację na discord.com/developers, nazwij ją „Bush Client” i wpisz jej Application ID w `discordId` w `config.json`. Gracz może też podać własny w Ustawieniach. Status jest domyślnie wyłączony.

## Tłumaczenia
Interfejs jest pisany po polsku, a pliki `lang/*.json` zamieniają teksty na inne języki. Kluczem jest polski tekst, `{0}` oznacza wstawianą wartość. Nowy język: skopiuj `lang/en.json` jako np. `lang/de.json`, zmień `_name` i `_locale`, przetłumacz wartości. Launcher sam doda go do listy. Plik można też wrzucić do `.bushlauncher/lang`.

## Galeria motywów
`themes/index.json` z głównej gałęzi repo. Dopisz motyw, a pojawi się w launcherach graczy bez aktualizacji programu.

## Nowa zakładka
Dodaj nazwę do `TABS` w `src/app.js`, ikonę do `I`, sekcję `p-nazwa` w `src/index.html` i funkcję w `pages` własnego pliku, tak jak w `src/extra.js`.
