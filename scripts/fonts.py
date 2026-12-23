"""Optional tool to refresh the committed, renamed OFL subsets after writing new copy.
Pass a directory containing the three upstream TTFs named below. Requires fonttools[woff].
"""
from pathlib import Path
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

sources = [Path("index.html"), *Path("src").rglob("*.ts"), *Path("src").rglob("*.css")]
copy = "".join(f.read_text() for f in sources if f.exists())
copy = "".join(sorted({ch for ch in copy if ord(ch) > 255}))
for src, output, size, chars in [
    ("bakudai", "Shorebrush", 0, "奶蛙傳說白河之晨霧森林粉荒漠沉沒城凝乳雪山腐化地西格瑪神域村家歸途"),
    ("notoseriftc", "Whiteriver", 740, "正在渡過白河"),
    ("notoseriftc", "Shoresong", 760, copy),
    ("notosanstc", "Shoretext", 540, copy),
]:
    font = TTFont(Path(sys.argv[1]) / (src + ".ttf"), recalcTimestamp=False)
    opts = subset.Options()
    opts.name_IDs = ["*"]
    ss = subset.Subsetter(options=opts)
    ss.populate(text=chars)
    ss.subset(font)
    if size:
        instantiateVariableFont(font, {"wght":size}, inplace=True)
    names = font["name"]
    for item in names.names:
        if item.nameID in (1, 3, 4, 6, 16):
            item.string = output.encode(item.getEncoding())
    font.flavor = "woff2"
    font.save(Path("src/ui/fonts") / (output + ".woff2"))
    print(output, len(font.getBestCmap()), "fallback:", "".join(c for c in chars if ord(c) not in font.getBestCmap()))
