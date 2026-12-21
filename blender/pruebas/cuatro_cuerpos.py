import bpy,sys,time,math,os,json
from mathutils import Vector
A,OUT=sys.argv[sys.argv.index('--')+1:]
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as Tg
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def mac(**k):
    d=Tg.get_default_macro_info_dict(); d.update(k); return d
# age>=0.5: adultos (0.5 = 25 anos en MakeHuman)
C=[("promedio",mac(gender=0.0,age=.5),{},"female_casualsuit01","young_african_female","bob02"),
("cadera_ancha",mac(gender=0.0,age=.6,weight=.95,height=.35),{"hip-scale-horiz-incr":1.0,"hip-scale-depth-incr":.7},"female_casualsuit01","middleage_caucasian_female","long01"),
("alto_musculoso",mac(gender=1.0,age=.5,muscle=.95,height=.8),{},"male_casualsuit04","young_asian_male","short02"),
("bajo_mayor",mac(gender=1.0,age=.9,weight=.8,height=.2),{},"male_casualsuit04","old_african_male","short04")]
res=[]
for i,(n,m,ex,ropa,piel,pelo) in enumerate(C):
    t=time.time(); b=H.create_human(macro_detail_dict=m)
    for k,v in ex.items():
        Tg.load_target(b,Tg.target_full_path(k),weight=v,name=k)
    f=lambda d,x,e: os.path.join(A,d,x,x+e)
    H.set_character_skin(f("skins",piel,".mhmat"),b,skin_type="MAKESKIN")
    fs=[f"{A}/eyes/low-poly/low-poly.mhclo",f("clothes",ropa,".mhclo"),f("clothes","shoes01",".mhclo"),f("hair",pelo,".mhclo"),f("eyebrows","eyebrow001",".mhclo")]
    for p in fs:
        if os.path.exists(p): H.add_mhclo_asset(p,b,subdiv_levels=0,asset_type="Eyes" if "/eyes/" in p else "Clothes")
        else: print("FALTA",p)
    for o in [b]+list(b.children_recursive):
        if o.parent is None or o is b: o.location.x+=(i-1.5)*1.0
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get(); e=b.evaluated_get(dg); me=e.to_mesh()
    zs=[v.co.z for v in me.vertices]
    res.append(dict(n=n,altura=round(max(zs)-min(zs),3),verts=len(b.data.vertices),visibles=len(me.vertices),seg=round(time.time()-t,1),prendas=[(o.name,len(o.data.vertices)) for o in b.children_recursive if o.type=="MESH"]))
print("RES",json.dumps(res))
sc=bpy.context.scene; sc.render.engine="CYCLES"; sc.cycles.samples=16; sc.cycles.use_denoising=True
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.8,.85,.9,1)
s=bpy.data.objects.new("s",bpy.data.lights.new("s","SUN")); s.data.energy=2.5; s.rotation_euler=(.9,.2,.4); sc.collection.objects.link(s)
c=bpy.data.objects.new("c",bpy.data.cameras.new("c")); sc.collection.objects.link(c); sc.camera=c; c.data.type="ORTHO"; c.data.ortho_scale=4.2
sc.render.resolution_x=1300; sc.render.resolution_y=660
for nom,y,r in(("frente",-10,0),("espalda",10,math.pi)):
    c.location=(0,y,.95); c.rotation_euler=(math.pi/2,0,r); sc.render.filepath=f"{OUT}/{nom}.png"; bpy.ops.render.render(write_still=True)
