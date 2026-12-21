#!/usr/bin/env bash
# Monta a cópia de teste: build de produção com as travas de conta e passe desligadas,
# servida em http://localhost:8790. Fica em /tmp, fora do repositório. NUNCA publicar.
# Uso (da raiz): bash testes/ferramentas/copia_teste.sh
set -e
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
DEST="${DEST:-/tmp/prancheta-teste}"
(cd "$RAIZ/jogo" && python3 build.py >/dev/null)
rm -rf "$DEST" && mkdir -p "$DEST" && cp -r "$RAIZ/app/jogar/." "$DEST/"
python3 - "$DEST/index.html" <<'PY'
import re, sys
p = sys.argv[1]; s = open(p).read()
s2 = s.replace("const PASSE_TRAVA = true", "const PASSE_TRAVA = false", 1)
s2 = re.sub(r"function configurada\(\) \{ return [^}]*\}", "function configurada() { return false; }", s2, count=1)
if s2 == s or "PASSE_TRAVA = false" not in s2 or "function configurada() { return false; }" not in s2:
    sys.exit("Não achei as travas no build; confira PASSE_TRAVA e configurada() no código.")
open(p, "w").write(s2)
PY
pkill -f "http.server 8790" 2>/dev/null || true
(cd "$DEST" && nohup python3 -m http.server 8790 >/dev/null 2>&1 &)
sleep 1
echo "Cópia de teste em $DEST, servindo em http://localhost:8790/index.html (sem conta e sem passe)."
