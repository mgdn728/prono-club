# Voix off française (homme, voix Piper « tom ») pour la vidéo Instagram PronoClub.
# Usage : python3 voix.py page.html textes.json
#   textes.json = {"s1": "texte lu pendant la scène 1", "s2": "...", ...} (mêmes id que les scènes de la page)
# Le script : 1) fabrique une piste par scène, 2) cale la durée de chaque scène sur sa phrase
# sans descendre sous la durée prévue dans la page (ligne « const D=..., S=[...]; » réécrite), 3) écrit voix.wav à côté de la page.
# Ensuite : python3 rendu.py page.html video sortie.mp4  (rendu.py mélange voix.wav + musique s'il le trouve).
# Installation (une fois par session) : pip install --break-system-packages piper-tts
import json, os, re, subprocess, sys, wave
ICI = os.path.dirname(os.path.abspath(__file__))
MODELE = os.path.join(ICI, 'voix', 'fr_FR-tom-medium.onnx')
VITESSE = '0.82'      # < 1 = plus rapide
AVANT, APRES = 0.2, 0.35  # silence avant / après chaque phrase (s)

page = os.path.abspath(sys.argv[1]); dossier = os.path.dirname(page)
textes = json.load(open(sys.argv[2], encoding='utf-8'))
html = open(page, encoding='utf-8').read()
m = re.search(r"const D=[\d.]+, S=(\[.*?\]);", html)
ancien = json.loads(m.group(1).replace("'", '"'))  # durées prévues par la page = minimum
ids = [x[0] for x in ancien]
S, t, morceaux = [], 0.0, []
for i, sid in enumerate(ids):
    f = os.path.join(dossier, f'v_{sid}.wav')
    subprocess.run([sys.executable, '-m', 'piper', '-m', MODELE, '--length-scale', VITESSE,
                    '--sentence-silence', '0.15', '-f', f], input=textes[sid].encode(), check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    w = wave.open(f); d = w.getnframes() / w.getframerate(); w.close()
    duree = round(max(AVANT + d + APRES + (0.6 if i == len(ids) - 1 else 0), ancien[i][2] - ancien[i][1]), 2)
    morceaux.append((t + AVANT, f))
    S.append([sid, round(t, 2), round(t + duree, 2)]); t += duree
D = round(t, 2)
html = html[:m.start()] + f"const D={D}, S={json.dumps(S).replace('\"', chr(39))};" + html[m.end():]
open(page, 'w', encoding='utf-8').write(html)
# Assemblage de la voix complète
cmd = ['ffmpeg', '-v', 'error', '-y']
for _, f in morceaux: cmd += ['-i', f]
flt = ''.join(f"[{k}]adelay={int(a*1000)}|{int(a*1000)},apad[a{k}];" for k, (a, _) in enumerate(morceaux))
flt += ''.join(f"[a{k}]" for k in range(len(morceaux))) + f"amix=inputs={len(morceaux)}:normalize=0,atrim=0:{D}[v]"
subprocess.run(cmd + ['-filter_complex', flt, '-map', '[v]', '-ar', '44100', '-ac', '1', os.path.join(dossier, 'voix.wav')], check=True)
for _, f in morceaux: os.remove(f)
print('durée', D, 's ·', ' · '.join(f"{a}:{b-c:.1f}s" for a, c, b in S))
