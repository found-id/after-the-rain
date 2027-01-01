# Menyusun seluruh dunia After the Rain di Unreal dari Source_Assets. Aman dijalankan ulang.
import unreal, json, math, os, glob, traceback
R = unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()); S = os.path.join(R, 'Source_Assets')
MAN = json.load(open(S + '/manifest.json')); W = MAN['world']; INST = S + '/instances.json'
AT = unreal.AssetToolsHelpers.get_asset_tools(); EAL = unreal.EditorAssetLibrary; MEL = unreal.MaterialEditingLibrary; MP = unreal.MaterialProperty
SMS = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem); ACT = unreal.get_editor_subsystem(unreal.EditorActorSubsystem); LEV = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
log = lambda *a: unreal.log('ATR ' + ' '.join(map(str, a))); problems = []
def attempt(what, f):
    try: return f()
    except Exception as e: problems.append(what + ': ' + str(e)); unreal.log_warning('ATR GAGAL ' + what + '\n' + traceback.format_exc())
def setp(o, **k):
    for a, v in k.items(): attempt(type(o).__name__ + '.' + a, lambda: o.set_editor_property(a, v))
    return o
# ---------- impor ----------
def imp(files, dest):
    ts = []
    for f in files:
        t = unreal.AssetImportTask(); setp(t, filename=f, destination_path=dest, automated=True, save=False, replace_existing=True); ts.append(t)
    AT.import_asset_tasks(ts); return {os.path.splitext(os.path.basename(t.filename))[0]: list(t.get_editor_property('imported_object_paths')) for t in ts}
def textures():
    fs = [f for f in glob.glob(S + '/tex/*')]; imp([f for f in fs if not EAL.does_asset_exist('/Game/Tex/' + os.path.splitext(os.path.basename(f))[0])], '/Game/Tex'); T = {}
    for f in fs:
        n = os.path.splitext(os.path.basename(f))[0]; t = EAL.load_asset('/Game/Tex/' + n)
        if not t: problems.append('tekstur ' + n); continue
        if n != 'sky':
            data = n.endswith('_n') or 'nor_gl' in n or '_arm' in n or '_rough' in n; setp(t, srgb=not data, compression_settings=unreal.TextureCompressionSettings.TC_BC7)
            if n in ('oak', 'fir', 'beech', 'maple', 'oakdry', 'impostor') or n.endswith('diff_a'): attempt('alpha ' + n, lambda: t.set_editor_property('alpha_coverage_thresholds', unreal.Vector4(0, 0, 0, .42)))
        T[n] = t; EAL.save_loaded_asset(t)
    return T
def meshes():
    M = {}
    for f in sorted(glob.glob(S + '/mesh/*.glb')):
        n = os.path.splitext(os.path.basename(f))[0]; want = '/Game/Mesh/' + n
        if not EAL.does_asset_exist(want):
            d = '/Game/Import/' + n; imp([f], d); sm = [a for a in (EAL.load_asset(p) for p in EAL.list_assets(d, True)) if isinstance(a, unreal.StaticMesh)]
            if not sm: problems.append('mesh ' + n); continue
            EAL.rename_loaded_asset(sm[0], want)
        m = EAL.load_asset(want); M[n] = m
        def nan():
            s = m.get_editor_property('nanite_settings'); s.enabled = False; m.set_editor_property('nanite_settings', s)
        attempt('nanite ' + n, nan)
    return M
# ---------- material ----------
def newmat(n, **k):
    p = '/Game/Mat/' + n
    if EAL.does_asset_exist(p): m = EAL.load_asset(p); MEL.delete_all_material_expressions(m); return setp(m, **k)
    m = AT.create_asset(n, '/Game/Mat', unreal.Material, unreal.MaterialFactoryNew()); return setp(m, **k)
def ex(m, c, x=-900, y=0, **k): return setp(MEL.create_material_expression(m, getattr(unreal, 'MaterialExpression' + c), x, y), **k)
def link(a, ao, b, bi):
    if not MEL.connect_material_expressions(a, ao, b, bi): problems.append('sambungan %s.%s -> %s' % (a.get_name(), ao, bi))
def out(a, ao, p):
    if not MEL.connect_material_property(a, ao, p): problems.append('output %s %s' % (a.get_name(), p))
O = unreal.CustomMaterialOutputType
def custom(m, code, typ, ins, x=-400, y=0):
    c = ex(m, 'Custom', x, y); c.set_editor_property('code', code); c.set_editor_property('output_type', typ); L = []
    for n in ins:
        i = unreal.CustomInput(); i.set_editor_property('input_name', n); L.append(i)
    c.set_editor_property('inputs', L)
    for n, (e, o) in ins.items(): link(e, o, c, n)
    return c
def par(m, n, v, y=0):
    if isinstance(v, (int, float)): return ex(m, 'ScalarParameter', -1100, y, parameter_name=n, default_value=float(v))
    return ex(m, 'VectorParameter', -1100, y, parameter_name=n, default_value=unreal.LinearColor(*v))
def texp(m, n, t, lin, y=0): return ex(m, 'TextureSampleParameter2D', -800, y, parameter_name=n, texture=t, sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR if lin else unreal.MaterialSamplerType.SAMPLERTYPE_COLOR)
def done(m): MEL.layout_material_expressions(m); MEL.recompile_material(m); EAL.save_loaded_asset(m); return m
NRM = 'float2 n=N.rg*2-1;n.y=-n.y;n*=K;return float3(n,sqrt(saturate(1-dot(n,n))));'
RING = 'struct AtrFn{float h(float2 p){return frac(sin(dot(p,float2(127.1,311.7)))*43758.5453);}float n(float2 p){float2 i=floor(p),f=frac(p);f=f*f*(3-2*f);return lerp(lerp(h(i),h(i+float2(1,0)),f.x),lerp(h(i+float2(0,1)),h(i+1),f.x),f.y);}float3 ring(float2 p,float T,float sz,float rain){float2 c=floor(p/sz);float r0=h(c),pr=.6+r0*.6,tt=T/pr+r0*7,id=floor(tt),t=frac(tt)*pr;if(h(c+id*3.1+4)>rain)return 0;float2 q=(c+.5+(float2(h(c+id*1.7),h(c+id*2.3+9))-.5)*.35)*sz,d=p-q;float L=length(d)+1e-3,R=t*sz*.55,w=(L-R)/(sz*.055);return float3(d/L*sin(w*2.6)*exp(-w*w*.55)*exp(-t*3)*saturate((sz*.5-L)/(sz*.12)),exp(-L*L/(1.1+t*60))*saturate(1-t*11));}};AtrFn f;'
# film: 0 kering, 1 air menggenang. Genangan mengisi bagian rendah (noise lebar + sela batu)
FILM = 'float up=smoothstep(.55,.93,WN.z);float low=f.n(P.xy*.0085)*.62+f.n(P.xy*.031+7)*.26+(.5-N.b)*.55+.06;float film=Fm*up*smoothstep(1.02-Pu*.95,1.16-Pu*.95,low+.2);'
def surface(T):
    m = newmat('M_Surface', used_with_instanced_static_meshes=True)
    c = texp(m, 'Base', T['rock_c'], 0); n = texp(m, 'Nrm', T['rock_n'], 1, 300); tint = par(m, 'Tint', (1, 1, 1, 1), 500); vc = ex(m, 'VertexColor', -1100, 700); w = ex(m, 'WorldPosition', -1100, 900); wn = ex(m, 'VertexNormalWS', -1100, 1000); tm = ex(m, 'Time', -1100, 1900); cam = ex(m, 'CameraPositionWS', -1100, 2000)
    s = {k: (par(m, k, v, 1100 + i * 90), '') for i, (k, v) in enumerate({'UseN': 1, 'Packed': 1, 'Rough': .8, 'VCol': 0, 'Moss': 0, 'Film': .9}.items())}
    A = {'N': (n, 'RGB'), 'P': (w, ''), 'WN': (wn, ''), 'Fm': s['Film'], 'Pu': cp(m, 'Puddle', 2100), 'Wt': cp(m, 'Wet', 2200)}; B = dict(A, T=(tm, ''), C=(cam, ''), R=cp(m, 'Rain', 2300), K=s['UseN'])
    out(custom(m, RING + FILM + 'float3 c=C*T*lerp(1,V.rgb,VC);float u=saturate(WN.z);float mm=saturate(sin(P.x*.031+sin(P.y*.023)*2)*.5+.5);c=lerp(c,float3(.05,.085,.018),Moss*smoothstep(.25,.75,u*.6+mm*.5+(Moss>.7?.17:0)));c=lerp(c,c*c*1.15+c*.12,Wt*lerp(.55,1,u));return c*lerp(1,.62,film);', O.CMOT_FLOAT3, dict(A, C=(c, 'RGB'), T=(tint, ''), V=(vc, ''), VC=s['VCol'], Moss=s['Moss'])), '', MP.MP_BASE_COLOR)
    out(custom(m, RING + FILM + 'float2 n=N.rg*2-1;n.y=-n.y;n*=K;n*=1-film*.94;float D=length(C-P);if(Fm*up>.1&&D<1100){float k=saturate(1.6-D/680);n+=(f.ring(P.xy,T,21,R*1.1).xy+f.ring(P.yx+7,T*1.13,12,R).xy*.8+f.ring(P.xy*.97+31,T*.9,33,R*.9).xy)*k*lerp(.05,.62,film);}return normalize(float3(n,sqrt(saturate(1-dot(n,n)))));', O.CMOT_FLOAT3, B, y=300), '', MP.MP_NORMAL)
    out(custom(m, RING + FILM + 'float r=lerp(Rg,N.b,Pk*K);r=lerp(r,lerp(.34,max(.1,r*.3),saturate(WN.z*.5+.5)),Wt);return lerp(r,.025,film);', O.CMOT_FLOAT1, dict(A, Rg=s['Rough'], Pk=s['Packed'], K=s['UseN']), y=500), '', MP.MP_ROUGHNESS)
    out(custom(m, RING + FILM + 'return lerp(.5,.95,max(film,Wt*.45));', O.CMOT_FLOAT1, A, y=700), '', MP.MP_SPECULAR)
    out(custom(m, RING + 'float D=length(C-P);if(Fm*WN.z<.4||D>900)return 0;return (f.ring(P.xy,T,21,R*1.1).z+f.ring(P.yx+7,T*1.13,12,R).z)*.33*saturate(1.5-D/600)*Wt;', O.CMOT_FLOAT3, B, y=900), '', MP.MP_EMISSIVE_COLOR); return done(m)
WIND = 'float k=A;float g=sin(P.x*.004+T*.9)*.5+sin(P.y*.006+T*1.4)*.3+.4;float f=sin(dot(P,float3(.05,.07,.04))+T*4.5);return float3(.86,.5,0)*g*S*k+float3(f,-f,f*.6)*S*.14*k;'
def foliage(T):
    m = newmat('M_Foliage', used_with_instanced_static_meshes=True, two_sided=True, blend_mode=unreal.BlendMode.BLEND_MASKED, shading_model=unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE, opacity_mask_clip_value=.42, dithered_lod_transition=True)
    c = texp(m, 'Base', T['oak'], 0); n = texp(m, 'Nrm', T['rock_n'], 1, 300); tint = par(m, 'Tint', (1, 1, 1, 1), 500); vc = ex(m, 'VertexColor', -1100, 700); w = ex(m, 'WorldPosition', -1100, 900); t = ex(m, 'Time', -1100, 1000)
    s = {k: par(m, k, v, 1100 + i * 90) for i, (k, v) in enumerate({'UseN': 0, 'Rough': .55, 'VCol': 1, 'Sway': 5, 'Trans': .6, 'UseTex': 1}.items())}
    b = custom(m, 'return lerp(float3(1,1,1),C,U)*T*lerp(1,V.rgb,VC)*float3(.56,.66,.5);', O.CMOT_FLOAT3, {'C': (c, 'RGB'), 'T': (tint, ''), 'V': (vc, ''), 'VC': (s['VCol'], ''), 'U': (s['UseTex'], '')}); out(b, '', MP.MP_BASE_COLOR)
    out(custom(m, 'return lerp(1,A,U);', O.CMOT_FLOAT1, {'A': (c, 'A'), 'U': (s['UseTex'], '')}, y=150), '', MP.MP_OPACITY_MASK); out(custom(m, NRM, O.CMOT_FLOAT3, {'N': (n, 'RGB'), 'K': (s['UseN'], '')}, y=300), '', MP.MP_NORMAL)
    out(custom(m, 'return B*float3(1.05,1.15,.55)*K;', O.CMOT_FLOAT3, {'B': (b, ''), 'K': (s['Trans'], '')}, x=-100, y=400), '', MP.MP_SUBSURFACE_COLOR); out(custom(m, 'return R*lerp(1,.5,W);', O.CMOT_FLOAT1, {'R': (s['Rough'], ''), 'W': cp(m, 'Wet', 1800)}, y=500), '', MP.MP_ROUGHNESS)
    out(custom(m, WIND, O.CMOT_FLOAT3, {'P': (w, ''), 'T': (t, ''), 'A': (vc, 'A'), 'S': (custom(m, 'return A*B;', O.CMOT_FLOAT1, {'A': (s['Sway'], ''), 'B': cp(m, 'Wind', 1900)}, x=-600, y=800), '')}, y=600), '', MP.MP_WORLD_POSITION_OFFSET); return done(m)
def ground(T):
    m = newmat('M_Ground'); w = ex(m, 'WorldPosition', -1300, 0); vc = ex(m, 'VertexColor', -1300, 200); v4 = ex(m, 'AppendVector', -1200, 300); link(vc, '', v4, 'A'); link(vc, 'A', v4, 'B'); ins = {'P': (w, ''), 'V': (v4, '')}
    def smp(n, sz, lin, y):
        uv = custom(m, 'return P.xy/%f;' % sz, O.CMOT_FLOAT2, {'P': (w, '')}, x=-1100, y=y); t = ex(m, 'TextureSample', -900, y, texture=T[n], sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR if lin else unreal.MaterialSamplerType.SAMPLERTYPE_COLOR); link(uv, '', t, 'UVs'); return t
    L = [('S', 'soil', 190), ('L', 'leaves', 230), ('G', 'gravel', 170)]
    for i, (k, n, z) in enumerate(L): a = smp(n + '_c', z, 0, i * 400); b = smp(n + '_n', z, 1, i * 400 + 200); ins[k] = (a, 'RGB'); ins[k + 'n'] = (b, 'RGB')
    tm = ex(m, 'Time', -1300, 500); cam = ex(m, 'CameraPositionWS', -1300, 600); ins.update(Pu=cp(m, 'Puddle', 700), Wt=cp(m, 'Wet', 800)); B = dict(ins, T=(tm, ''), C=(cam, ''), R=cp(m, 'Rain', 900))
    WGT = RING + 'float ns=f.n(P.xy*.0062)*.65+f.n(P.xy*.023+3)*.35;float g=saturate(max(V.g,V.r*.8));float l=saturate(ns*1.7-.35)*(1-V.a*.6);float under=smoothstep(-8,-24,P.z);float mud=(1-V.a*.75)*step(-12,P.z);float dip=f.n(P.xy*.0075+11)*.6+f.n(P.xy*.027+5)*.28+V.b*.14+V.g*.05;float pud=mud*smoothstep(1.0-Pu*.72,1.09-Pu*.72,dip+.12);float rim=mud*smoothstep(.8-Pu*.72,1.05-Pu*.72,dip+.12);'
    out(custom(m, WGT + 'float3 c=lerp(lerp(S,L,l),G,g);c=lerp(c,c*float3(.5,.72,.32),V.a*.6);c=lerp(c,c*c*1.3+c*.16,Wt*lerp(.6,1,rim));return c*lerp(1,.5,max(under*.6,pud));', O.CMOT_FLOAT3, ins), '', MP.MP_BASE_COLOR)
    out(custom(m, WGT + 'float3 t=lerp(lerp(Sn,Ln,l),Gn,g);float2 n=t.rg*2-1;n.y=-n.y;n*=1-pud*.96;float D=length(C-P);if(pud>.05&&D<1300)n+=(f.ring(P.xy,T,24,R*1.1).xy+f.ring(P.yx+7,T*1.13,14,R).xy*.8+f.ring(P.xy*.97+31,T*.9,37,R*.9).xy)*.62*pud*saturate(1.6-D/800);return normalize(float3(n,sqrt(saturate(1-dot(n,n)))));', O.CMOT_FLOAT3, B, y=400), '', MP.MP_NORMAL)
    out(custom(m, WGT + 'float r=lerp(lerp(Sn.b,Ln.b,l),Gn.b,g);r=lerp(r,max(.13,r*lerp(.55,.26,rim)),Wt);return lerp(r,.025,pud);', O.CMOT_FLOAT1, ins, y=600), '', MP.MP_ROUGHNESS)
    out(custom(m, WGT + 'return lerp(.4,.9,max(pud,rim*Wt*.6));', O.CMOT_FLOAT1, ins, y=800), '', MP.MP_SPECULAR); setp(m, tangent_space_normal=True); return done(m)
def weather():
    p = '/Game/Mat/MPC_Weather'; c = EAL.load_asset(p) if EAL.does_asset_exist(p) else AT.create_asset('MPC_Weather', '/Game/Mat', unreal.MaterialParameterCollection, unreal.MaterialParameterCollectionFactoryNew()); L = []
    for n, v in dict(Rain=.58, Wet=.85, Puddle=.6, Wave=1, WRough=1, Wind=1).items(): q = unreal.CollectionScalarParameter(); q.set_editor_property('parameter_name', n); q.set_editor_property('default_value', v); L.append(q)
    c.set_editor_property('scalar_parameters', L); EAL.save_loaded_asset(c, False); return c
def cp(m, n, y=0): return (ex(m, 'CollectionParameter', -1300, y, collection=MPC, parameter_name=n), '')
WATER = '''struct F{float h(float2 p){return frac(sin(dot(p,float2(127.1,311.7)))*43758.5453);}
float2 ring(float2 p,float T,float sz,float rain){float2 g=0,b=floor(p/sz);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float2 c=b+float2(x,y);float r0=h(c),pr=.9+r0*.7,tt=T/pr+r0*7,id=floor(tt),t=frac(tt)*pr;float2 q=c+float2(h(c+id*1.7),h(c+id*2.3+9));if(h(c+id*3.1+4)>rain)continue;float2 d=p-q*sz;float L=length(d)+1e-3,R=t*sz*.62,w=(L-R)/(sz*.055);g+=d/L*sin(w*2.6)*exp(-w*w*.55)*exp(-t*2.6)*.55;}return g;}
float2 wave(float2 p,float T){float2 g=0;float a=.9,k=.55;for(int i=0;i<9;i++){float an=.52+sin(i*2.4)*1.5;float2 d=float2(cos(an),sin(an));g+=d*cos(dot(p,d)*k+T*sqrt(9.8*k)*.55+i*1.9)*.0125*a;k*=1.62;a*=.93;}return g;}};F f;
float2 p=P.xy/100;float D=length(C.xy-P.xy)/100;float2 g=f.wave(p,T)*lerp(1.5,.8,saturate(D/90))*(.5+.6*frac(sin(floor(D*0))));
if(D<70){float k=saturate(1-D/70);k*=k;g+=(f.ring(p,T,.55,R)+f.ring(p+31.7,T*1.07,.31,R)*.7+f.ring(p+11.3,T*.93,.9,R)*.8)*.5*k;}return normalize(float3(-g*W,1));'''
def water(mpc):
    m = newmat('M_Water', shading_model=unreal.MaterialShadingModel.MSM_SINGLE_LAYER_WATER, tangent_space_normal=False)
    w = ex(m, 'WorldPosition'); t = ex(m, 'Time', y=100); c = ex(m, 'CameraPositionWS', y=200); r = ex(m, 'CollectionParameter', y=300, collection=mpc, parameter_name='Rain')
    out(custom(m, WATER, O.CMOT_FLOAT3, {'P': (w, ''), 'T': (t, ''), 'C': (c, ''), 'R': (r, ''), 'W': cp(m, 'Wave', 1000)}), '', MP.MP_NORMAL)
    out(custom(m, 'float D=length(C.xy-P.xy)/100;return saturate(lerp(.05,.17,saturate(D/90))*W);', O.CMOT_FLOAT1, {'W': cp(m, 'WRough', 1100), 'P': (w, ''), 'C': (c, '')}, y=200), '', MP.MP_ROUGHNESS); k = ex(m, 'Constant', y=500, r=.255); out(k, '', MP.MP_SPECULAR); z = ex(m, 'Constant3Vector', y=600, constant=unreal.LinearColor(0, 0, 0, 1)); out(z, '', MP.MP_BASE_COLOR); o = ex(m, 'Constant', y=650, r=0); out(o, '', MP.MP_OPACITY)
    s = ex(m, 'SingleLayerWaterMaterialOutput', 0, 700); a = ex(m, 'Constant3Vector', y=800, constant=unreal.LinearColor(.0003, .0004, .00033, 1)); b = ex(m, 'Constant3Vector', y=900, constant=unreal.LinearColor(.0125, .0072, .0082, 1)); pin = lambda q: next((str(i) for i in MEL.get_material_expression_input_names(s) if q in str(i)), q); link(a, '', s, pin('Scattering')); link(b, '', s, pin('Absorption')); return done(m)
def rain(mpc):
    m = newmat('M_Rain', blend_mode=unreal.BlendMode.BLEND_TRANSLUCENT, shading_model=unreal.MaterialShadingModel.MSM_UNLIT, two_sided=True)
    w = ex(m, 'WorldPosition', world_position_shader_offset=unreal.WorldPositionIncludedOffsets.WPT_EXCLUDE_ALL_SHADER_OFFSETS); t = ex(m, 'Time', y=100); c = ex(m, 'CameraPositionWS', y=200); r = ex(m, 'CollectionParameter', y=300, collection=mpc, parameter_name='Rain'); uv = ex(m, 'TextureCoordinate', y=400); v = ex(m, 'VertexColor', y=500); B = par(m, 'Box', 900, 600); L = par(m, 'Len', 22, 700); D = par(m, 'Width', .22, 800); A = par(m, 'Alpha', .28, 900)
    # mesh diletakkan di titik nol, jadi posisi dunia tanpa offset = posisi lokal (0..100 cm)
    out(custom(m, 'float3 c=(P-float3(U.x-.5,0,U.y-.5)*.2)/100*B;float3 vel=normalize(float3(.10,.06,-1));float sp=820*(.85+.3*V.r);float3 q=c+vel*sp*T;float3 o=C-B*.5;q=o+fmod(fmod(q-o,B)+B,B);float3 r=normalize(cross(vel,C-q));float dd=length(C-q);W=max(W,dd*.0012)*smoothstep(30,90,dd);float3 p=q+r*(U.x-.5)*W+vel*(U.y-.5)*L*(.6+.8*V.r);return p-P;', O.CMOT_FLOAT3, {'P': (w, ''), 'T': (t, ''), 'C': (c, ''), 'U': (uv, ''), 'V': (v, ''), 'B': (B, ''), 'L': (L, ''), 'W': (D, '')}), '', MP.MP_WORLD_POSITION_OFFSET)
    out(custom(m, 'float x=U.x*2-1;float2 tr=(Q.xy-float2(-255,215))/520,gz=(Q.xy-float2(-2150,-1320))/330;float cov=max(saturate(1.6-1.6*dot(tr,tr))*.8*step(Q.z,480),step(dot(gz,gz),1)*step(Q.z,420));return (1-cov)*(1-x*x)*smoothstep(0,.25,U.y)*smoothstep(1,.55,U.y)*A*step(V.r,.25+R)*(.4+.6*V.r);', O.CMOT_FLOAT1, {'U': (uv, ''), 'V': (v, ''), 'A': (A, ''), 'R': (r, ''), 'Q': (ex(m, 'WorldPosition', y=1200), '')}, y=300), '', MP.MP_OPACITY); e = ex(m, 'Constant3Vector', y=1000, constant=unreal.LinearColor(.75, .85, .87, 1)); out(e, '', MP.MP_EMISSIVE_COLOR); return done(m)
def sky(T):
    m = newmat('M_Sky', shading_model=unreal.MaterialShadingModel.MSM_UNLIT, two_sided=True, is_sky=True); v = ex(m, 'CameraVectorWS'); d = custom(m, 'return -V;', O.CMOT_FLOAT3, {'V': (v, '')}, x=-700); c = ex(m, 'TextureSampleParameterCube', -500, 0, parameter_name='Sky', texture=T['sky']); link(d, '', c, 'UVs'); out(custom(m, 'float3 L=normalize(float3(.16,-1,.24));float a=saturate(dot(normalize(D),L));float g=pow(a,14)*.85+pow(a,3)*.25;return pow(C,1.25)*(.62+g)*lerp(float3(.93,1,1.03),float3(1.06,1.02,.95),saturate(g));', O.CMOT_FLOAT3, {'C': (c, 'RGB'), 'D': (d, '')}, x=-200), '', MP.MP_EMISSIVE_COLOR); return done(m)
def mist():
    m = newmat('M_Mist', blend_mode=unreal.BlendMode.BLEND_TRANSLUCENT, shading_model=unreal.MaterialShadingModel.MSM_UNLIT, two_sided=True); uv = ex(m, 'TextureCoordinate'); w = ex(m, 'WorldPosition', y=100); t = ex(m, 'Time', y=200); a = par(m, 'Alpha', .6, 300); z = par(m, 'Scale', .00016, 400); o = ex(m, 'ObjectPositionWS', y=500)
    out(custom(m, 'struct G{float h(float2 p){return frac(sin(dot(p,float2(127.1,311.7)))*43758.5453);}float n(float2 p){float2 i=floor(p),f=frac(p);f=f*f*(3-2*f);return lerp(lerp(h(i),h(i+float2(1,0)),f.x),lerp(h(i+float2(0,1)),h(i+1),f.x),f.y);}};G g;float2 p=float2(P.x,P.z*2.3)*Z+O.xy*.0013+T*float2(.012,.003);p+=g.n(p*1.7)*.6;float v=g.n(p)*.5+g.n(p*2.1+3)*.27+g.n(p*4.3+T*.02)*.15+g.n(p*9)*.08;float2 e=abs(U*2-1);float ed=smoothstep(1,.45,e.x)*smoothstep(1,.1,e.y);return saturate(smoothstep(.36,.72,v*(.55+.6*ed))*ed*A);', O.CMOT_FLOAT1, {'U': (uv, ''), 'P': (w, ''), 'T': (t, ''), 'A': (a, ''), 'Z': (z, ''), 'O': (o, '')}), '', MP.MP_OPACITY)
    c = par(m, 'Color', (.50, .57, .59, 1), 600); out(c, '', MP.MP_EMISSIVE_COLOR); return done(m)
def hill():
    m = newmat('M_Hill', shading_model=unreal.MaterialShadingModel.MSM_DEFAULT_LIT, two_sided=True); w = ex(m, 'WorldPosition'); out(custom(m, 'float k=frac(sin(dot(floor(P.xz/900),float2(12.9,78.2)))*43758.5);return lerp(float3(.012,.024,.016),float3(.04,.06,.035),k);', O.CMOT_FLOAT3, {'P': (w, '')}), '', MP.MP_BASE_COLOR); k = ex(m, 'Constant', y=300, r=1); out(k, '', MP.MP_ROUGHNESS); return done(m)
def instances(T, SF, FO):
    fx = {}
    def mi(n, parent, sc, vec, tx):
        p = '/Game/Mat/MI_' + n; i = EAL.load_asset(p) if EAL.does_asset_exist(p) else AT.create_asset('MI_' + n, '/Game/Mat', unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew()); MEL.set_material_instance_parent(i, parent)
        for k, v in sc.items(): MEL.set_material_instance_scalar_parameter_value(i, k, float(v))
        for k, v in vec.items(): MEL.set_material_instance_vector_parameter_value(i, k, unreal.LinearColor(*v))
        for k, v in tx.items():
            if v: MEL.set_material_instance_texture_parameter_value(i, k, v)
        EAL.save_loaded_asset(i); fx[n] = i
    for x in MAN['materials']:
        base = x['map']; nr = x['nrm']; packed = nr.startswith('tex:')
        if base.startswith('tex:'): b = T.get(base[4:].rsplit('.', 1)[0])
        elif base: k = base.split('_diff')[0]; b = T.get(k + '_diff_a') or T.get(k + '_diff_1k')
        else: b = None
        n = T.get(nr[4:].rsplit('.', 1)[0]) if packed else (T.get(nr + '_1k') if nr else None); col = x['color'] + [1]
        if x['alpha']: mi(x['name'], FO, {'UseN': 1 if n else 0, 'Rough': x['rough'], 'VCol': 1 if x['vcol'] else 0, 'Sway': 5 if x['vcol'] else 1.2, 'Trans': .75}, {'Tint': col}, {'Base': b, 'Nrm': n})
        elif not b and x['vcol']: mi(x['name'], FO, {'UseTex': 0, 'Rough': x['rough'], 'Sway': 2}, {'Tint': col}, {})
        else: mi(x['name'], SF, {'UseN': 1, 'Packed': 1 if packed or not n else 0, 'Rough': x['rough'], 'VCol': 1 if x['vcol'] else 0, 'Film': 0 if 'bark' in base else .9, 'Moss': .85 if 'bark' in base else (.35 if 'rock' in base else 0)}, {'Tint': col if b else [.55, .57, .56, 1]}, {'Base': b or T['rock_c'], 'Nrm': n or T['rock_n']})
    mi('M_Grass', FO, {'UseTex': 0, 'Rough': .5, 'Sway': 6, 'Trans': .42}, {'Tint': (.25, .26, .16, 1)}, {}); mi('M_Far', FO, {'VCol': 0, 'Sway': 0, 'Rough': 1, 'Trans': .1}, {'Tint': (.23, .28, .25, 1)}, {'Base': T['impostor']}); return fx
# ---------- dunia ----------
V = lambda x, y, z: unreal.Vector(x * 100, z * 100, y * 100)
def sst(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def shore(x): a = abs(x); return -3.4 * sst(4.5, 19, -x) + 2.6 * sst(24, 40, -x) - 2.2 * sst(6, 17, x) + 3.2 * sst(17, 34, x) + .16 * math.sin(x * 1.3) * sst(1, 5, a) + .1 * math.sin(x * 3.1 + 1) * sst(1, 5, a)
def on_pier(x, z, m=0): p = W['pier']; c, s = math.cos(p['a']), math.sin(p['a']); X, Z = x - p['x'], z - p['z']; l = X * s + Z * c; return abs(X * c - Z * s) < .76 - m and -p['len'] + m < l < .6
def spawn(cls, loc=None, rot=None, label=None):
    a = ACT.spawn_actor_from_class(cls, loc or unreal.Vector(0, 0, 0), rot or unreal.Rotator(0, 0, 0))
    if label: a.set_actor_label(label)
    return a
def smesh(m, label, mats=None, tags=(), shadow=True, collide=True, loc=None, scale=None):
    a = spawn(unreal.StaticMeshActor, loc, None, label); c = a.static_mesh_component; c.set_static_mesh(m)
    if scale: a.set_actor_scale3d(scale)
    for i, x in enumerate(mats or []): c.set_material(i, x)
    setp(c, cast_shadow=shadow); c.set_collision_profile_name('BlockAll' if collide else 'NoCollision'); a.tags = list(tags); return a
def slots(m): return [str(s.material_slot_name) for s in m.static_materials]
def assign(m, X, fallback):
    names = slots(m); arr = m.static_materials
    for i, s in enumerate(names):
        k = s if s in X else next((q for q in sorted(X, key=len, reverse=True) if s.endswith(q)), None); m.set_material(i, X[k] if k else fallback)
        if not k: problems.append('slot %s di %s' % (s, m.get_name()))
    return names
def complex_col(m):
    if unreal.ATRInstances.make_solid(m) < 1: problems.append('tabrakan ' + m.get_name())
def lods(m, L):
    if not unreal.ATRInstances.make_lods(m, [p for p, s in L], [s for p, s in L]): raise RuntimeError('gagal')
def world(mist_m, T, M, X, gr, wa, ra, sk, hi, mpc):
    X = dict(X, M_Hill=hi, M_Rain=ra); (LEV.load_level('/Game/Maps/Lakeside'), ACT.destroy_actors([a for a in ACT.get_all_level_actors() if not isinstance(a, (unreal.WorldSettings, unreal.Brush))])) if EAL.does_asset_exist('/Game/Maps/Lakeside') else LEV.new_level('/Game/Maps/Lakeside'); info = {a['name']: a for a in MAN['assets']}
    for n, a in info.items():
        if n not in M: continue
        m = M[n]
        if n.startswith('Terrain'):
            for i in range(len(slots(m))): m.set_material(i, gr)
            complex_col(m); smesh(m, n, tags=['Ground'], shadow=False); continue
        names = assign(m, X, X['M5'])
        if a['kind'] == 'static':
            h = n.startswith('Hill'); attempt('collision ' + n, lambda: complex_col(m)); smesh(m, n, tags=['Wood'] if any('M4' in s for s in names) else ['Stone'], shadow=not h, collide=not h)
        else:
            k = a['kind']; big = a['tris'] > 3000; tree = k == 'inst' and any(s.endswith(('M14', 'M15', 'M16')) for s in names); leaf = any(s.endswith('M13') for s in names); trunk = any(s.endswith('M14') for s in names)
            if big: attempt('lod ' + n, lambda: lods(m, [(1, 1), (.45, .5), (.16, .2)]))
            if trunk: attempt('collision ' + n, lambda: complex_col(m))
            c0, c1 = (0, 0) if tree or leaf or k == 'far' else ((1900, 3000) if k == 'grass' else (2600, 3800)); g = spawn(unreal.ATRInstances, label=n); q = g.fill(m, INST, n, c0, c1, tree or leaf or (k == 'inst' and a['tris'] > 400), trunk); g.tags = [] if (tree or leaf or trunk or k == 'far') else ['Kecil']
            if q < 0: problems.append('instance ' + n)
    pl = EAL.load_asset('/Engine/BasicShapes/Plane'); smesh(pl, 'Danau', [wa], shadow=False, collide=False, loc=V(0, W['water_y'], -250), scale=unreal.Vector(1400, 640, 1)); sp = EAL.load_asset('/Engine/BasicShapes/Sphere'); smesh(sp, 'Langit', [sk], shadow=False, collide=False, scale=unreal.Vector(4000, 4000, 4000))
    for i, (box, ln, wd, al) in enumerate([(700, 17, .13, .42), (1700, 28, .27, .36), (4200, 55, .75, .27)]):
        if 'Rain' in M:
            n = 'MI_Rain%d' % i; p = '/Game/Mat/' + n; mi = EAL.load_asset(p) if EAL.does_asset_exist(p) else AT.create_asset(n, '/Game/Mat', unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew()); MEL.set_material_instance_parent(mi, ra)
            for k, v in {'Box': box, 'Len': ln, 'Width': wd, 'Alpha': al}.items(): MEL.set_material_instance_scalar_parameter_value(mi, k, v)
            EAL.save_loaded_asset(mi); a = smesh(M['Rain'], 'Hujan_%d' % i, [mi], tags=['Hujan', 'Lapis%d' % i], shadow=False, collide=False); setp(a.static_mesh_component, bounds_scale=2000.0)
    # awan rendah yang menempel di bukit dan kabut tipis di atas danau: (x, tinggi, z, lebar, tinggi, kekuatan)
    for i, (x, h, z, sx, sy, al) in enumerate([(-150, 26, -215, 230, 34, .75), (60, 20, -225, 260, 26, .6), (190, 34, -205, 210, 40, .8), (-40, 48, -300, 330, 44, .7), (240, 60, -330, 300, 60, .8), (-260, 55, -300, 280, 50, .75), (80, 78, -430, 480, 60, .7), (-90, 3.5, -150, 260, 9, .5), (110, 3.2, -120, 220, 8, .45), (10, 2.4, -80, 170, 6, .32)]):
        a = spawn(unreal.StaticMeshActor, V(x, h, z), unreal.Rotator(90, 0, 0), 'Awan_%d' % i); a.tags = ['Awan']; c = a.static_mesh_component; c.set_static_mesh(pl); a.set_actor_scale3d(unreal.Vector(sx, sy, 1)); c.set_collision_profile_name('NoCollision'); setp(c, cast_shadow=False)
        n = 'MI_Mist%d' % i; q = '/Game/Mat/' + n; mm = EAL.load_asset(q) if EAL.does_asset_exist(q) else AT.create_asset(n, '/Game/Mat', unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew()); MEL.set_material_instance_parent(mm, mist_m); MEL.set_material_instance_scalar_parameter_value(mm, 'Alpha', al); MEL.set_material_instance_scalar_parameter_value(mm, 'Scale', .00028 if h > 10 else .0006); EAL.save_loaded_asset(mm); c.set_material(0, mm)
    # batas tak terlihat: tepi danau (dengan celah dermaga), pagar dermaga, tepi peta
    cube = EAL.load_asset('/Engine/BasicShapes/Cube')
    def wall(x, z, sx, sz, yaw=0): a = smesh(cube, 'Batas', shadow=False, loc=V(x, 1, z), scale=unreal.Vector(sx, sz, 5)); a.set_actor_rotation(unreal.Rotator(0, 0, yaw), False); a.set_actor_hidden_in_game(True); a.set_folder_path('Batas')
    x = -32
    while x < 32:
        z = shore(x) - 1.35
        if not any(on_pier(x + d, z + e, -.35) for d in (-.4, 0, .4) for e in (-.3, 0, .3)): wall(x, z, .85, .6)
        x += .8
    p = W['pier']; c, s = math.cos(p['a']), math.sin(p['a']); at = lambda lx, lz: (p['x'] + lx * c + lz * s, p['z'] - lx * s + lz * c)
    for lx in (-.95, .95): q = at(lx, -p['len'] / 2 - .7); wall(q[0], q[1], .2, p['len'] - 1.4, math.degrees(p['a']) * -1)
    q = at(0, -p['len'] - .05); wall(q[0], q[1], 2.2, .2, math.degrees(p['a']) * -1); wall(0, 21.5, 66, .5); wall(-31.5, 5, .5, 40); wall(31.5, 5, .5, 40)
    # cahaya mendung, kabut danau, pascaproses
    sun = spawn(unreal.DirectionalLight, rot=unreal.Rotator(0, -30, 82), label='Matahari'); L = sun.light_component; L.set_mobility(unreal.ComponentMobility.MOVABLE); setp(L, intensity=3.4, light_color=unreal.Color(232, 240, 250, 255), light_source_angle=6.0, specular_scale=0.0, dynamic_shadow_distance_movable_light=3200.0, dynamic_shadow_cascades=2, volumetric_scattering_intensity=1.4)
    kl = spawn(unreal.SkyLight, label='CahayaLangit'); K = kl.light_component; K.set_mobility(unreal.ComponentMobility.MOVABLE); setp(K, source_type=unreal.SkyLightSourceType.SLS_SPECIFIED_CUBEMAP, cubemap=T.get('sky'), intensity=1.0, lower_hemisphere_is_black=False)
    fg = spawn(unreal.ExponentialHeightFog, V(0, 0, 0), label='Kabut'); F = fg.component; setp(F, fog_density=.011, fog_height_falloff=.09, start_distance=2200.0, fog_max_opacity=.96, enable_volumetric_fog=True, volumetric_fog_distance=9000.0, volumetric_fog_extinction_scale=.8); attempt('warna kabut', lambda: F.set_editor_property('fog_inscattering_luminance', unreal.LinearColor(.33, .40, .42, 1)))
    pp = spawn(unreal.PostProcessVolume, label='Film'); setp(pp, unbound=True); st = pp.settings
    for k, v in dict(auto_exposure_method=unreal.AutoExposureMethod.AEM_MANUAL, auto_exposure_apply_physical_camera_exposure=False, auto_exposure_bias=.4, bloom_intensity=.7, vignette_intensity=.5, film_grain_intensity=.2, scene_fringe_intensity=.25, ambient_occlusion_intensity=1.0, ambient_occlusion_radius=130.0, white_temp=6250.0, color_saturation=unreal.Vector4(1.06, 1.06, 1.06, 1), color_contrast=unreal.Vector4(1.14, 1.14, 1.14, 1), color_gain_shadows=unreal.Vector4(.94, 1.0, 1.05, 1), color_gain_highlights=unreal.Vector4(1.03, 1.01, .98, 1), screen_space_reflection_intensity=100.0, screen_space_reflection_quality=60.0, sharpen=.4).items(): attempt('film ' + k, lambda: (st.set_editor_property('override_' + k, True), st.set_editor_property(k, v)))
    pp.set_editor_property('settings', st); pr = spawn(unreal.PlanarReflection, V(2, W['water_y'], -14), label='CerminDanau'); pr.set_actor_scale3d(unreal.Vector(12, 8, 1)); setp(pr.get_component_by_class(unreal.PlanarReflectionComponent), screen_percentage=50, normal_distortion_strength=220.0, distance_from_plane_fadeout_start=60.0, distance_from_plane_fadeout_end=120.0)
    y = W['yaw']; spawn(unreal.PlayerStart, V(W['start'][0], W['start'][1] + .95, W['start'][2]), unreal.Rotator(0, 0, -90 - math.degrees(y)), 'Mulai')
    # suara
    au = {os.path.splitext(os.path.basename(f))[0]: f for f in glob.glob(S + '/audio/*.wav')}; imp([f for n, f in au.items() if not EAL.does_asset_exist('/Game/Audio/' + n)], '/Game/Audio'); A = {n: EAL.load_asset('/Game/Audio/' + n) for n in au}
    def att(n, r0, r1):
        q = '/Game/Audio/' + n; a = EAL.load_asset(q) if EAL.does_asset_exist(q) else AT.create_asset(n, '/Game/Audio', unreal.SoundAttenuation, unreal.SoundAttenuationFactory()); s = a.get_editor_property('attenuation'); setp(s, attenuation_shape_extents=unreal.Vector(r0, 0, 0), falloff_distance=float(r1), spatialization_algorithm=unreal.SoundSpatializationAlgorithm.SPATIALIZATION_HRTF, distance_algorithm=unreal.AttenuationDistanceModel.NATURAL_SOUND); a.set_editor_property('attenuation', s); EAL.save_loaded_asset(a); return a
    near, far = att('Att_Near', 150, 1500), att('Att_Far', 900, 7000); wd = spawn(unreal.ATRWorld, label='Cuaca'); setp(wd, mirror=pr); loops = []; env = []
    for n, pos, vol, rn in [('Water', (-7, -.2, -5), .5, 1), ('Water', (8, -.2, -6), .5, 1), ('WaterLow', None, .22, 1), ('Leaves', (-3, 5, 2), .7, 1), ('Leaves', (2.6, 4.3, -.6), .55, 1), ('Stone', (2, 0, 3), .45, 1), ('Wood', (0, .5, 1.1), .5, 1), ('Wind', None, .22, 0), ('Shore', (-2, -.2, -.6), .4, 0), ('Shore', (4.2, -.2, -.5), .35, 0)]:
        sw = A.get('Loop_' + n)
        if not sw: problems.append('suara ' + n); continue
        sw.set_editor_property('looping', True); a = spawn(unreal.AmbientSound, V(*(pos or (0, 1, 0))), label='Suara_' + n); q = a.get_editor_property('audio_component'); q.set_sound(sw); setp(q, volume_multiplier=vol, allow_spatialization=bool(pos)); pos and setp(q, attenuation_settings=far); (loops if rn else env).append(a)
    get = lambda p: [A[k] for k in sorted(A) if k.startswith(p) and A[k]]; setp(wd, rain_loops=loops, env_loops=env, near=near, far=far, weather=mpc, step_stone=get('Step_stone'), step_gravel=get('Step_gravel'), step_mud=get('Step_mud'), step_grass=get('Step_grass'), step_wood=get('Step_wood'), step_water=get('Step_water'), drips=get('Drip_'), birds=get('Bird_'), frogs=get('Frog_') + get('Cricket_'), thunder=get('Thunder_'), piano=get('Piano_')); LEV.save_current_level(); [EAL.save_loaded_asset(m, False) for m in M.values()]
def main():
    log('impor tekstur'); T = textures(); log('impor model'); M = meshes(); log('material', len(T), len(M)); global MPC; MPC = mpc = weather(); SF, FO, gr, wa, ra, sk, hi = surface(T), foliage(T), ground(T), water(mpc), rain(mpc), sky(T), hill(); X = instances(T, SF, FO); log('dunia'); os.environ.get('ATR_MODE') == 'mat' or world(mist(), T, M, X, gr, wa, ra, sk, hi, mpc); EAL.save_directory('/Game', False, True); EAL.does_directory_exist('/Game/Import') and EAL.delete_directory('/Game/Import')
attempt('main', main); open(os.path.join(R, 'Saved', 'build_report.txt'), 'w', encoding='utf8').write('SELESAI\nmasalah: %d\n%s\n' % (len(problems), '\n'.join(problems))); log('SELESAI masalah', len(problems))
