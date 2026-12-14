#!/bin/sh
# Rebuild the handwriting font subsets (run from the repo root; needs fonttools + brotli).
# Sources (SIL OFL 1.1): google/fonts ofl/zcoolkuaile/ZCOOLKuaiLe-Regular.ttf, ofl/patrickhand/PatrickHand-Regular.ttf
python3 - <<'PY'
import glob
txt=''.join(open(f,encoding='utf8').read() for f in glob.glob('docs/**/*.md',recursive=True)+glob.glob('src/**/*.js*',recursive=True))
open('/tmp/cjk.txt','w').write(''.join(sorted(set(c for c in txt if ord(c)>0x2000)|set('，。、；：？！“”‘’（）《》【】……—·'))))
PY
pyftsubset ZCOOLKuaiLe-Regular.ttf --text-file=/tmp/cjk.txt --unicodes="U+0020-007E" --flavor=woff2 --output-file=src/assets/fonts/ZcoolKuaile-subset.woff2
pyftsubset 'PatrickHand-Regular.ttf' --unicodes="U+0020-007E,U+00A0-00FF,U+2010-2027,U+2190-2193,U+2665" --flavor=woff2 --layout-features='*' --output-file=src/assets/fonts/PatrickHand-subset.woff2
