"""Render the exact JavaScript Core meshes and GLSL shaders off-screen with
Mesa EGL / OpenGL ES. Development-only; not required on Vercel.
Usage: python tools/render_core.py public/assets/core-poster.webp
Requires system libEGL, libGLESv2, Node.js, Pillow and NumPy.
"""
from pathlib import Path
import ctypes as c
import json, os, subprocess, sys
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
os.environ.setdefault("EGL_PLATFORM","surfaceless")
os.environ.setdefault("LIBGL_ALWAYS_SOFTWARE","1")
E=c.CDLL("libEGL.so.1"); G=c.CDLL("libGLESv2.so.2")
I=c.c_int; U=c.c_uint; P=c.c_void_p; F=c.c_float; B=c.c_ubyte
def bind(lib,n,r,args):
    fn=getattr(lib,n);fn.restype=r;fn.argtypes=args;return fn
def egl(n,r,*a):return bind(E,n,r,list(a))
def gl(n,r,*a):return bind(G,n,r,list(a))
getDisplay=egl("eglGetDisplay",P,P)
init=egl("eglInitialize",U,P,c.POINTER(I),c.POINTER(I))
choose=egl("eglChooseConfig",U,P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I))
bindAPI=egl("eglBindAPI",U,U)
surface=egl("eglCreatePbufferSurface",P,P,P,c.POINTER(I))
context=egl("eglCreateContext",P,P,P,P,c.POINTER(I))
current=egl("eglMakeCurrent",U,P,P,P,P)
destroy_surface=egl("eglDestroySurface",U,P,P)
destroy_context=egl("eglDestroyContext",U,P,P)
term=egl("eglTerminate",U,P)
geterr=egl("eglGetError",U)
display=getDisplay(None);major=I();minor=I()
assert display and init(display,c.byref(major),c.byref(minor)),hex(geterr())
cfg=(I*15)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,16,0x3038)
conf=P();count=I()
assert choose(display,cfg,c.byref(conf),1,c.byref(count)) and count.value,hex(geterr())
assert bindAPI(0x30A0)
w=h=1000
surf=surface(display,conf,(I*5)(0x3057,w,0x3056,h,0x3038))
ctx=context(display,conf,None,(I*3)(0x3098,2,0x3038))
assert surf and ctx and current(display,surf,surf,ctx),hex(geterr())
getstr=gl('glGetString',c.c_char_p,U)
print('EGL',major.value,minor.value,'GL renderer',getstr(0x1F01).decode(),'version',getstr(0x1F02).decode())

params=[float(v) for v in sys.argv[2:]] if len(sys.argv)>2 else [0,0,0,-1,1]
assert len(params)==5
source=subprocess.check_output(['node','-e',"""const a=require('./public/assets/portfolio.js');
console.log(JSON.stringify({geometry:a.makeGeometry(),frame:a.buildFrame(...JSON.parse(process.argv[1])),vs:a.shaderVS,fs:a.shaderFS}));""",json.dumps(params)],cwd=ROOT)
scene=json.loads(source)
create=gl('glCreateShader',U,U);src=gl('glShaderSource',None,U,I,c.POINTER(c.c_char_p),c.POINTER(I));compile_=gl('glCompileShader',None,U)
getshader=gl('glGetShaderiv',None,U,U,c.POINTER(I));shaderlog=gl('glGetShaderInfoLog',None,U,I,c.POINTER(I),c.c_char_p)
def shader(kind,text):
    sh=create(kind);source=c.c_char_p(text.encode());size=I(len(text.encode()));src(sh,1,c.byref(source),c.byref(size));compile_(sh)
    ok=I();getshader(sh,0x8B81,c.byref(ok))
    if not ok.value:
        msg=c.create_string_buffer(8192);shaderlog(sh,len(msg),None,msg);raise RuntimeError(msg.value.decode())
    return sh
vs=shader(0x8B31,scene['vs']);fs=shader(0x8B30,scene['fs'])
program=gl('glCreateProgram',U)()
attach=gl('glAttachShader',None,U,U);attach(program,vs);attach(program,fs);gl('glLinkProgram',None,U)(program)
ok=I();gl('glGetProgramiv',None,U,U,c.POINTER(I))(program,0x8B82,c.byref(ok))
if not ok.value:
    msg=c.create_string_buffer(8192);gl('glGetProgramInfoLog',None,U,I,c.POINTER(I),c.c_char_p)(program,len(msg),None,msg);raise RuntimeError(msg.value.decode())
gl('glUseProgram',None,U)(program)
getu=gl('glGetUniformLocation',I,U,c.c_char_p)
geta=gl('glGetAttribLocation',I,U,c.c_char_p)
loc={n:getu(program,('u_'+n).encode()) for n in ('model','vp','base','accent','emit','alpha','unlit','points','pointSize','pattern')}
assert all(x>=0 for x in loc.values()),loc
pos=geta(program,b'a_position');norm=geta(program,b'a_normal')
assert pos>=0 and norm>=0
gen=gl('glGenBuffers',None,I,c.POINTER(U));bindbuf=gl('glBindBuffer',None,U,U);upload=gl('glBufferData',None,U,c.c_ssize_t,P,U)
modes={'TRIANGLES':4,'LINES':1,'POINTS':0}
for mesh in scene['geometry'].values():
    buf=U();gen(1,c.byref(buf));bindbuf(0x8892,buf)
    v=np.asarray(mesh['v'],dtype=np.float32)
    upload(0x8892,v.nbytes,v.ctypes.data,0x88E4);mesh['buf']=buf;mesh['count']=v.size//6
enableatt=gl('glEnableVertexAttribArray',None,U);enableatt(pos);enableatt(norm)
enable=gl('glEnable',None,U);enable(0x0B71);enable(0x0BE2);gl('glDepthFunc',None,U)(0x0203)
gl('glBlendFuncSeparate',None,U,U,U,U)(0x0302,0x0303,1,0x0303)
gl('glViewport',None,I,I,I,I)(0,0,w,h);gl('glClearColor',None,F,F,F,F)(0,0,0,0);gl('glClear',None,U)(0x4100)
mat=gl('glUniformMatrix4fv',None,I,I,B,c.POINTER(F));vec=gl('glUniform3fv',None,I,I,c.POINTER(F));flt=gl('glUniform1f',None,I,F)
attrib=gl('glVertexAttribPointer',None,U,I,U,B,I,P);depth=gl('glDepthMask',None,B);draw=gl('glDrawArrays',None,U,I,I)
frame=scene['frame'];mat(loc['vp'],1,0,(F*16)(*frame['vp']));flt(loc['pointSize'],3.2)
commands=sorted(frame['draws'],key=lambda d:d['alpha']!=1)
for d in commands:
    m=scene['geometry'][d['id']];bindbuf(0x8892,m['buf']);attrib(pos,3,0x1406,0,24,None);attrib(norm,3,0x1406,0,24,P(12))
    mat(loc['model'],1,0,(F*16)(*d['m']));vec(loc['base'],1,(F*3)(*d['b']));vec(loc['accent'],1,(F*3)(*d['a']))
    for n,k in [('emit','e'),('alpha','alpha'),('unlit','unlit')]:flt(loc[n],d[k])
    flt(loc['points'],1 if m['mode']=='POINTS' else 0);flt(loc['pattern'],1 if d['id']=='sphere' else 0);depth(int(d['alpha']==1));draw(modes[m['mode']],0,m['count'])
depth(1);gl('glFinish',None)();err=gl('glGetError',U)();assert err==0,hex(err)
pixels=np.empty((h,w,4),dtype=np.uint8);gl('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,pixels.ctypes.data)
assert gl('glGetError',U)()==0
pixels=np.flipud(pixels).copy()
# EGL target stores premultiplied RGBA; PNG/WebP require straight alpha.
alpha=pixels[:,:,3].astype(np.float32)
mask=alpha>0
rgb=pixels[:,:,:3].astype(np.float32)
rgb[mask]*=(255/alpha[mask,None]);pixels[:,:,:3]=np.clip(rgb,0,255).astype(np.uint8)
assert np.count_nonzero(pixels[:,:,3]>0)>50000,'No visible geometry'
path=Path(sys.argv[1]);Image.fromarray(pixels,'RGBA').save(path,quality=91,method=6)
print('Rendered',path,'nontransparent pixels',np.count_nonzero(mask),'draws',len(commands),'GL error',err)
current(display,None,None,None);destroy_context(display,ctx);destroy_surface(display,surf);term(display)
