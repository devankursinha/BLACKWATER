# Draws the two home screen icons. Run art/ball.py first: it combs the fuzzy ball.
from playwright.sync_api import sync_playwright
MIC='<rect x="-9" y="-26" width="18" height="30" rx="9" fill="{c}"/><path d="M-18-6a18 18 0 0 0 36 0M0 14v9" fill="none" stroke="{c}" stroke-width="5" stroke-linecap="round"/>'
def art(kind,scale):
    if kind=='troubles':
        import base64;ball=base64.b64encode(open('art/ball.png','rb').read()).decode();w=196*scale          # the picture has a margin around the fur
        face='<path d="M29 50c2.5 4 9.5 4 12 0M59 50c2.5 4 9.5 4 12 0M47 60c1.5 1.7 4.5 1.7 6 0" fill="none" stroke="#3b3358" stroke-width="3" stroke-linecap="round"/>'
        k=w*.89;inner=f'''<defs><radialGradient id="p"><stop stop-color="#ffd2cd"/><stop offset="1" stop-color="#ffd2cd" stop-opacity="0"/></radialGradient><radialGradient id="l"><stop stop-color="#d9c9f8"/><stop offset="1" stop-color="#d9c9f8" stop-opacity="0"/></radialGradient></defs>
        <circle cx="186" cy="30" r="110" fill="url(#p)"/><circle cx="170" cy="190" r="130" fill="url(#l)"/><image href="data:image/png;base64,{ball}" x="{100-w/2}" y="{100-w/2}" width="{w}" height="{w}"/><g transform="translate({100-k/2} {100-k/2}) scale({k/100})">{face}</g>'''
        return '#cfe0fb',inner
    inner=f'''<g transform="translate(100 100) scale({scale})"><circle r="60" fill="none" stroke="#ece6d8" stroke-width="7"/><circle cx="17" cy="-17" r="17" fill="#d9793f"/></g>'''
    return '#0b0d0c',inner
with sync_playwright() as p:
    b=p.chromium.launch()
    for k in ('troubles','itch'):
        for name,size,sc in ((f'{k}-192',192,1.12),(f'{k}-512',512,1.12),(f'{k}-mask',512,.86)):
            bg,inner=art(k,sc); pg=b.new_page(viewport={'width':size,'height':size})
            pg.set_content(f'<style>*{{margin:0}}svg{{display:block}}</style><svg width="{size}" height="{size}" viewBox="0 0 200 200"><rect width="200" height="200" fill="{bg}"/>{inner}</svg>'); pg.screenshot(path=f'public/{name}.png'); pg.close()
    pg=b.new_page(viewport={'width':820,'height':210}); import base64
    pg.set_content('<body style="margin:9px;background:#888;display:flex;gap:9px">'+''.join(f'<img width=190 style="border-radius:42px" src="data:image/png;base64,{base64.b64encode(open(f"public/{n}.png","rb").read()).decode()}">' for n in ('troubles-512','troubles-mask','itch-512','itch-mask'))); pg.screenshot(path='test-out/icons.png'); b.close()
