# 字体子集：只留页面用到的字。朱雀仿宋、思源宋体（Noto Serif SC）都是 OFL
import re,os,base64,sys,glob
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
here=os.path.dirname(os.path.abspath(__file__)); ZQ=os.environ.get('ZHUQUE',here+'/fonts/ZhuqueFangsong-Regular.ttf'); NS=os.environ.get('NOTOSERIF','C:/Windows/Fonts/NotoSerifSC-VF.ttf')
txt=open(here+'/index.html',encoding='utf8').read()+''.join(open(f,encoding='utf8').read() for f in glob.glob(here+'/js/*.js') if 'stars' not in f)
chars=sorted(set(c for c in txt if ord(c)>32)|set('0123456789:% 一二三四五六七八九十'))
css=''
for fam,src,out in [('Zhuque Fangsong',ZQ,'zq'),('Noto Serif SC Sub',NS,'ns')]:
    f=TTFont(src); o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','palt','locl','vert','tnum']; o.name_IDs=['*']; o.notdef_outline=True
    s=subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(f)
    miss=[c for c in chars if ord(c)>0x2e00 and ord(c) not in f.getBestCmap()]
    if 'fvar' in f: f=instancer.instantiateVariableFont(f,{'wght':430})
    f.flavor='woff2'; p=f'{here}/fonts/{out}.woff2'; f.save(p); b=open(p,'rb').read(); print(fam,len(b)//1024,'KB 缺字',''.join(miss))
    css+=f"@font-face{{font-family:'{fam}';src:url(data:font/woff2;base64,{base64.b64encode(b).decode()}) format('woff2');font-display:swap}}\n"
open(here+'/fonts/fonts.css','w',encoding='utf8').write(css)
