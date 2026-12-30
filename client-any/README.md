# Bush Client w grze – edycja na każdą wersję

Agent Javy uruchamiany razem z grą (`-javaagent`). Nie potrzebuje Fabric ani Forge i nie zmienia klas Minecrafta: dopisuje jedno wywołanie do funkcji LWJGL, która pokazuje klatkę, i rysuje menu oraz HUD na gotowym obrazie.

- `src/.../boot` – wpięcie w LWJGL 2 (do 1.12.2), GLFW (od 1.13) i SDL3 (od 26.3)
- `Gl.java`, `mc/` – rysowanie przez OpenGL 2.1+ z oddaniem stanu gry
- `Game.java` – dane z gry po oficjalnych nazwach Mojang (`client_mappings`, od 1.14.4; od 26.1 nazwy są jawne)
- `build.py` – menu, edytor i styl są wspólne z `client-mod`; skrypt przenosi je pod inne nazwy
- `tools/Down.java` – bajtkod dla Javy 8 i sprawdzenie, czy używamy tylko metod, które ona ma

Budowanie: `tools/build.sh` (JDK 21, Python z Pillow, biblioteki asm i gson z Gradle). Nie działa z grafiką Vulkan.
