"""Prepara las texturas de la prueba de estilo. Uso: texturas_fase2.py <recursos_sistema> <carpeta_pelo> <carpeta_vestido> <salida>"""
import sys,glob
import numpy as np
from PIL import Image, ImageFilter
SYS,PELO,VES,OUT=sys.argv[1:]
def lum(im): return np.asarray(im.convert('RGB')).astype(float)@[.3,.59,.11]
def gris(L,c=1.0,ref=None):
    # detalle relativo: 128 = tono plano
    r=ref or np.median(L); return np.clip(128*(L/r)**c,0,255).astype('uint8')
# Piel: se quita el poro fotográfico y se conserva el volumen pintado
p=Image.open(f'{SYS}/skins/young_african_female/young_darkskinned_female_diffuse.png').convert('RGB').resize((2048,2048),Image.LANCZOS)
p=p.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(1.5))
G=gris(lum(p)).astype(float)
# Segunda piel: el torso y las piernas quedan de tono plano, sin detalle anatómico
m=Image.new('L',(2048,2048),255); m.paste(0,(0,0,1260,1700)); m=np.asarray(m.filter(ImageFilter.GaussianBlur(12)))/255.
Image.fromarray((128*(1-m)+G*m).astype('uint8')).resize((1024,1024),Image.LANCZOS).save(f'{OUT}/piel.webp',quality=88)
def con_alfa(src,dst,n,c=1.0):
    im=Image.open(src).convert('RGBA').resize((n,n),Image.LANCZOS); a=np.asarray(im)[...,3]; L=lum(im)
    g=gris(L,c,np.median(L[a>128])); Image.fromarray(np.dstack([g,g,g,a]),'RGBA').save(dst,quality=88,exact=True)
con_alfa(f'{PELO}/Adriennehairtex1.png',f'{OUT}/pelo.webp',1024,1.3)
con_alfa(f'{SYS}/eyebrows/eyebrow001/eyebrow001.png',f'{OUT}/cejas.webp',256)
con_alfa(f'{SYS}/eyelashes/eyelashes02/eyelashes02.png',f'{OUT}/pestanas.webp',512)
Image.open(f'{SYS}/eyes/materials/brownlight_eye.png').convert('RGBA').resize((512,512),Image.LANCZOS).save(f'{OUT}/ojos.webp',quality=90,exact=True)
# Vestido: R = detalle, G = máscara de la cinta dorada
a=np.asarray(Image.open(f'{VES}/goddessdress5tex5.png').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(float)
oro=np.clip((a[...,0]-a[...,2]-10)/40,0,1); oro[:822]=0; L=a@[.3,.59,.11]
# Satén liso: se descarta el estampado original
R=np.where(oro>.3,np.clip(128*L/160,0,255),128); Image.fromarray(np.dstack([R,oro*255,oro*0]).astype('uint8')).save(f'{OUT}/vestido.webp',quality=92)
