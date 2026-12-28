# Chụp 20 con quái, trùm từ model thật (nền trong suốt) cho Sổ tay. Chạy từ thư mục online khi 'vite --mode tinh --port 5179' đang mở; cần playwright, pillow.
import base64,io
from playwright.sync_api import sync_playwright
from PIL import Image
JS="""async (i)=>{ const v=thu.view,D=(await import('/src/sim/data.js')).ENEMIES,THREE=await import('/node_modules/.vite/deps/three.js');
 const ten=['yeutinh','doi','tusi','linhcanh','quychuong','linhxuong','bupbe','nutu','thapnen','tuongda','khongdau','thangat','daohuyet','chetchim','caibong','kegaclo','phuthuy','phongcam','chuate','chuate2','chuot','nhen','bantay','guong','bo','denlong','songsinh'][i],l=v.loai[ten];
 const N=560,rt=new THREE.WebGLRenderTarget(N,N,{stencilBuffer:true,samples:4}),cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,60);
 const cu=v.scene.children.map(c=>[c,c.visible]); v.scene.children.forEach(c=>c.visible=c===l.group); for(const x of Object.values(v.loai))x.begin();
 const an=[];l.group.traverse(m=>{if(m.material?.stencilWrite){an.push(m);m.visible=false}}); const k=l.tao(); k.y=0; k.x=0;k.z=0; k.yaw=Math.PI/4+.45; k.tinh(.3); l.dat(k,{sang:1.15}); for(const x of Object.values(v.loai))x.end();
 const h=l.head.cao*1.05, s=h*.95; Object.assign(cam,{left:-s,right:s,top:s,bottom:-s}); cam.updateProjectionMatrix(); cam.position.set(20*.7,h*.5+5,20*.7); cam.lookAt(0,h*.5,0);
 const ink=v.kho.uni.uInk.value,sz=v.size.value.clone(); v.kho.uni.uInk.value=2.6; v.size.value.set(N/2,N/2); const cc=new THREE.Color(); v.r.getClearColor(cc); v.r.setClearColor(0,0); v.r.setRenderTarget(rt); v.r.clear(); v.r.render(v.scene,cam); const b=new Uint8Array(N*N*4); v.r.readRenderTargetPixels(rt,0,0,N,N,b); v.r.setRenderTarget(null); v.r.setClearColor(cc,1); v.kho.uni.uInk.value=ink; v.size.value.copy(sz); cu.forEach(([c,x])=>c.visible=x);an.forEach(m=>m.visible=true); rt.dispose();
 let o='';for(let q=0;q<b.length;q+=32768)o+=String.fromCharCode(...b.subarray(q,q+32768)); return [N,btoa(o),ten]; }"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':500,'height':400}); pg.on('pageerror',lambda e:print('ERR',str(e)[:400])); pg.goto('http://localhost:5179/'); pg.wait_for_selector('.nv',timeout=90000); pg.wait_for_function('thu.view.du && thu.view.loai.chuate2 && thu.view.loai.songsinh',timeout=120000)
    tong=0
    for i in range(27):
        N,d,t=pg.evaluate(JS,i); im=Image.frombytes('RGBA',(N,N),base64.b64decode(d)).transpose(Image.FLIP_TOP_BOTTOM); bb=im.getbbox()
        if not bb: print('trong',t); continue
        im=im.crop(bb); s=max(im.size); q=Image.new('RGBA',(s,s)); q.paste(im,((s-im.width)//2,s-im.height)); q=q.resize((216,216),Image.LANCZOS)
        q.save(f'public/art/q{i}.webp',quality=84,method=6); import os; tong+=os.path.getsize(f'public/art/q{i}.webp')
    print(tong); b.close()
