# Prywatność w Bush Client

## Najkrócej
Bush Client nie ma telemetrii, reklam ani własnego serwera. Nie wysyła nikomu informacji o tym, w co i kiedy grasz.

## Co jest zapisane na Twoim komputerze
- **Konta:** nick, UUID, skin i tokeny sesji. Tokeny szyfruje system Windows. Hasła launcher nigdy nie widzi, bo wpisujesz je na stronie Microsoftu.
- **Profile gry:** mody, światy, ustawienia i kopie zapasowe.
- **Wygląd i historia:** motywy, skiny, zapisane i odwiedzone serwery, historia uruchomień, statystyki i powiadomienia.
- **Dziennik i raporty błędów:** zapis działania launchera z ostatnich dni.

## Z czym łączy się launcher
- **Microsoft, Xbox i Mojang:** logowanie, pliki gry i zmiana skina.
- **Fabric, Quilt, Forge, NeoForge:** loadery modów. Biblioteki mogą też pochodzić z Maven Central.
- **Adoptium:** Java potrzebna do gry.
- **Modrinth:** wyszukiwanie i pobieranie dodatków. Żeby rozpoznać mody w profilu, launcher wysyła ich sumy kontrolne, a nie same pliki.
- **GitHub:** aktualizacje launchera i galeria motywów.
- **Mojang i Modrinth:** aktualności.
- **Serwery Minecraft z Twojej listy:** launcher pyta je o status, więc widzą Twój adres IP.
- **Discord:** tylko gdy włączysz status. Aplikacja Discord na Twoim komputerze dostaje wersję gry, nazwę profilu i czas gry.

Każda z tych usług widzi Twój adres IP, tak jak przy wejściu na stronę w przeglądarce, i ma własną politykę prywatności.

## Raporty błędów
Raport powstaje na Twoim komputerze i sam się nigdzie nie wysyła. Zawiera wersję systemu i launchera, model procesora, ilość pamięci, listę modów, ustawienia profilu i ostatnie wpisy gry. Tokeny, adresy e-mail i nazwa użytkownika Windows są z niego usuwane. W logach gry może zostać Twój nick i adres serwera, dlatego przejrzyj raport, zanim go komuś wyślesz.

## Jak usunąć dane
- **Konto:** Konta, menu przy koncie, Usuń z launchera.
- **Wszystko:** Ustawienia, Prywatność, Usuń dane.
- **Dostęp po stronie Microsoftu:** cofniesz go na account.live.com/consent/Manage.
