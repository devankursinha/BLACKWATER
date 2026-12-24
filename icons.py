# Draws the two home screen icons.
from playwright.sync_api import sync_playwright
MIC='<rect x="-9" y="-26" width="18" height="30" rx="9" fill="{c}"/><path d="M-18-6a18 18 0 0 0 36 0M0 14v9" fill="none" stroke="{c}" stroke-width="5" stroke-linecap="round"/>'
def art(kind,scale):
    if kind=='troubles':
        # a wobbly blob with a face that is a little bit cross, and the mic for a nose
        inner=f'''<g transform="translate(100 102) scale({scale})">
        <path d="M4-66C40-70 70-42 68-4 66 36 40 66 0 66-42 66-70 38-67-2-65-40-36-62 4-66z" fill="#231942"/>
        <path d="M-36-22l18 7M36-22l-18 7" stroke="#ffc93c" stroke-width="8" stroke-linecap="round"/><circle cx="-24" cy="2" r="7" fill="#fff"/><circle cx="24" cy="2" r="7" fill="#fff"/>
        <path d="M-20 34c12-13 28-13 40 0" fill="none" stroke="#ff5a3c" stroke-width="9" stroke-linecap="round"/></g>'''
        return '#ffc93c',inner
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
