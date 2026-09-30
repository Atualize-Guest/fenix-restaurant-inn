"""
Gera src/images.ts e as miniaturas da galeria a partir de public/fotos-fenix/<categoria>/.

Uso (na raiz do projeto):  python scripts/gerar-galeria.py

- Mantém a ordem já definida em src/images.ts; fotos novas entram no fim.
- Remove duplicatas byte-a-byte (a mesma foto salva com dois nomes aparecia
  duas vezes no carrossel).
- Miniaturas (400px de largura, WebP q80) vão para public/fotos-fenix/thumbs/.
  Só servem aos thumbs do carrossel; a foto principal e o lightbox continuam
  usando o arquivo original, sem perda.
"""
import hashlib, json, os, re
from PIL import Image

PUB = 'public/fotos-fenix'
CATEGORIAS = ['quartos', 'piscina', 'comida-cafe-almoco']
LARGURA_THUMB = 400

ordem_atual = {}
if os.path.exists('src/images.ts'):
    ts = open('src/images.ts', encoding='utf-8').read()
    for cat, corpo in re.findall(r'"([\w-]+)": \[(.*?)\]', ts):
        ordem_atual[cat] = [os.path.splitext(n)[0] for n in re.findall(r'"(.*?)"', corpo)]

saida = {}
for cat in CATEGORIAS:
    arquivos = [f for f in os.listdir(f'{PUB}/{cat}') if f.lower().endswith(('.webp', '.jpg', '.jpeg', '.png'))]
    pos = {base: i for i, base in enumerate(ordem_atual.get(cat, []))}
    arquivos.sort(key=lambda f: (pos.get(os.path.splitext(f)[0], 10**6), f))

    vistos, lista = set(), []
    for f in arquivos:
        h = hashlib.md5(open(f'{PUB}/{cat}/{f}', 'rb').read()).hexdigest()
        if h in vistos:
            print(f'  duplicata ignorada: {cat}/{f}')
            continue
        vistos.add(h)
        lista.append(f)

        thumb = f'{PUB}/thumbs/{cat}/{os.path.splitext(f)[0]}.webp'
        if not os.path.exists(thumb):
            os.makedirs(os.path.dirname(thumb), exist_ok=True)
            im = Image.open(f'{PUB}/{cat}/{f}').convert('RGB')
            if im.width > LARGURA_THUMB:
                im = im.resize((LARGURA_THUMB, round(im.height * LARGURA_THUMB / im.width)), Image.LANCZOS)
            im.save(thumb, 'WEBP', quality=80, method=6)
    saida[cat] = lista
    print(f'{cat}: {len(lista)} fotos')

linhas = ['// Gerado por scripts/gerar-galeria.py — não editar à mão.',
          'export const IMAGES: Record<string, string[]> = {']
for cat, lista in saida.items():
    linhas.append(f'  {json.dumps(cat)}: {json.dumps(lista, ensure_ascii=False)},')
linhas.append('};')
open('src/images.ts', 'w', encoding='utf-8', newline='\n').write('\n'.join(linhas) + '\n')
