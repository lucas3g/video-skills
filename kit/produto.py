"""Comercial 3D no Blender a partir de um JSON. Use produto.mjs para chamar."""
import bpy, sys, json, math, os, random
from mathutils import Vector
a = sys.argv[sys.argv.index("--") + 1:]; D = json.load(open(a[0], encoding="utf-8")); SAI = a[1]; MODO = a[2]; BASE = os.path.dirname(os.path.abspath(a[0]))
arq = lambda f: f if os.path.isabs(f) else os.path.join(BASE, f)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; random.seed(D.get("semente", 4))
W, H = D.get("formato", [1080, 1920]); FPS = D.get("fps", 30)
CYCLES = (D.get("motor") or "cycles") == "cycles"
def cor(h, k=1):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [((v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4) * k for v in c] + [1]
# nome: (cor, metal, rugosidade, transmissão, extras)
MATS = {
 "vidro": ("#ffffff", 0, .02, 1, {"IOR": 1.45}), "vidro-fosco": ("#f2f6f8", 0, .35, 1, {"IOR": 1.45}), "vidro-ambar": ("#c8741e", 0, .03, 1, {"IOR": 1.45}), "vidro-fume": ("#50555c", 0, .03, 1, {"IOR": 1.45}), "liquido": ("#e8a24a", 0, 0, 1, {"IOR": 1.33}), "agua": ("#eef8ff", 0, 0, 1, {"IOR": 1.33}), "cristal": ("#ffffff", 0, 0, 1, {"IOR": 1.75}),
 "aluminio": ("#d6d8db", 1, .28, 0, {}), "cromo": ("#f2f2f2", 1, .04, 0, {}), "ouro": ("#f0b64a", 1, .16, 0, {}), "ouro-rosa": ("#e29a83", 1, .18, 0, {}), "cobre": ("#c86f45", 1, .22, 0, {}), "aco": ("#8c9096", 1, .34, 0, {"Anisotropic": .6}), "titanio": ("#77736d", 1, .42, 0, {}), "metal-preto": ("#121316", 1, .3, 0, {}),
 "plastico": ("#e8e8e8", 0, .38, 0, {}), "plastico-brilho": ("#e8e8e8", 0, .08, 0, {"Coat Weight": 1}), "borracha": ("#17181a", 0, .75, 0, {}), "silicone": ("#d9dde2", 0, .55, 0, {"Subsurface Weight": .15}), "ceramica": ("#f3efe8", 0, .16, 0, {"Coat Weight": .6}), "porcelana": ("#ffffff", 0, .07, 0, {"Coat Weight": 1, "Subsurface Weight": .1}),
 "madeira": ("#8a5a34", 0, .5, 0, {}), "madeira-escura": ("#3c2416", 0, .42, 0, {}), "couro": ("#5a3220", 0, .58, 0, {}), "tecido": ("#5c6470", 0, .95, 0, {"Sheen Weight": .8}), "papel": ("#f5f1e8", 0, .85, 0, {}), "papelao": ("#b98d5e", 0, .9, 0, {}), "marmore": ("#eeeae4", 0, .14, 0, {}), "pedra": ("#6d6a66", 0, .85, 0, {}), "tinta-carro": ("#b3121f", .5, .3, 0, {"Coat Weight": 1}), "perolado": ("#efe6ea", .35, .22, 0, {"Coat Weight": .8, "Sheen Weight": .3}), "cera": ("#f4e3c0", 0, .45, 0, {"Subsurface Weight": .35}), "tela-ligada": ("#10131a", 0, .05, 0, {}), "luz": ("#ffffff", 0, .5, 0, {}),
}
def material(m):
    if isinstance(m, str): m = {"tipo": m}
    tp = m.get("tipo", "plastico")
    if tp not in MATS: raise SystemExit(f"ERRO: material '{tp}' não existe. Materiais: {', '.join(MATS)}")
    c, me, ru, tr, ex = MATS[tp]; M = bpy.data.materials.new(tp); M.use_nodes = True; N = M.node_tree; b = next(n for n in N.nodes if n.type == "BSDF_PRINCIPLED"); L = N.links; I = b.inputs
    I["Base Color"].default_value = cor(m.get("cor", c)); I["Metallic"].default_value = me; I["Roughness"].default_value = m.get("rugosidade", ru); I["Transmission Weight"].default_value = tr
    for k, v in ex.items():
        if k in I: I[k].default_value = v
    if tr and not CYCLES and MODO != "glb":
        # no EEVEE um vidro não enxerga outro por trás; esta mistura transparente + reflexo mostra o conteúdo
        q = cor(m.get("cor", c)); liq = tp == "liquido"; o = next(n for n in N.nodes if n.type == "OUTPUT_MATERIAL"); t = N.nodes.new("ShaderNodeBsdfTransparent"); g = N.nodes.new("ShaderNodeBsdfAnisotropic"); w = N.nodes.new("ShaderNodeLayerWeight"); x = N.nodes.new("ShaderNodeMixShader"); mr = N.nodes.new("ShaderNodeMapRange")
        t.inputs[0].default_value = [v * (.75 if liq else .93) for v in q[:3]] + [1]; g.inputs["Color"].default_value = [min(1, v * .5 + .5) for v in q[:3]] + [1]; g.inputs["Roughness"].default_value = max(.03, m.get("rugosidade", ru)); w.inputs[0].default_value = .45
        mr.inputs["To Min"].default_value = .3 if tp == "vidro-fosco" else .07; mr.inputs["To Max"].default_value = .95; pw = N.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 2.2; L.new(w.outputs["Facing"], pw.inputs[0]); L.new(pw.outputs[0], mr.inputs["Value"]); L.new(mr.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); fim = x
        if liq: e = N.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = q; e.inputs[1].default_value = .55; y = N.nodes.new("ShaderNodeMixShader"); y.inputs[0].default_value = .5; L.new(x.outputs[0], y.inputs[1]); L.new(e.outputs[0], y.inputs[2]); fim = y
        L.new(fim.outputs[0], o.inputs[0]); M.surface_render_method = "BLENDED"; M.use_transparency_overlap = False; return M
    if tp in ("madeira", "madeira-escura", "marmore", "couro", "tecido", "pedra", "papelao"):
        co = N.nodes.new("ShaderNodeTexCoord"); mp = N.nodes.new("ShaderNodeMapping"); no = N.nodes.new("ShaderNodeTexNoise"); L.new(co.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], no.inputs["Vector"])
        es = {"madeira": (1, 1, 9), "madeira-escura": (1, 1, 9), "marmore": (1.4, 1.4, 1.4)}.get(tp, (30, 30, 30)); mp.inputs["Scale"].default_value = es; no.inputs["Detail"].default_value = 8
        if "madeira" in tp or tp == "marmore":
            no.inputs["Distortion"].default_value = 1.6; r = N.nodes.new("ShaderNodeValToRGB"); q = cor(m.get("cor", c)); r.color_ramp.elements[0].color = [v * .35 for v in q[:3]] + [1]; r.color_ramp.elements[1].color = q; r.color_ramp.elements[0].position = .42 if tp == "marmore" else .3; r.color_ramp.elements[1].position = .5 if tp == "marmore" else .7; L.new(no.outputs[0], r.inputs[0]); L.new(r.outputs[0], I["Base Color"])
        else:
            u = N.nodes.new("ShaderNodeBump"); u.inputs["Strength"].default_value = .35; L.new(no.outputs[0], u.inputs["Height"]); L.new(u.outputs[0], I["Normal"])
    if tp == "luz": I["Emission Color"].default_value = cor(m.get("cor", c)); I["Emission Strength"].default_value = m.get("forca", 6)
    if m.get("imagem"):
        t = N.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(arq(m["imagem"])); t.extension = "EXTEND"
        if tp == "tela-ligada": L.new(t.outputs[0], I["Emission Color"]); I["Emission Strength"].default_value = 1.1
        elif t.image.channels == 4: mx = N.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[6].default_value = cor(m.get("cor", c)); L.new(t.outputs[1], mx.inputs[0]); L.new(t.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], I["Base Color"])
        else: L.new(t.outputs[0], I["Base Color"])
    return M
def raiox():
    M = bpy.data.materials.new("raiox"); M.use_nodes = True; N = M.node_tree; N.nodes.clear(); o = N.nodes.new("ShaderNodeOutputMaterial"); m = N.nodes.new("ShaderNodeMixShader"); t = N.nodes.new("ShaderNodeBsdfTransparent"); e = N.nodes.new("ShaderNodeEmission"); f = N.nodes.new("ShaderNodeLayerWeight"); f.inputs[0].default_value = .35
    e.inputs[0].default_value = cor(D.get("corRaiox", "#5fc8ff")); e.inputs[1].default_value = 2.2; L = N.links; L.new(f.outputs["Facing"], m.inputs[0]); L.new(t.outputs[0], m.inputs[1]); L.new(e.outputs[0], m.inputs[2]); L.new(m.outputs[0], o.inputs[0]); M.surface_render_method = "BLENDED"; return M
def malha(nome, v, f, uv=None, liso=True):
    me = bpy.data.meshes.new(nome); me.from_pydata(v, [], f); me.update()
    if uv:
        l = me.uv_layers.new()
        for p in me.polygons:
            for i, li in enumerate(p.loop_indices): l.data[li].uv = uv[p.index][i]
    o = bpy.data.objects.new(nome, me); S.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = liso
    return o
def torno(p, n=128):
    """sólido de revolução a partir de [[raio, altura], ...] de baixo para cima; a UV dá a volta no eixo"""
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for r, z in p for i in range(n)]; f = []; uv = []; z0 = min(q[1] for q in p); zz = (max(q[1] for q in p) - z0) or 1
    for j in range(len(p) - 1):
        for i in range(n): k = (i + 1) % n; f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i)); a, b = (p[j][1] - z0) / zz, (p[j + 1][1] - z0) / zz; uv.append([(i / n, a), ((i + 1) / n, a), ((i + 1) / n, b), (i / n, b)])
    for j, inv in ((0, True), (len(p) - 1, False)):
        if p[j][0] > 1e-4: c = [j * n + i for i in range(n)]; f.append(tuple(reversed(c)) if inv else tuple(c)); uv.append([(.5, .5)] * n)
    return malha("torno", v, f, uv)
def arredondar(p, r, n=6):
    o = [p[0]]
    for i in range(1, len(p) - 1):
        A, B, C = Vector(p[i - 1]), Vector(p[i]), Vector(p[i + 1]); u, w = A - B, C - B; q = min(r, u.length * .45, w.length * .45); a = B + u.normalized() * q; c = B + w.normalized() * q
        for k in range(n + 1): t = k / n; x = a * (1 - t) ** 2 + B * 2 * t * (1 - t) + c * t * t; o.append([x.x, x.y])
    return o + [p[-1]]
def peca(P):
    F = P["forma"]
    if F == "perfil": o = torno(arredondar(P["pontos"], P.get("curva", .02)))
    elif F == "cilindro": r, h = P.get("raio", .5), P.get("altura", 1); o = torno(arredondar([[0, 0], [r, 0], [r, h], [0, h]], P.get("curva", .02)))
    elif F == "caixa":
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = P.get("medidas", [1, 1, 1]); bpy.ops.object.transform_apply(scale=True, location=False, rotation=False); m = o.modifiers.new("b", "BEVEL"); m.width = P.get("curva", .04); m.segments = 6; [setattr(p, "use_smooth", True) for p in o.data.polygons]; n = o.modifiers.new("n", "WEIGHTED_NORMAL"); n.keep_sharp = True
    elif F == "esfera": bpy.ops.mesh.primitive_uv_sphere_add(radius=P.get("raio", .5), segments=96, ring_count=48); o = bpy.context.object; bpy.ops.object.shade_smooth()
    elif F == "anel": bpy.ops.mesh.primitive_torus_add(major_radius=P.get("raio", .5), minor_radius=P.get("espessura", .06), major_segments=128, minor_segments=32); o = bpy.context.object; bpy.ops.object.shade_smooth()
    elif F == "placa": # retângulo com imagem, virado para a câmera (-Y)
        w, h = P.get("medidas", [1, 1]); o = malha("placa", [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]])
    elif F == "texto":
        c = bpy.data.curves.new("t", "FONT"); c.body = P["valor"]; c.size = P.get("tam", .4); c.align_x = c.align_y = "CENTER"; c.extrude = P.get("espessura", .03); c.bevel_depth = P.get("curva", .006)
        fo = P.get("fonte") or next((f for f in ("C:/Windows/Fonts/ariblk.ttf", "/System/Library/Fonts/Supplemental/Arial Black.ttf") if os.path.exists(f)), None)
        if fo: c.font = bpy.data.fonts.load(arq(fo))
        o = bpy.data.objects.new("texto", c); S.collection.objects.link(o); o.rotation_euler.x = math.pi / 2
    elif F == "arquivo":
        an = set(bpy.data.objects); f = arq(P["arquivo"]); e = f.lower().rsplit(".", 1)[-1]
        if e in ("glb", "gltf"): bpy.ops.import_scene.gltf(filepath=f)
        elif e == "obj": bpy.ops.wm.obj_import(filepath=f)
        elif e == "stl": bpy.ops.wm.stl_import(filepath=f)
        else: raise SystemExit("ERRO: use glb, gltf, obj ou stl")
        nv = [x for x in bpy.data.objects if x not in an]; o = bpy.data.objects.new("importado", None); S.collection.objects.link(o)
        for x in nv:
            if x.parent is None: x.parent = o
        k = P.get("escala", 1); o.scale = (k, k, k)
    else: raise SystemExit(f"ERRO: forma '{F}' não existe. Formas: perfil, cilindro, caixa, esfera, anel, placa, texto, arquivo")
    o.name = P.get("nome", F)
    if "material" in P and hasattr(o.data, "materials"): o.data.materials.clear(); o.data.materials.append(material(P["material"]))
    o.location = P.get("pos", [0, 0, 0]); rx = [math.radians(v) for v in P.get("giro", [0, 0, 0])]; o.rotation_euler = [o.rotation_euler[i] + rx[i] for i in range(3)]
    if P.get("gotas") and o.type == "MESH":
        bpy.context.view_layer.update(); me = o.data; me.calc_loop_triangles(); T = [t for t in me.loop_triangles if t.area > 1e-6 and abs(t.normal.z) < .8]; pe = [t.area for t in T]; g0 = bpy.data.meshes.new("gota"); import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); bm.to_mesh(g0); bm.free(); [setattr(p, "use_smooth", True) for p in g0.polygons]; g0.materials.append(material("agua"))
        for t in random.choices(T, pe, k=P["gotas"]):
            u, v = random.random(), random.random(); u, v = (1 - u, 1 - v) if u + v > 1 else (u, v); A, B, C = [me.vertices[i].co for i in t.vertices]; g = bpy.data.objects.new("gota", g0); S.collection.objects.link(g); g.parent = o; g.location = A + (B - A) * u + (C - A) * v; r = .005 + .016 * random.random() ** 3; g.rotation_mode = "QUATERNION"; g.rotation_quaternion = t.normal.to_track_quat("Z", "Y"); g.scale = (r, r, r * .55)
    return o
def garrafa(p):
    c = p.get("cor", "#e8a24a"); return [{"nome": "frasco", "forma": "caixa", "medidas": [1, .5, 1.25], "curva": .09, "pos": [0, 0, .63], "material": "vidro"}, {"nome": "perfume", "forma": "caixa", "medidas": [.86, .36, .85], "curva": .06, "pos": [0, 0, .52], "material": {"tipo": "liquido", "cor": c}, "explode": [0, 0, 0]}, {"nome": "gola", "forma": "cilindro", "raio": .15, "altura": .14, "pos": [0, 0, 1.25], "material": p.get("metal", "ouro"), "explode": [0, 0, .35]}, {"nome": "tampa", "forma": "caixa", "medidas": [.44, .4, .4], "curva": .04, "pos": [0, 0, 1.59], "material": p.get("tampa", "metal-preto"), "explode": [0, 0, .8]}] + ([{"nome": "nome", "forma": "texto", "valor": p["texto"], "tam": .16, "espessura": .006, "curva": .002, "pos": [0, -.262, .62], "material": p.get("corTexto", "plastico-brilho"), "explode": [0, -.5, 0]}] if p.get("texto") else [])
def lata(p):
    m = {"tipo": "aluminio", **({"imagem": p["rotulo"]} if p.get("rotulo") else {"cor": p.get("cor", "#d6d8db")})}; return [{"nome": "corpo", "forma": "perfil", "curva": .03, "pontos": [[0, .05], [.24, .03], [.27, 0], [.36, .1], [.36, 1.22], [.29, 1.34], [.29, 1.36], [.27, 1.36], [.26, 1.33], [0, 1.33]], "material": m, "gotas": p.get("gotas", 0)}, {"nome": "anel", "forma": "anel", "raio": .07, "espessura": .012, "pos": [0, -.08, 1.345], "material": "aluminio", "explode": [0, 0, .5]}] + ([{"nome": "nome", "forma": "texto", "valor": p["texto"], "tam": p.get("tamTexto", .17), "espessura": .004, "curva": .001, "pos": [0, -.365, .68], "envolve": .365, "material": p.get("corTexto", "plastico-brilho"), "explode": [0, -.5, 0]}] if p.get("texto") else [])
def pote(p): return [{"nome": "pote", "forma": "perfil", "curva": .05, "pontos": [[0, 0], [.55, 0], [.55, .55], [.48, .6], [0, .6]], "material": p.get("material", "vidro-fosco")}, {"nome": "tampa", "forma": "cilindro", "raio": .56, "altura": .25, "curva": .03, "pos": [0, 0, .61], "material": p.get("tampa", "ouro"), "explode": [0, 0, .8]}] + ([{"nome": "nome", "forma": "texto", "valor": p["texto"], "tam": .15, "espessura": .004, "curva": .001, "pos": [0, -.556, .28], "envolve": .556, "material": "metal-preto", "explode": [0, -.5, 0]}] if p.get("texto") else [])
def celular(p): return [{"nome": "corpo", "forma": "caixa", "medidas": [.74, .08, 1.54], "curva": .035, "pos": [0, 0, .77], "material": p.get("material", "titanio")}, {"nome": "tela", "forma": "placa", "medidas": [.68, 1.46], "pos": [0, -.0415, .77], "material": {"tipo": "tela-ligada", **({"imagem": p["tela"]} if p.get("tela") else {})}, "explode": [0, -.45, 0]}, {"nome": "camera", "forma": "caixa", "medidas": [.3, .03, .3], "curva": .012, "pos": [-.17, .05, 1.34], "material": "vidro-fume", "explode": [0, .4, 0]}]
PRONTOS = {"perfume": garrafa, "lata": lata, "pote": pote, "celular": celular}
prods = []; expl = []
for i, p in enumerate(D["produtos"]):
    if p.get("modelo") and p["modelo"] not in PRONTOS: raise SystemExit(f"ERRO: modelo '{p['modelo']}' não existe. Prontos: {', '.join(PRONTOS)}; ou descreva em pecas")
    raiz = bpy.data.objects.new(p.get("nome", f"produto{i}"), None); S.collection.objects.link(raiz); ps = (PRONTOS[p["modelo"]](p) if p.get("modelo") else []) + p.get("pecas", [])
    for q in ps:
        o = peca(q); o.parent = raiz
        if q.get("envolve"): # texto acompanha o cilindro
            bpy.context.view_layer.update(); bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target="MESH"); R = q["envolve"]
            import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .03], cuts=3); bm.to_mesh(o.data); bm.free()
            for v in o.data.vertices: an = v.co.x / R; rr = R + v.co.z; v.co = Vector((math.sin(an) * rr, v.co.y, math.cos(an) * rr - R))
        expl.append((o, o.location.copy(), Vector(q.get("explode", [0, 0, 0]))))
    raiz.location = p.get("pos", [(i - (len(D["produtos"]) - 1) / 2) * 1.35, 0, 0]); raiz.rotation_euler.z = math.radians(p.get("giro", 0)); prods.append((raiz, raiz.rotation_euler.z))
# ---- estúdio ----
EST = {"escuro": ("#15171d", .12, [(-3, -2, 3, 1.2, 4, 320, "#ffffff"), (3.2, -.6, 2.4, .7, 4, 420, "#dfeaff"), (0, 2.8, 3.4, 3, 1, 300, "#ffffff")], .16), "claro": ("#f1efeb", .75, [(-3, -3, 4, 3, 3, 260, "#ffffff"), (3, -2, 3, 2, 3, 150, "#fff4e6"), (0, 2, 5, 4, 3, 200, "#ffffff")], .4), "neon": ("#07060d", .03, [(-3, -.5, 1.8, .4, 4, 480, "#ff2f92"), (3, -.5, 1.8, .4, 4, 480, "#22c8ff"), (0, -3, 4, 2, 2, 70, "#ffffff")], .1), "por-do-sol": ("#c9744a", .3, [(-4, .8, 1.5, 1.4, 2, 620, "#ff9a4d"), (3, -3, 3, 3, 3, 130, "#a9b9ff"), (0, 3, 3, 3, 1, 240, "#ffd0a0")], .35)}
est = D.get("estudio", "escuro")
if est not in EST: raise SystemExit(f"ERRO: estúdio '{est}' não existe. Estúdios: {', '.join(EST)}")
fu, amb, luzes, ru = EST[est]; fu = D.get("fundo", fu)
w = bpy.data.worlds.new("m"); S.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = cor(fu); bg.inputs[1].default_value = amb * 1.2
# ciclorama: chão que sobe numa curva, sem linha de horizonte
cy = [(-9, 0)] + [(5 + 3 * math.sin(t * math.pi / 24), 3 - 3 * math.cos(t * math.pi / 24)) for t in range(13)] + [(8, 14)]; ci = malha("fundo", [(x, y, z) for y, z in cy for x in (-16, 16)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(cy) - 1)]); ci.data.materials.append(material({"tipo": "plastico", "cor": fu, "rugosidade": D.get("rugosidadeChao", ru)})); next(n for n in ci.data.materials[0].node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Specular IOR Level"].default_value = .12
# clarão no fundo, atrás do produto: dá contorno ao vidro e separa do cenário
fd = bpy.data.lights.new("clarao", "AREA"); fd.shape = "DISK"; fd.size = 1.5; fd.energy = {"escuro": 2600, "claro": 120, "neon": 2600, "por-do-sol": 500}[est] * D.get("clarao", 1); fd.color = cor({"neon": "#7a35ff", "por-do-sol": "#ffb070"}.get(est, "#dfe6ff"))[:3]; fo = bpy.data.objects.new("clarao", fd); S.collection.objects.link(fo); fo.location = (0, 3.6, 1.2); fo.rotation_euler = (math.radians(90), 0, 0); fd.specular_factor = 0
for x, y, z, sx, sy, e, c in luzes:
    l = bpy.data.lights.new("l", "AREA"); l.shape = "RECTANGLE"; l.size = sx; l.size_y = sy; l.energy = e * .55 * D.get("luz", 1); l.color = cor(c)[:3]; o = bpy.data.objects.new("l", l); S.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (Vector((0, 0, .7)) - o.location).to_track_quat("-Z", "Y").to_euler()
# ---- câmera e tomadas ----
bpy.context.view_layer.update()
def limites(objs):
    v = [o.matrix_world @ Vector(c) for o in objs if o.type in ("MESH", "FONT") and not o.name.startswith("gota") for c in o.bound_box]; return Vector([min(p[i] for p in v) for i in range(3)]), Vector([max(p[i] for p in v) for i in range(3)])
def filhos(r): return [o for o in r.children_recursive]
cd = bpy.data.cameras.new("c"); cd.lens = 70; cam = bpy.data.objects.new("c", cd); S.collection.objects.link(cam); S.camera = cam; cd.dof.use_dof = True; cd.sensor_fit = "AUTO"
if CYCLES:
    S.render.engine = "CYCLES"; MAX = D.get("qualidade") == "maxima"; S.cycles.samples = D.get("amostras", (96 if MAX else 32) if MODO == "video" else 24); S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02 if MAX else .05; S.cycles.max_bounces = 12; S.cycles.diffuse_bounces = 2; S.cycles.glossy_bounces = 4; S.cycles.transmission_bounces = 12; S.cycles.use_denoising = True; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False; S.cycles.transparent_max_bounces = 24; S.render.use_persistent_data = True; cp = bpy.context.preferences.addons["cycles"].preferences
    for tp in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try: cp.compute_device_type = tp; cp.refresh_devices()
        except Exception: continue
        g = [d for d in cp.devices if d.type == tp]
        if g:
            for d in cp.devices: d.use = d.type == tp
            S.cycles.device = "GPU"; S.cycles.denoising_use_gpu = True; print("GPU", tp); break
else: S.render.engine = "BLENDER_EEVEE"; S.eevee.use_raytracing = True; S.eevee.taa_render_samples = D.get("amostras", 48 if MODO == "video" else 24)
S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Medium High Contrast"; S.view_settings.exposure = D.get("exposicao", .25)
S.render.resolution_x, S.render.resolution_y = W, H; S.render.resolution_percentage = (67 if CYCLES and D.get("qualidade") != "maxima" else 100) if MODO == "video" else 45; S.render.image_settings.file_format = "PNG"; S.render.use_motion_blur = MODO == "video" and D.get("borrao", True); S.render.motion_blur_shutter = .4
ease = lambda u: u * u * (3 - 2 * u); TOM = ["orbita", "aproximar", "afastar", "macro", "topo", "giro", "explodir", "subir", "lateral", "parada"]
orig = [(o, [s.material for s in o.material_slots]) for o in bpy.data.objects if o.material_slots and o is not ci]; RX = None
def pose(t, u):
    """tudo é função de u (0 a 1) dentro da tomada, para qualquer quadro poder ser refeito sozinho"""
    m = t.get("camera", "orbita"); e = ease(u) if m in ("explodir", "topo") else u
    alvo = prods[t["foco"]][0] if "foco" in t else None; lo, hi = LIM[t.get("foco", -1)]; c = (lo + hi) / 2; d = hi - lo
    fv = 2 * math.atan(cd.sensor_width / 2 / cd.lens * (1 if H >= W else H / W)); fh = 2 * math.atan(cd.sensor_width / 2 / cd.lens * (W / H if H >= W else 1)); larg = math.hypot(d.x, d.y); dist = max(d.z / 2 / math.tan(fv / 2), larg / 2 / math.tan(fh / 2)) * 1.32 * t.get("distancia", 1) + d.y / 2
    az, el = t.get("angulo", 0), t.get("altura", 9); ab = 5.6; mira = c.copy(); kx = 0; gg = 0
    if m == "orbita": az += -32 + 64 * u
    elif m == "aproximar": dist *= 1.25 - .5 * u; az += 14 - 10 * u
    elif m == "afastar": dist *= .6 + .55 * u; az += -10 + 14 * u
    elif m == "macro": dist *= .42; az += -24 + 26 * u; mira.z += d.z * (.32 - .3 * u); ab = 2.8
    elif m == "topo": el = 68 - 56 * e; az += 25 - 25 * e
    elif m == "giro": gg = 2 * math.pi * u
    elif m == "explodir": kx = ease(min(1, u * 1.7)) if not t.get("montar") else 1 - ease(min(1, u * 1.35)); dist *= 1.42; az += -22 + 34 * u; mira.z += d.z * .22 * kx
    elif m == "subir": mira.z = lo.z + d.z * (.12 + .5 * u); dist *= .72; el = 3 + 5 * u
    elif m == "lateral": mira.x += d.x * (-.3 + .6 * u) if d.x > 1 else (-.18 + .36 * u); dist *= .85
    elif m != "parada": raise SystemExit(f"ERRO: câmera '{m}' não existe. Câmeras: {', '.join(TOM)}")
    for o, p0, x in expl: o.location = p0 + x * kx
    for r, z in prods: r.rotation_euler.z = z + gg
    A, E = math.radians(az), math.radians(el); cam.location = mira + Vector((math.sin(A) * math.cos(E), -math.cos(A) * math.cos(E), math.sin(E))) * dist; cam.location.z = max(.06, cam.location.z); cam.rotation_euler = (mira - cam.location).to_track_quat("-Z", "Y").to_euler(); cd.dof.focus_distance = max(.1, dist - d.y / 2); cd.dof.aperture_fstop = t.get("abertura", ab)
LIM = {-1: limites([o for r, _ in prods for o in filhos(r)]), **{i: limites(filhos(r)) for i, (r, _) in enumerate(prods)}}
T = D.get("tomadas") or [{"camera": "macro", "dur": 2}, {"camera": "orbita", "dur": 3}, {"camera": "explodir", "dur": 3}, {"camera": "aproximar", "dur": 2}]
if MODO == "glb":
    bpy.ops.object.select_all(action="DESELECT")
    for r, _ in prods:
        r.select_set(True); [o.select_set(True) for o in filhos(r)]
    bpy.ops.export_scene.gltf(filepath=SAI, export_format="GLB", use_selection=True, export_apply=True); print("GLB", SAI); sys.exit()
os.makedirs(SAI, exist_ok=True); q = 0; parte, partes = (int(v) for v in (a[3] if len(a) > 3 else "0/1").split("/"))
for i, t in enumerate(T):
    if t.get("raiox"): RX = RX or raiox()
    for j, (r, _) in enumerate(prods):
        for o in filhos(r): o.hide_render = "foco" in t and t["foco"] != j and not t.get("todos")
    ox = prods[t["foco"]][0].location.x if "foco" in t else 0; fo.location.x = ox
    for o, ms in orig:
        for s, m in zip(o.material_slots, ms): s.material = RX if t.get("raiox") else m
    cd.lens = t.get("lente", 70); n = max(1, round(t.get("dur", 2) * FPS)); us = [.12, .55, .95] if MODO == "folha" else [k / max(1, n - 1) for k in range(n)]
    if MODO == "video": # chaves reais, para o borrão de movimento funcionar
        for o in [cam] + [x[0] for x in expl] + [r for r, _ in prods]: o.animation_data_clear()
        cd.animation_data_clear()
        for k in range(-1, n + 1):
            pose(t, k / max(1, n - 1)); f = k + 1
            cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_euler", frame=f); cd.dof.keyframe_insert("focus_distance", frame=f)
            for o, _, x in expl:
                if x.length: o.keyframe_insert("location", frame=f)
            for r, _ in prods: r.keyframe_insert("rotation_euler", frame=f)
    for k, u in enumerate(us):
        if q % partes == parte:
            if MODO == "folha": pose(t, u)
            else: S.frame_set(k + 1)
            S.render.filepath = os.path.join(SAI, f"{q:05d}.png"); bpy.ops.render.render(write_still=True)
        q += 1
print("QUADROS", q)
