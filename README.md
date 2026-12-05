# BushLauncher

Launcher Minecraft Java Edition (wszystkie wersje: release, snapshot, beta, alpha) w stylu BUSHSTAR.PL.

## Funkcje
- logowanie Microsoft (zapamiętywanie sesji)
- lista wszystkich wersji z oficjalnego manifestu Mojang, wyszukiwarka, filtry
- automatyczne pobieranie właściwej Javy (8 / 17 / 21 / 25) dla wybranej wersji
- pasek postępu pobierania i sprawdzania plików, przydział RAM, folder gry, folder mods
- własna belka okna, wygląd zgodny z projektem (`src/styles.css`)

## Uruchomienie lokalnie
```bash
npm install
npm start
```

## Budowa pliku .exe
Lokalnie na Windowsie:
```bash
npm run dist
```
Gotowe pliki trafią do `dist/` (instalator + wersja portable).

## Publikacja na GitHubie (automatyczny build .exe)
```bash
git init
git add .
git commit -m "BushLauncher 1.0.0"
git branch -M main
git remote add origin https://github.com/TWOJ_LOGIN/BushLauncher.git
git push -u origin main

# wydanie z plikami .exe:
git tag v1.0.0
git push origin v1.0.0
```
Workflow `.github/workflows/build.yml` zbuduje `.exe` na Windowsie i dołączy je do Release.

## Konfiguracja
- `config.json` – nazwa serwera, nicki znajomych w pasku „online”, opcjonalny `newsUrl` (JSON z newsami)
- `assets/hero.jpg` – wrzuć własne tło głównej karty (nadpisuje `hero.svg`)
- `assets/icon.png` – ikona aplikacji (min. 256×256)
