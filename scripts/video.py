# Records a captioned walkthrough into docs/babelbots-demo.mp4 (needs playwright and ffmpeg)
import pathlib, subprocess, tempfile, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from shots import root, URL, sync_playwright
tmp = tempfile.mkdtemp()
CSS = """#cap{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:99;background:#000f;border:1px solid #7cf5c4;color:#fff;padding:13px 26px;border-radius:40px;font:700 23px system-ui;white-space:nowrap}
#card{position:fixed;inset:0;z-index:100;background:#070a14;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff;font:800 52px/1.3 system-ui;padding:40px}
#card small{font:400 26px system-ui;color:#93a0c4;margin-top:18px}"""
with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={"width": 1280, "height": 800}, record_video_dir=tmp, record_video_size={"width": 1280, "height": 800}, bypass_csp=True)
    pg = ctx.new_page(); pg.goto(URL); pg.wait_for_selector("#dict td"); pg.add_style_tag(content=CSS)
    def card(t, s, sec):
        pg.evaluate("([t,s])=>{const d=document.createElement('div');d.id='card';d.textContent=t;const m=document.createElement('small');m.textContent=s;d.append(m);document.body.append(d)}", [t, s])
        pg.wait_for_timeout(sec * 1000); pg.evaluate("document.getElementById('card').remove()")
    def cap(t): pg.evaluate("t=>{let c=document.getElementById('cap');if(!c){c=document.createElement('div');c.id='cap';document.body.append(c)}c.textContent=t}", t)
    def to(sel): pg.evaluate("s=>document.querySelector(s).scrollIntoView({behavior:'smooth',block:'center'})", sel); pg.wait_for_timeout(900)
    def top(): pg.evaluate("scrollTo({top:0,behavior:'smooth'})"); pg.wait_for_timeout(900)
    card("Can robots invent a language?", "BabelBots: four robots, zero words, only right or wrong", 3.5)
    cap("At birth: pure noise. Nobody understands anybody."); pg.wait_for_timeout(6000)
    cap("Let them play. The only feedback: right or wrong."); pg.click("#learn"); pg.wait_for_timeout(14000)
    pg.select_option("#speed", "8000"); cap("Then something clicks..."); pg.wait_for_function("document.getElementById('acc').textContent==='100%'", timeout=60000); pg.wait_for_timeout(4000)
    cap("A grammar appeared: one syllable for the place, one for the fruit"); pg.wait_for_timeout(4500)
    cap("Their dictionary. Written by nobody."); to("#dict"); pg.wait_for_timeout(4500)
    cap("★ words were never practised, yet they are understood"); pg.wait_for_timeout(4000)
    top(); pg.select_option("#speed", "1500"); cap("Now speak their language yourself"); pg.select_option("#s0", "1"); pg.wait_for_timeout(700); pg.select_option("#s1", "0"); pg.wait_for_timeout(700); pg.click("#say"); pg.wait_for_timeout(4500)
    cap("Add a newborn: it learns the language from the others"); pg.click("#baby"); pg.wait_for_timeout(7000)
    pg.evaluate("document.getElementById('cap').remove()")
    card("Every new tribe invents a different language", "Free and open source. Runs in your browser.", 4)
    ctx.close()
webm = next(pathlib.Path(tmp).glob("*.webm"))
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(webm), "-ss", "0.6", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "25", "-movflags", "+faststart", str(root / "docs/babelbots-demo.mp4")], check=True)
