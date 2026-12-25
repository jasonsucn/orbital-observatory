# -*- coding: utf-8 -*-
"""Compose ORBITAL contact sheets from the final screenshots (Pillow)."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import math

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "shots"
OUT = ROOT / "docs"
BG = (6, 3, 15)
IVORY = (255, 246, 232)
GOLD = (255, 196, 107)
ROSE = (255, 143, 181)
CYAN = (127, 231, 255)
DIM = (170, 156, 148)

def font(name, size):
    candidates = {
        "serif": [r"C:\Windows\Fonts\STZHONGS.TTF", r"C:\Windows\Fonts\simsun.ttc"],
        "sans": [r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\msyhbd.ttc", r"C:\Windows\Fonts\simhei.ttf"],
        "mono": [r"C:\Windows\Fonts\consola.ttf", r"C:\Windows\Fonts\consolab.ttf"],
    }[name]
    for p in candidates:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            continue
    return ImageFont.load_default()

def make_bg(w, h):
    img = Image.new("RGB", (w, h), BG)
    # soft nebula glow behind header
    glow = Image.new("RGB", (w, h), (0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for cx, cy, r, col in [(w * .82, -h * .08, int(w * .38), (70, 24, 42)), (w * .12, h * .04, int(w * .3), (36, 16, 56)), (w * .5, h * 1.02, int(w * .4), (18, 22, 58))]:
        gd.ellipse((cx - r, cy - r * .6, cx + r, cy + r * .6), fill=col)
    glow = glow.filter(ImageFilter.GaussianBlur(int(w * .042)))
    img = Image.blend(img, Image.blend(img, glow, .85), .72)
    return img

def paste_rounded(img, tile, x, y, radius=18):
    w, h = tile.size
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=radius, fill=255)
    img.paste(tile, (x, y), mask)

def fit_cover(tile, tw, th):
    iw, ih = tile.size
    scale = max(tw / iw, th / ih)
    nw, nh = int(iw * scale + .5), int(ih * scale + .5)
    t = tile.resize((nw, nh), Image.LANCZOS)
    l, top = (nw - tw) // 2, (nh - th) // 2
    return t.crop((l, top, l + tw, top + th))

def tile_border(img, x, y, w, h, radius=18, color=(255, 226, 196), alpha=62):
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.rounded_rectangle((x, y, x + w - 1, y + h - 1), radius=radius, outline=color + (alpha,), width=1)
    return Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")

def draw_header(img, W, kicker, title, subtitle, right):
    d = ImageDraw.Draw(img)
    M = 64
    d.rectangle((M, 50, M + 44, 52), fill=GOLD)
    d.text((M + 58, 38), kicker, font=font("mono", 17), fill=GOLD)
    d.text((M, 68), title, font=font("serif", 52), fill=IVORY)
    d.text((M, 138), subtitle, font=font("sans", 19), fill=DIM)
    # right-side marks
    d.text((W - M, 52), right, font=font("mono", 15), fill=(255, 233, 198), anchor="ra")
    d.text((W - M, 78), "ORBITAL OBSERVATORY · 2026", font=font("mono", 12), fill=(150, 134, 128), anchor="ra")
    d.line((M, 182, W - M, 182), fill=(66, 48, 44), width=1)

def footer(img, W, H, left, right):
    d = ImageDraw.Draw(img)
    M = 64
    d.line((M, H - 58, W - M, H - 58), fill=(52, 38, 36), width=1)
    d.text((M, H - 42), left, font=font("sans", 13), fill=(158, 140, 130))
    d.text((W - M, H - 42), right, font=font("sans", 13), fill=(158, 140, 130), anchor="ra")

# ───────────── desktop contact sheet ─────────────
def desktop():
    tiles = [
        ("final-01-hero.png", "01  SEE EVERYTHING", "主视觉 · 黑曜石引力核 / 熔金吸积数据盘 / 可拖动星空"),
        ("final-02-atlas.png", "02  SIGNAL ATLAS", "142 节点三维信号星图 · 自动旋转 / 悬停追踪 / 点击深潜"),
        ("final-02b-atlas-product.png", "03  SIGNAL ATLAS · PRODUCT", "领域筛选 · 邻近连线 · 实时信号档案与趋势图"),
        ("final-03-deck-sense.png", "04  ORBITAL DECK · SENSE", "数据涌入观测镜 · 四臂螺旋流 / 信号 Surge 注入"),
        ("final-04-deck-reason.png", "05  ORBITAL DECK · REASON", "自然语言提问 · 信号综合 / 置信度 / 证据链"),
        ("final-05-deck-act.png", "06  ORBITAL DECK · ACT", "自动 Playbook · 五节点流程 / 实时状态 / 结果揭示"),
        ("final-06-scale.png", "07  SCALE", "规模即确定性 · 巨型指标 / 望远镜探针 / 数字计数"),
        ("final-07-access.png", "08  ACCESS", "入场预约 · 观测站表单与真实校验状态"),
        ("final-08-access-success.png", "09  ACCESS · SIGNAL RECEIVED", "日冕耀斑庆祝态 · 粒子爆发 / 多重脉冲环 / 成功回执"),
    ]
    M, GAP, TW, TH = 64, 24, 600, 375
    cols, rows = 3, 3
    W = M * 2 + cols * TW + (cols - 1) * GAP
    label_h = 58
    header_h = 196
    H = header_h + rows * (TH + label_h) + (rows - 1) * GAP + 92
    img = make_bg(W, H)
    draw_header(img, W, "ORBITAL  /  SEE EVERYTHING", "ORBITAL · 星穹观测台", "01 图设计理念 → 真实交互页面  ·  五幕滚动叙事  ·  WebGL 实时天体 / 粒子 / 音频", "DESKTOP  ·  1440 × 900  ·  9 SCENES")
    for i, (fn, title, sub) in enumerate(tiles):
        r, c = divmod(i, cols)
        x = M + c * (TW + GAP)
        y = header_h + r * (TH + label_h + GAP)
        tile = fit_cover(Image.open(SHOTS / fn).convert("RGB"), TW, TH)
        paste_rounded(img, tile, x, y)
        img = tile_border(img, x, y, TW, TH)
        d = ImageDraw.Draw(img)
        d.text((x + 2, y + TH + 11), title, font=font("mono", 16), fill=(255, 233, 198))
        d.text((x + 2, y + TH + 34), sub, font=font("sans", 15), fill=(172, 155, 147))
    footer(img, W, H, "ORBITAL · 单文件交付 · 零外部依赖 · 自托管字体 / WebGL1 / Canvas2D / Web Audio", "FICTIONAL METRICS & CUSTOMERS · CONCEPT DEMO")
    img.save(OUT / "contact-sheet-desktop.png", optimize=True)
    print("desktop", img.size)

# ───────────── mobile contact sheet ─────────────
def mobile():
    tiles = [
        ("final-m-hero.png", "01  HERO", "黑曜石日食 · SEE EVERYTHING"),
        ("final-m-menu.png", "02  INDEX", "移动端观测台目录 · 焦点管理"),
        ("final-m-atlas-stage.png", "03  SIGNAL ATLAS", "可拖动 142 节点星图 · 领域筛选"),
        ("final-m-deck-sense.png", "04  SENSE", "螺旋流 Scope · Surge 注入"),
        ("final-m-deck-reason.png", "05  REASON", "提问 / 芯片 · 信号综合卡"),
        ("final-m-deck-act.png", "06  ACT", "Playbook 运行 · 结果揭示"),
        ("final-m-scale.png", "07  SCALE", "三项巨型指标 · 探针读数"),
        ("final-m-access.png", "08  ACCESS", "观测站入场表单"),
        ("final-m-access-success.png", "09  RECEIVED", "信号接收 · 庆祝态"),
    ]
    M, GAP, TW, TH = 56, 22, 296, 640
    cols, rows = 5, 2
    W = M * 2 + cols * TW + (cols - 1) * GAP
    label_h = 62
    header_h = 190
    H = header_h + rows * (TH + label_h) + GAP + 92
    img = make_bg(W, H)
    draw_header(img, W, "ORBITAL  /  HANDHELD OBSERVATORY", "ORBITAL · 星穹观测台 — Mobile", "390 × 844  ·  390 宽移动端叙事  ·  触控目标 / 菜单 / 表单 / 可读性全部实测", "MOBILE  ·  390 × 844  ·  9 SCENES")
    for i, (fn, title, sub) in enumerate(tiles):
        r, c = divmod(i, cols)
        x = M + c * (TW + GAP)
        y = header_h + r * (TH + label_h + GAP)
        tile = fit_cover(Image.open(SHOTS / fn).convert("RGB"), TW, TH)
        paste_rounded(img, tile, x, y, radius=14)
        img = tile_border(img, x, y, TW, TH, radius=14)
        d = ImageDraw.Draw(img)
        d.text((x + 2, y + TH + 11), title, font=font("mono", 15), fill=(255, 233, 198))
        d.text((x + 2, y + TH + 34), sub, font=font("sans", 13), fill=(172, 155, 147))
    footer(img, W, H, "ORBITAL · 390×844 / 375×667 / 360×640 / 768×1024 全部无横向溢出", "FICTIONAL METRICS & CUSTOMERS · CONCEPT DEMO")
    img.save(OUT / "contact-sheet-mobile.png", optimize=True)
    print("mobile", img.size)

# ───────────── reference vs. implementation comparison ─────────────
def compare():
    ref = Image.open(ROOT.parent / "科技数据产品页面效果图" / "final" / "01-ORBITAL-星穹观测台.png").convert("RGB")
    impl = Image.open(SHOTS / "final-01-hero.png").convert("RGB")
    M, GAP, Wt = 52, 26, 760
    hr = int(ref.height * Wt / ref.width); hi = int(impl.height * Wt / impl.width)
    H = max(hr, hi) + 196 + 86
    W = M * 2 + Wt * 2 + GAP
    img = make_bg(W, H)
    draw_header(img, W, "ORBITAL  /  FROM KEY VISUAL TO LIVING PAGE", "从 01 效果图到真实页面", "左：原始效果图（1448×1086）  ·  右：ORBITAL.html 实时 WebGL 帧（1440×900）", "SAME DNA  ·  NEW DIMENSION")
    x1, x2 = M, M + Wt + GAP
    y = 200
    paste_rounded(img, ref.resize((Wt, hr), Image.LANCZOS), x1, y, 16)
    paste_rounded(img, impl.resize((Wt, hi), Image.LANCZOS), x2, y, 16)
    img = tile_border(img, x1, y, Wt, hr, 16); img = tile_border(img, x2, y, Wt, hi, 16)
    d = ImageDraw.Draw(img)
    d.text((x1 + 2, 176), "REFERENCE  ·  01-ORBITAL-星穹观测台.png", font=font("sans", 14), fill=(190, 170, 155))
    d.text((x2 + 2, 176), "IMPLEMENTATION  ·  ORBITAL.html  (LIVE WEBGL FRAME)", font=font("sans", 14), fill=(255, 233, 198))
    footer(img, W, H, "Typography · black-sun eclipse · molten accretion disk · jewel nebula · instrument micro-type — translated into live shaders & interactions", "CONCEPT DEMO · FICTIONAL DATA")
    img.save(OUT / "contact-sheet-compare.png", optimize=True)
    print("compare", img.size)

if __name__ == "__main__":
    desktop(); mobile(); compare()
