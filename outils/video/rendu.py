# Rendu de la vidéo Instagram PronoClub (1080x1920, 30 i/s) à partir d'une page HTML animée.
# La page doit définir render(t) (t en secondes) et la constante D (durée).
# Usage : python3 rendu.py page.html apercu 2.5 8 14   -> images p_<t>.jpg
#         python3 rendu.py page.html video sortie.mp4  -> vidéo avec la musique (+ voix.wav si présent, voir voix.py)
import asyncio,sys,subprocess,os
from playwright.async_api import async_playwright
ICI=os.path.dirname(os.path.abspath(__file__))
async def main():
  page,mode=os.path.abspath(sys.argv[1]),sys.argv[2]
  async with async_playwright() as p:
    exe='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    b=await p.chromium.launch(executable_path=exe,args=['--no-sandbox','--allow-file-access-from-files'])
    pg=await b.new_page(viewport={'width':1080,'height':1920})
    await pg.goto('file://'+page); await pg.wait_for_timeout(1500)
    D=await pg.evaluate('D')
    if mode=='apercu':
      for t in sys.argv[3:]:
        await pg.evaluate(f'render({float(t)})'); await pg.screenshot(path=os.path.join(os.path.dirname(page),f'p_{t}.jpg'),type='jpeg',quality=70)
    else:
      out=os.path.abspath(sys.argv[3]);tmp=out+'.tmp.mp4'
      ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p',tmp],stdin=subprocess.PIPE)
      for i in range(int(D*30)):
        await pg.evaluate(f'render({i/30})')
        ff.stdin.write(await pg.screenshot(type='jpeg',quality=92))
      ff.stdin.close();assert ff.wait()==0
      voix=os.path.join(os.path.dirname(page),'voix.wav')
      if os.path.exists(voix):  # voix off (voix.py) + musique baissée en fond
        flt=(f'[1:a]volume=0.18,afade=t=out:st={D-1.5}:d=1.5[m];[2:a]volume=1.0[v];'
             f'[m][v]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.89,atrim=0:{D}[a]')
        subprocess.run(['ffmpeg','-v','error','-y','-i',tmp,'-stream_loop','-1','-i',os.path.join(ICI,'musique.m4a'),'-i',voix,
          '-filter_complex',flt,'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','160k','-t',str(D),out],check=True)
      else:
        subprocess.run(['ffmpeg','-v','error','-y','-i',tmp,'-i',os.path.join(ICI,'musique.m4a'),'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','160k','-af',f'afade=t=out:st={D-1.5}:d=1.5','-t',str(D),out],check=True)
      os.remove(tmp);print('ok',out)
    await b.close()
asyncio.run(main())
