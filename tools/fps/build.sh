#!/bin/sh
# Buduje assets/bush-fps.jar. Potrzebne tylko po zmianie BushFps.java.
cd "$(dirname "$0")" && T=$(mktemp -d) && javac --release 8 -Xlint:-options -encoding UTF-8 -d "$T" BushFps.java && printf 'Premain-Class: BushFps\n' > "$T/m.txt" && jar --create --date=2026-01-01T00:00:00Z --file ../../assets/bush-fps.jar --manifest "$T/m.txt" -C "$T" BushFps.class
