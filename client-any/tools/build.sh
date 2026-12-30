#!/bin/bash
# Buduje assets/bush-any.jar. Potrzebne: JDK 21, python3 z Pillow oraz asm i gson z katalogu lib Gradle (zmienna LIB).
set -e; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS; H=$(cd "$(dirname "$0")/.." && pwd); LIB=${LIB:-/opt/gradle/lib}; T=${T:-/tmp/any}; CP=$LIB/asm-9.8.jar:$LIB/asm-commons-9.8.jar:$LIB/asm-tree-9.8.jar; JH=$(dirname $(dirname $(readlink -f $(which javac))))
rm -rf $T; mkdir -p $T/{stubs,cls,out,t,gson}; python3 $H/build.py $T/src $T/res; javac -nowarn -d $T/stubs $(find $H/tools/stubs -name '*.java')
javac -encoding UTF-8 -nowarn -Xlint:none -XDstringConcat=inline -d $T/cls -cp $T/stubs:$LIB/gson-2.10.jar $(find $T/src -name '*.java')
javac -nowarn -d $T/t -cp $CP $H/tools/Down.java $H/tools/Gson.java; (cd $T/gson && unzip -qo $LIB/gson-2.10.jar 'com/*'); java -cp $T/t:$CP Gson $T/gson $T/cls; java -cp $T/t:$CP Down $T/cls $T/out $JH/lib/ct.sym
python3 $H/tools/jar.py $T/out $T/res $H/../assets/bush-any.jar
