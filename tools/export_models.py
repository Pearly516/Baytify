import vtk,math,re,pathlib,trimesh,numpy as np
from vtk.util.numpy_support import vtk_to_numpy
root=pathlib.Path(__file__).resolve().parents[1]
import sys;only=sys.argv[1:]  # optional product ids, e.g. `python tools/render.py 17`; default: all
for id,w,d,k,col in re.findall(r"id:(\d+),brand:.*?w:(\d+),d:(\d+),kind:'(\w+)',color:'(#[0-9a-f]+)'",(root/'src/data/products.js').read_text()):
 if only and id not in only:continue
 w,d=float(w)/100,float(d)/100; rgb=tuple(int(col[i:i+2],16)/255 for i in (1,3,5)); wood=(.35,.22,.13); cream=(.94,.91,.85)
 r=vtk.vtkRenderer();r.SetBackground(1,1,1);r.SetBackgroundAlpha(0);win=vtk.vtkRenderWindow();win.SetOffScreenRendering(1);win.SetAlphaBitPlanes(1);win.SetMultiSamples(4);win.AddRenderer(r);win.SetSize(300,300)
 meshes=[]
 def box(x,y,z,a,b,c,color):
  s=vtk.vtkParametricSuperEllipsoid();s.SetXRadius(a/2);s.SetYRadius(b/2);s.SetZRadius(c/2);s.SetN1(.18);s.SetN2(.18);src=vtk.vtkParametricFunctionSource();src.SetParametricFunction(s);src.SetUResolution(24);src.SetVResolution(24);m=vtk.vtkPolyDataMapper();m.SetInputConnection(src.GetOutputPort());act=vtk.vtkActor();act.SetMapper(m);act.SetPosition(x,y,z);p=act.GetProperty();p.SetColor(*color);p.SetAmbient(.3);p.SetDiffuse(.7);p.SetSpecular(.1);r.AddActor(act);src.Update();tri=vtk.vtkTriangleFilter();tri.SetInputConnection(src.GetOutputPort());tri.Update();poly=tri.GetOutput();v=vtk_to_numpy(poly.GetPoints().GetData()).copy()+[x,y,z];v=v[:,[0,2,1]];v[:,2]*=-1;faces=vtk_to_numpy(poly.GetPolys().GetConnectivityArray()).reshape(-1,3);mesh=trimesh.Trimesh(vertices=v,faces=faces,process=False);mesh.visual.vertex_colors=[int(q*255) for q in color]+[255];meshes.append(mesh)
 def legs(h):
  for x in [-w*.39,w*.39]:
   for y in [-d*.36,d*.36]:box(x,y,h/2,.055,.055,h,wood)
 if k in ('sofa','chair'):
  legs(.15);box(0,0,.24,w,d,.25,rgb);box(0,d*.36,.62,w,d*.24,.65,rgb);n=3 if k=='sofa' and w>1.8 else 2 if k=='sofa' else 1
  for i in range(n):
   x=(i-(n-1)/2)*w*.76/n;box(x,-d*.08,.43,w*.75/n,d*.67,.19,rgb);box(x,d*.23,.67,w*.75/n,d*.20,.43,rgb)
  for x in [-w*.44,w*.44]:box(x,0,.49,w*.12,d*.88,.35,rgb)
 elif k=='dining':
  legs(.43);box(0,0,.465,w*.98,d*.95,.07,rgb)
  for x in [-w*.39,w*.39]:box(x,d*.36,.67,.05,.05,.46,wood)
  box(0,d*.40,.73,w*.86,.05,.30,rgb)
 elif k=='bed':
  legs(.12);box(0,0,.22,w,d,.25,rgb);box(0,d*.46,.64,w,.12,1.05,rgb);box(0,0,.43,w*.95,d*.92,.25,cream);box(0,-d*.18,.59,w*.97,d*.59,.12,rgb)
  for x in ([-w*.23,w*.23] if w>1.2 else [0]):box(x,d*.28,.63,w*.42 if w>1.2 else w*.7,d*.22,.15,cream)
 elif k=='table':
  h=.73 if id in ('5','9') else .42;legs(h-.07);box(0,0,h-.035,w,d,.07,rgb)
 elif k=='storage':
  h=1.65 if id=='6' else .85;box(0,d*.44,h/2,w,.05,h,rgb)
  for x in [-w*.47,w*.47]:box(x,0,h/2,.06,d,h,rgb)
  for z in [.08,h*.35,h*.67,h]:box(0,0,z,w,d,.06,rgb)
  if id=='12':
   for z in [.2,.45,.7]:box(0,-d*.46,z,w*.9,.05,.22,rgb);box(0,-d*.51,z,.19,.035,.025,wood)
 else:
  box(0,0,.035,w,d,.07,wood);box(0,0,.7,.035,.035,1.35,wood);box(0,0,1.38,w*.9,d*.9,.33,rgb)
 trimesh.Scene(meshes).export(root/'public/furniture'/f'{id}.glb');
 cam=r.GetActiveCamera();cam.ParallelProjectionOn();h=r.ComputeVisiblePropBounds()[5];center=h/2
 for angle in []:
  if angle==-1:cam.SetPosition(0,0,8);cam.SetFocalPoint(0,0,0);cam.SetViewUp(0,1,0);cam.SetParallelScale(max(w,d)/2*1.02)
  else:
   a=math.radians(angle+25);cam.SetPosition(5*math.sin(a),-5*math.cos(a),3+center);cam.SetFocalPoint(0,0,center);cam.SetViewUp(0,0,1);cam.SetParallelScale(max(w,d,h)*.65)
  r.ResetCameraClippingRange();win.Render();f=vtk.vtkWindowToImageFilter();f.SetInput(win);f.SetInputBufferTypeToRGBA();f.ReadFrontBufferOff();f.Update();writer=vtk.vtkPNGWriter();writer.SetFileName(str(root/'public/furniture'/f'{id}-{angle}.png'));writer.SetInputConnection(f.GetOutputPort());writer.Write()
 win.Finalize()
