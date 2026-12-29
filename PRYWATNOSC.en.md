# Privacy in Bush Client

## In short
Bush Client has no telemetry, no ads and no server of its own. It doesn't tell anyone what you play or when.

## What is stored on your computer
- **Accounts:** username, UUID, skin and session tokens. Windows encrypts the tokens. The launcher never sees your password, because you type it on the Microsoft page.
- **Game profiles:** mods, worlds, settings and backups.
- **Look and history:** themes, skins, saved and visited servers, launch history, statistics and notifications.
- **Log and error reports:** a record of the launcher's work from recent days.

## What the launcher connects to
- **Microsoft, Xbox and Mojang:** sign-in, game files, skin changes and news.
- **Fabric, Quilt, Forge, NeoForge:** mod loaders. Libraries may also come from Maven Central.
- **Adoptium:** the Java the game needs.
- **Modrinth:** searching and downloading add-ons, and news. To recognize mods in a profile, the launcher sends their checksums, not the files.
- **GitHub:** launcher updates and the theme gallery.
- **Minecraft servers on your list:** the launcher asks for their status, so they see your IP address.
- **Discord:** only when you turn on the status. The Discord app on your computer gets the game version, profile name and game time.

Each of these services sees your IP address, just like when you open a website, and has its own privacy policy.

## Error reports
A report is made on your computer and isn't sent anywhere by itself. It contains the system and launcher version, processor model, amount of memory, mod list, profile settings and the last game entries. Tokens, email addresses and your Windows username are removed. Game logs may still contain your in-game name and server address, so look through the report before you send it to anyone.

## How to delete data
- **An account:** Accounts, the menu next to the account, Remove from launcher.
- **Everything:** Settings, Privacy, Delete data.
- **Access on Microsoft's side:** revoke it at account.live.com/consent/Manage.
