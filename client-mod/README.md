# Bush Client w grze (Minecraft 1.21.4, Fabric)

Klient działający wewnątrz gry. Launcher trzyma gotowy plik `assets/bush-client-mod.jar` u siebie i wskazuje go Fabric przy starcie (`-Dfabric.addMods`), więc folder `mods` zostaje pusty.

- Prawy Shift – menu klienta. C – zoom, K – Szybka gra, B – dodaj znacznik, N – lista znaczników. Każdy klawisz można zmienić.
- Ustawienia: `config/bushclient` w folderze profilu (`profiles/*.json`, `state.json`, własne peleryny w `capes`).
- Nie potrzebuje Fabric API.
- Błąd jednego modułu wyłącza tylko ten moduł. Powód widać w Ustawieniach klienta i w logu gry pod `[BushClient]`.

## Budowanie
`gradle build` (Gradle 8.14, Java 21). Pobiera Minecrafta i Fabric, więc wymaga internetu. Wynik: `build/libs/bush-client-w-grze-1.0.0.jar` – skopiuj go jako `assets/bush-client-mod.jar`.

`bake.py` tworzy czcionki, ikony i logo w `src/main/resources/assets/bushclient`; jest potrzebny tylko przy zmianie grafik.
