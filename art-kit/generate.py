"""Gera as artes do Cornerling no ComfyUI, a partir do prompts.json, e deixa cada uma em pixel art pronta para o jogo.

Uso (com o ComfyUI aberto):
    python generate.py
    python generate.py --only dragon --skip-existing
    python generate.py --name dragon/baby/wing --seed-offset 1

Sem ComfyUI, só o acabamento de imagens feitas em outra IA (pasta com dragon/baby/head.png, thing/coin.png...):
    python generate.py --finish minhas-imagens

Só usa a biblioteca padrão do Python e o Pillow (que já vem com o ComfyUI).
"""

import argparse
import copy
import io
import json
import time
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
INK = (0x1A, 0x1C, 0x2C)


# ---------- conversa com o ComfyUI ----------

def post(server: str, path: str, data: dict) -> dict:
    req = urllib.request.Request(f"{server}{path}", data=json.dumps(data).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())


def get(server: str, path: str) -> bytes:
    with urllib.request.urlopen(f"{server}{path}") as res:
        return res.read()


def upload(server: str, image: Image.Image, name: str) -> str:
    """Manda uma imagem para o ComfyUI (pasta input) e devolve o nome com que ele a guardou."""
    data = io.BytesIO()
    image.save(data, "PNG")
    mark = uuid.uuid4().hex
    body = (
        f'--{mark}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n'
        f'--{mark}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\nContent-Type: image/png\r\n\r\n'
    ).encode() + data.getvalue() + f"\r\n--{mark}--\r\n".encode()
    req = urllib.request.Request(f"{server}/upload/image", data=body, headers={"Content-Type": f"multipart/form-data; boundary={mark}"})
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())["name"]


def follow_lines(wf: dict, name: str, strength: float, until: float, controlnet: str) -> None:
    """Segue o contorno do desenho do jogo, para cada peça encaixar nas outras."""
    wf["20"] = {"class_type": "LoadImage", "inputs": {"image": name}}
    wf["21"] = {"class_type": "ControlNetLoader", "inputs": {"control_net_name": controlnet}}
    wf["22"] = {
        "class_type": "ControlNetApplyAdvanced",
        "inputs": {"positive": ["6", 0], "negative": ["7", 0], "control_net": ["21", 0], "image": ["20", 0], "strength": strength, "start_percent": 0, "end_percent": until},
    }
    wf["3"]["inputs"]["positive"], wf["3"]["inputs"]["negative"] = ["22", 0], ["22", 1]


def redraw_area(wf: dict, image: str, mask: str, strength: float) -> None:
    """Parte de uma imagem pronta e redesenha só a área branca da máscara (olho e boca, por exemplo)."""
    wf["30"] = {"class_type": "LoadImage", "inputs": {"image": image}}
    wf["31"] = {"class_type": "LoadImageMask", "inputs": {"image": mask, "channel": "red"}}
    wf["32"] = {"class_type": "VAEEncode", "inputs": {"pixels": ["30", 0], "vae": ["4", 2]}}
    wf["33"] = {"class_type": "SetLatentNoiseMask", "inputs": {"samples": ["32", 0], "mask": ["31", 0]}}
    wf["3"]["inputs"]["latent_image"] = ["33", 0]
    wf["3"]["inputs"]["denoise"] = strength
    del wf["5"]


def generate(args: argparse.Namespace, workflow: dict, entry: dict, raw: Path, seed: int) -> Image.Image:
    wf = copy.deepcopy(workflow)
    size = tuple(entry["render"])
    wf["4"]["inputs"]["ckpt_name"] = args.checkpoint
    wf["5"]["inputs"]["width"], wf["5"]["inputs"]["height"] = size
    wf["6"]["inputs"]["text"] = entry["prompt"]
    wf["7"]["inputs"]["text"] = entry["negative"]
    wf["3"]["inputs"]["seed"] = seed
    flat = entry["name"].replace("/", "_")
    wf["9"]["inputs"]["filename_prefix"] = f"workcompanion_{flat}"
    if entry.get("control"):
        lines = Image.open(HERE / entry["control"]["image"]).convert("RGB")
        follow_lines(wf, upload(args.server, lines, f"wc_{flat}_lines.png"), entry["control"]["strength"], entry["control"]["until"], args.controlnet)
    base = mask = None
    if entry.get("from"):
        source = raw / f"{entry['from']['name']}.png"
        if not source.exists():
            raise SystemExit(f"Falta {source}: gere {entry['from']['name']} primeiro.")
        base = Image.open(source).convert("RGB").resize(size, Image.LANCZOS)
        mask = Image.open(HERE / entry["from"]["mask"]).convert("RGB")
        redraw_area(wf, upload(args.server, base, f"wc_{flat}_base.png"), upload(args.server, mask, f"wc_{flat}_mask.png"), args.strength or entry["from"]["strength"])
    prompt_id = post(args.server, "/prompt", {"prompt": wf})["prompt_id"]
    while True:
        history = json.loads(get(args.server, f"/history/{prompt_id}"))
        if prompt_id in history:
            break
        time.sleep(1)
    if not history[prompt_id]["outputs"].get("9"):
        raise SystemExit(f"O ComfyUI não gerou {entry['name']}: {history[prompt_id].get('status')}")
    image = history[prompt_id]["outputs"]["9"]["images"][0]
    query = urllib.parse.urlencode({"filename": image["filename"], "subfolder": image["subfolder"], "type": image["type"]})
    result = Image.open(io.BytesIO(get(args.server, f"/view?{query}"))).convert("RGB")
    # Fora da máscara, os pixels originais: ir e voltar do modelo altera de leve a imagem inteira.
    return Image.composite(result, base, mask.convert("L")) if base else result


# ---------- acabamento em pixel art ----------

def cut_background(image: Image.Image, tolerance: int, top_only: bool) -> Image.Image:
    """Apaga o fundo liso, a partir das bordas. Se a imagem já vier transparente, não mexe."""
    image = image.convert("RGBA")
    if image.getchannel("A").getextrema()[0] < 128:
        return image
    rgb, (w, h) = image.convert("RGB"), image.size
    key = (255, 0, 255) if rgb.getpixel((1, 1)) != (255, 0, 255) else (0, 255, 0)
    step = max(1, min(w, h) // 40)
    seeds = [(x, 0) for x in range(0, w, step)]
    if not top_only:
        seeds += [(x, h - 1) for x in range(0, w, step)] + [(x, y) for y in range(0, h, step) for x in (0, w - 1)]
    corner = rgb.getpixel((1, 1))
    flooded = rgb.copy()
    for seed in seeds:
        here = flooded.getpixel(seed)
        # Só parte de pontos parecidos com o canto: o desenho pode encostar na borda.
        if here != key and sum(abs(a - b) for a, b in zip(rgb.getpixel(seed), corner)) <= tolerance * 2:
            ImageDraw.floodfill(flooded, seed, key, thresh=tolerance)
    r, g, b = ImageChops.difference(flooded, Image.new("RGB", (w, h), key)).split()
    alpha = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v else 0)
    # Come a franja que o fundo deixa em volta do desenho.
    image.putalpha(alpha.filter(ImageFilter.MinFilter(5)) if min(w, h) > 200 else alpha)
    return image


def shrink(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    """Reduz pela média, sem deixar a cor do fundo vazar para a borda."""
    r, g, b, a = image.split()
    channels = [ImageChops.multiply(c, a).resize(size, Image.BOX) for c in (r, g, b)]
    small = a.resize(size, Image.BOX)
    out = Image.new("RGBA", size)
    src, alpha, dst = [c.load() for c in channels], small.load(), out.load()
    for y in range(size[1]):
        for x in range(size[0]):
            v = alpha[x, y]
            if v >= 128:
                dst[x, y] = tuple(min(255, c[x, y] * 255 // v) for c in src) + (255,)
    return out


def to_palette(image: Image.Image, palette: list[tuple[int, int, int]]) -> None:
    px = image.load()
    for y in range(image.height):
        for x in range(image.width):
            r, g, b, a = px[x, y]
            if a:
                # Distância de cor que pesa como o olho vê (aproximação "redmean").
                def far(c: tuple[int, int, int]) -> float:
                    m = (r + c[0]) / 2
                    return (2 + m / 256) * (r - c[0]) ** 2 + 4 * (g - c[1]) ** 2 + (2 + (255 - m) / 256) * (b - c[2]) ** 2
                px[x, y] = min(palette, key=far) + (255,)


def add_outline(image: Image.Image) -> None:
    """Refaz o contorno de 1 pixel, que some na redução."""
    alpha, px, (w, h) = image.getchannel("A").load(), image.load(), image.size
    for y in range(h):
        for x in range(w):
            if alpha[x, y] and any(not (0 <= i < w and 0 <= j < h) or not alpha[i, j] for i, j in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))):
                px[x, y] = INK + (255,)


def finish(image: Image.Image, entry: dict, palette: list[tuple[int, int, int]], tolerance: int) -> Image.Image:
    size = (entry["width"], entry["height"])
    if entry["background"] != "transparent":
        # Cenário: corta o centro na proporção certa e reduz.
        ratio, (w, h) = size[0] / size[1], image.size
        cw, ch = min(w, round(h * ratio)), min(h, round(w / ratio))
        left, top = (w - cw) // 2, (h - ch) // 2
        image = image.crop((left, top, left + cw, top + ch))
        image = cut_background(image, tolerance, True) if entry["background"] == "transparent-top" else image.convert("RGB").convert("RGBA")
        out = shrink(image, size)
        to_palette(out, palette)
        return out
    cut = cut_background(image, tolerance, False)
    box = cut.getchannel("A").getbbox()
    if not box or (box[2] - box[0]) * (box[3] - box[1]) < 0.01 * cut.width * cut.height:
        raise ValueError("não achei o desenho: o fundo precisa ser liso e diferente dele")
    # O desenho ocupa a mesma caixa que o original do jogo, para o ponto de apoio continuar certo.
    x, y, w, h = entry["box"]
    small = shrink(cut.crop(box), (w, h))
    to_palette(small, palette)
    if entry["outline"]:
        add_outline(small)
    out = Image.new("RGBA", size)
    out.paste(small, (x, y))
    return out


# ---------- comando ----------

def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", default=str(HERE.parent / "assets"), help="pasta assets do jogo (padrão: ../assets)")
    ap.add_argument("--server", default="http://127.0.0.1:8188")
    ap.add_argument("--checkpoint", default="sd_xl_base_1.0.safetensors")
    ap.add_argument("--controlnet", default="controlnet_scribble_sdxl_xinsir.safetensors")
    ap.add_argument("--only", choices=["dragon", "item", "home", "treat", "thing", "fx", "icon", "bg"])
    ap.add_argument("--name", help="só as artes cujo nome contém este texto")
    ap.add_argument("--skip-existing", action="store_true")
    ap.add_argument("--seed-offset", type=int, default=0)
    ap.add_argument("--strength", type=float, help="quanto muda a área redesenhada das artes que partem de outra (0 a 1)")
    ap.add_argument("--tolerance", type=int, default=90, help="quanto o fundo pode variar de cor; diminua se ele comer o desenho")
    ap.add_argument("--finish", help="não gera nada: só dá acabamento às imagens desta pasta")
    args = ap.parse_args()

    entries = json.loads((HERE / "prompts.json").read_text(encoding="utf-8"))
    palette = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in json.loads((HERE / "palette.json").read_text(encoding="utf-8"))]
    workflow = json.loads((HERE / "comfyui-workflow-api.json").read_text(encoding="utf-8"))
    picks = json.loads((HERE / "seeds.json").read_text(encoding="utf-8"))
    out, raw, done, failed = Path(args.out), HERE / "raw", 0, []
    for entry in entries:
        name = entry["name"]
        if (args.only and entry["kind"] != args.only) or (args.name and args.name not in name):
            continue
        target = out / f"{name}.png"
        if args.skip_existing and target.exists():
            continue
        if args.finish:
            found = [f for f in (Path(args.finish) / f"{name}{ext}" for ext in (".png", ".webp", ".jpg", ".jpeg")) if f.exists()]
            if not found:
                continue
            image = Image.open(found[0])
        else:
            print(f"gerando {name} ({entry['note']})")
            image = generate(args, workflow, entry, raw, entry["seed"] + picks.get(name, 0) + args.seed_offset)
            # A original fica guardada: as outras cabeças partem dela, e dá para refazer o acabamento.
            (raw / f"{name}.png").parent.mkdir(parents=True, exist_ok=True)
            image.save(raw / f"{name}.png")
        try:
            result = finish(image, entry, palette, args.tolerance)
        except ValueError as e:
            failed.append(f"{name}: {e}")
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        result.save(target)
        done += 1
    print(f"{done} arte(s) em {out}")
    for f in failed:
        print("ERRO", f)
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
