import bpy,sys,os,math,glob
SYS,MH,OUT,parte=sys.argv[sys.argv.index('--')+1:]
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as Tg
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
L=[["punkduck_evening_gown","elvs_50s_updo","toigo_stiletto_booties"],["punkduck_female_tight_jeans","mindfront_knitted_sweater_01","toigo_ankle_boots_female","elvs_micky_afro"],["elvs_gored_midi_skirt","punkduck_retro_top","dressupdoc_sandals1","punkduck_alpha7_curly"],["mindfront_f_dress_11","toigo_ballet_flats","toigo_blunt_bob_with_bangs"],["elvs_gored_elephant_pants","punkduck_sleeveless_shirt","punkduck_comfortable_sneakers","elvs_lara_hair"]]
def buscar(n):
    r=glob.glob(f"{MH}/**/{n}/*.mhclo",recursive=True)
    if not r: print("FALTA",n)
    return r[:1]
ext=parte=="extremo"
for i,ps in enumerate(L):
    m=Tg.get_default_macro_info_dict(); m.update(gender=0.0,age=.55 if ext else .5,weight=.95 if ext else .5,height=.4 if ext else .55,cupsize=.9 if ext else .5)
    b=H.create_human(macro_detail_dict=m)
    if ext:
        for k in("hip-scale-horiz-incr","hip-scale-depth-incr"): Tg.load_target(b,Tg.target_full_path(k),weight=.9,name=k)
    H.set_character_skin(f"{SYS}/skins/{['young_african_female','young_asian_female','young_african_female','middleage_caucasian_female','young_asian_female'][i]}/{['young_african_female','young_asian_female','young_african_female','middleage_caucasian_female','young_asian_female'][i]}.mhmat",b,skin_type="MAKESKIN")
    H.add_mhclo_asset(f"{SYS}/eyes/low-poly/low-poly.mhclo",b,subdiv_levels=0,asset_type="Eyes")
    H.add_mhclo_asset(f"{SYS}/eyebrows/eyebrow001/eyebrow001.mhclo",b,subdiv_levels=0)
    for p in ps:
        for f in buscar(p):
            try: H.add_mhclo_asset(f,b,subdiv_levels=0)
            except Exception as e: print("FALLA",p,repr(e)[:150])
    b.location.x+=(i-2)*.95
sc=bpy.context.scene; sc.render.engine="CYCLES"; sc.cycles.samples=12; sc.cycles.use_denoising=True; sc.cycles.transparent_max_bounces=16
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.8,.85,.9,1)
s=bpy.data.objects.new("s",bpy.data.lights.new("s","SUN")); s.data.energy=2.5; s.rotation_euler=(.9,.2,.4); sc.collection.objects.link(s)
c=bpy.data.objects.new("c",bpy.data.cameras.new("c")); sc.collection.objects.link(c); sc.camera=c; c.data.type="ORTHO"; c.data.ortho_scale=4.9
sc.render.resolution_x=1400; sc.render.resolution_y=600; sc.render.threads_mode="FIXED"; sc.render.threads=2
c.location=(0,-10,.9); c.rotation_euler=(math.pi/2,0,0); sc.render.filepath=f"{OUT}/{parte}.png"; bpy.ops.render.render(write_still=True)
