// Project a deterministic, synthetic street scan into a transparent canvas.
window.createPerceptionScene = function (canvas) {
  const g = canvas.getContext('2d');
  if (!g) return { setRunning() {}, setTheme() {} };
  const dark = ['#17416c','#1c6091','#388ac2','#57bff8','#68d9ff','#b4edff','#eeffff',
    '#279c9f','#3bdcb8','#93ffdd','#ffa651','#ffdf9f','#76ffe1','#72baff','#07101b'];
  const light = ['#c5d7e2','#97b7ce','#608eb8','#3377b2','#0872a3','#004973','#062f52',
    '#308f89','#0a8278','#00564f','#da630c','#a04608','#007e70','#2071ca','#f4f8fa'];
  let colors = dark, seed = 143, now = 0, running = false, frame, last;
  const R = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const { sin, cos, sqrt, PI } = Math;
  const layers = [];
  let group;
  function layer() {
    group = { pts: Array.from({length: dark.length}, () => []), lines: [], faces: [] };
    layers.push(group);
  }
  function pt(x,y,z,c,s=1,j=.017) {
    group.pts[c].push(x+(R()-.5)*j, y+(R()-.5)*j, z+(R()-.5)*j, s*(.6+.72*R()));
  }
  function dots(a,b,c,s=1,step=.085,j=.018) {
    const [x,y,z]=a, dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
    const n=Math.ceil(Math.hypot(dx,dy,dz)/step);
    for(let i=0;i<n;i++){
      const f=(i+.4*R())/n;
      pt(x+dx*f,y+dy*f,z+dz*f,c,s,j);
    }
  }
  function line(coords,c=3,w=.6,alpha=.7) {group.lines.push([coords,c,w,alpha]);}
  function face(coords,c=14,alpha=.91) {group.faces.push([coords,c,alpha]);}
  function box(x,y,w,d,h,c) {
    const quad = z=>[[x-w,y-d,z],[x+w,y-d,z],[x+w,y+d,z],[x-w,y+d,z],[x-w,y-d,z]];
    const low=quad(.035), high=quad(h);
    line(low,c,1.05,.65);
    line(high,c,1.22,.98);
    for(let i=0;i<4;i++) {
      line([low[i],high[i]],c,1,i===3?.38:.91);
      pt(...high[i],c,2.7,0);
    }
  }
  function car(x,y,v,bc) {
    layer();
    const w=v?.99:.91, l=v?2.53:2.17, roof=v?2.18:1.5;
    const at=(u,t,h)=>[x+u*w,y+t*l,h];
    const p=(u,t,h,c,s=1.22)=>pt(...at(u,t,h),c,s);
    const edge=(a,b,c=6,s=1.16)=>dots(at(...a),at(...b),c,s,.066);
    const profile=v?[[-1,.81,.99],[-.95,2.04,.9],[-.85,roof,.87],[.58,roof,.86],[.71,2.04,.89],[.94,1,.97],[1,.91,.98]]
      :[[-1,.76,.93],[-.91,.88,.98],[-.69,.94,.94],[-.36,1.42,.79],[-.22,roof,.77],[.27,roof,.75],[.38,1.44,.79],[.72,.92,.95],[.94,.82,.96],[1,.72,.92]];
    const side=u=>profile.map(([t,h,r])=>at(r*u,t,h));
    face([...side(1), at(1,1,.12),at(1,-1,.12)]);
    face([...side(-1),...side(1).reverse()]);
    face([at(-1,-1,.12),at(-1,-1,.83),at(1,-1,.83),at(1,-1,.12)]);
    for(let k=1;k<profile.length;k++){
      const [a,h,w0]=profile[k-1], [b,H,w1]=profile[k], win=(v?k===1:k===3||k===7);
      const rows=Math.ceil((b-a)*l/.095+Math.abs(H-h)*5);
      for(let i=0;i<rows;i++){
        const f=i/rows, z=h+(H-h)*f, t=a+(b-a)*f, r=w0+(w1-w0)*f;
        for(let u=-1;u<=1;u+=.094) {
          if(win&&R()<.68)continue;
          p(u*r,t,z+.04*(1-u*u),win?2:R()<.24?6:bc===12?8:4);
        }
      }
      for(const u of [-1,1])edge([u*w0,a,h],[u*w1,b,H],5);
      edge([-w0,a,h],[w0,a,h],k===1?6:5);
    }
    for(let u=-.95;u<=1;u+=.088){
      for(let z=.21;z<.79;z+=.09)p(u,-1,z,z<.4?2:4);
      if(Math.abs(u)>.53)for(let z=.57;z<.76;z+=.07)p(u,-1.012,z,10,1.65);
      if(Math.abs(u)<.28)p(u,-1.01,.49,6);
    }
    for(let t=-.96;t<1;t+=.041) {
      for(let z=.18;z<.88;z+=.09){
        if(Math.pow(Math.abs(t)-.63,2)*l*l+(z-.32)**2<.13)continue;
        p(1,t,z,z>.72?5:2+Math.floor(R()*3));
      }
      if(t>-.6&&t<.59)for(let z=.98;z<(v?2:1.37);z+=.13) {
        if(v||R()<.17||Math.abs(t)<.04)p(1-(z-.94)*.24,t,z,v?3:2,1);
      }
    }
    for(const t of [-.63,.63])for(let a=0;a<6.29;a+=.16){
      for(const r of [.19,.31])p(1.01,t+cos(a)*r/l,.32+sin(a)*r,r>.2?2:5,1.22);
    }
    edge([1,-.94,.91],[1,.88,.91],5);
    edge([1,-.9,.18],[1,.91,.18],3);
    edge([.95,-1,.32],[-.95,-1,.32],4);
    edge([1,.08,.91],[.78,.08,roof],4);
    for(const u of [-1,1])edge([u,.56,1],[1.18*u,.52,1.02],6);
    if(bc)box(x,y,w+.21,l+.21,roof+.23,bc);
  }
  function tree(x,y,h,r) {
    for(let n=0;n<5;n++)dots([x+.09*cos(n*2),y+.09*sin(n*2),0],[x,y,h],n%2?2:3,.97,.13);
    for(let i=0;i<10;i++) {
      const a=i*2.4, d=r*(.18+R()*.65), cx=x+cos(a)*d, cy=y+sin(a)*d, cz=h+r*(R()-.4);
      dots([x,y,h*.52],[cx,cy,cz],2,.92,.11,.07);
      for(let k=0;k<84;k++) {
        const u=2*PI*R(), f=2*R()-1,b=r*(.19+.51*R()),rad=b*sqrt(1-f*f);
        pt(cx+rad*cos(u),cy+rad*sin(u),cz+f*b*1.32,R()<.055?8:f>.2?7:R()<.36?1:2,1.14);
      }
    }
  }
  function facade(x,y,len,h){
    for(let a=0;a<len;a+=.18)for(let z=0;z<h;z+=.22) {
      if(R()<.52)continue;
      const edge=z%2.8<.28 || a%1.6<.21;
      pt(x,y+a,z,edge?2:R()>.5?1:0,edge?1.16:.93,.08);
    }
    for(let z=0;z<h;z+=2.8){
      dots([x,y,z],[x,y+len,z],2,.95,.13);
      for(let i=0;i<8;i++)dots([x-i*.46,y,z],[x-i*.46,y,z+2.6],1,1,.22);
    }
    dots([x,y,0],[x,y,h],3);
  }
  function lightPole(x,y,dir) {
    for(let i=0;i<3;i++)dots([x+i*.04,y,0],[x+i*.04,y,5.8],i===1?4:2,1.04,.09);
    dots([x,y,5.8],[x+dir*2,y,5.8],4,1.22,.078);
    dots([x,y,5.2],[x+dir*.95,y,5.8],3,1,.081);
    for(let i=0;i<3;i++)for(let a=0;a<6.3;a+=.55)pt(x+dir*1.8+.115*cos(a),y,5.56-i*.28+.116*sin(a),i===2?9:2,i===2?1.52:1);
  }
  layer();
  facade(-10.6,-5,8,8.8);facade(-11,3,5,6.9);facade(-10.8,13,14,12);
  for(let i=0;i<3500;i++)pt(R()*27-13.5,17+R()*22,R()*10,Math.floor(R()*3),.9);
  for(let i=0;i<4650;i++) {
    const x=R()*21-10.5,y=R()*36-12;
    pt(x,y,0,Math.abs(x)>5.45?1+Math.floor(R()*2):R()>.85?2:1,.95);
  }
  // Ground returns on concentric scan lines, with range-dependent spacing.
  for(let r=1.7;r<27;r+=.27+.018*r) {
    const arc=[];
    for(let a=0;a<6.29;a+=.145/r){
      const x=r*sin(a),y=r*cos(a)-4.3;
      if(Math.abs(x)<10&&y>-12&&R()>.15)pt(x,y,0,R()>.92?3:1,.96,.06);
      if(r<10)arc.push([x,y,0]);
    }
    if(r<10&&Math.floor(r*10)%4===1)line(arc,2,.6,.41);
  }
  for(const u of [-1,1]){
    for(const [x,c] of [[5.45,5],[5.8,4],[6,3],[7.8,2],[9.2,2]])for(const [a,b] of [[-14,7.35],[12,29]]){
      dots([u*x,a,0],[u*x,b,0],c,1.32,.105);
      line([[u*x,a,.04],[u*x,b,.04]],c,.65,.52);
      if(x===5.8)dots([u*x,a,.18],[u*x,b,.18],3,1.33,.09);
    }
    for(let y=-13;y<27;y+=4.55){
      if(y>6&&y<11)continue;
      for(let i=0;i<2;i++)dots([u*1.82+i*.068,y,0],[u*1.82+i*.068,y+2.05,0],5,1.19,.09);
    }
  }
  for(let x=-5.2;x<5.2;x+=.93)for(let u=0;u<.42;u+=.115)dots([x+u,5.8,.03],[x+u,7.27,.03],R()>.7?5:3,1.2,.099);
  for(const y of [7.45,11.85])for(const d of [-1,1])dots([5.7*d,y,0],[15*d,y,0],4,1.27,.095);
  for(const y of [-6.5,-1.15,5.14,13.5,21])tree(-7.5,y,3.9+R(),1.22+.35*R());
  lightPole(-5.97,6,1);
  lightPole(5.94,12,-1);
  const street = group;
  car(-3.55,25.6,false,0);
  car(.24,12.97,true,10);
  car(-3.82,3.04,false,13);
  car(3.54,2.62,false,12);
  car(.08,-4.55,false,12);
  layer();
  tree(9.9,-3.53,4.71,1.4);
  tree(8,5.53,4.42,1.32);
  lightPole(6.62,-2.24,1);
  let mask;
  function draw() {
    const W=canvas.width,H=canvas.height;
    if(!W||!H||!mask)return;
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,W,H);
    const scale=Math.min(W/620,H/425);
    g.setTransform(scale,0,0,scale,W/2,H/2+16*scale);
    const a=.57+.04*sin(now*.31), b=.48+.018*sin(now*.53), ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    const sweep=((now+3.8)%8)*4.5-14;
    const wave=((now+2.7)%6)*2.85;
    function path(points) {
      g.beginPath();
      for(const [x,y,z] of points){
        const t=y*ca-x*sa, k=25*31/(31+t*cb-z*sb);
        g.lineTo((x*ca+y*sa)*k,(-t*sb-z*cb)*k);
      }
    }
    for(const obj of layers){
      for(const [v,c,alpha] of obj.faces){
        path(v);
        g.globalAlpha=alpha;
        g.fillStyle=colors[c];g.fill();
      }
      for(let i=0;i<obj.pts.length;i++){
        const data=obj.pts[i];
        g.fillStyle=colors[i];
        g.globalAlpha=.92;
        for(let l=0;l<data.length;l+=4){
          const x=data[l],y=data[l+1],z=data[l+2],t=y*ca-x*sa, k=25*31/(31+t*cb-z*sb);
          const u=(x*ca+y*sa)*k,v=(-t*sb-z*cb)*k;
          if(Math.abs(u)>330||Math.abs(v)>250||k<=0)continue;
          const glow=Math.max(0,1-Math.abs(y-sweep)*.45);
          const size=data[l+3]*(.53+.024*k)*(1+.47*glow);
          g.fillRect(u-size/2,v-size/2,size,size);
        }
      }
      for(const [v,c,width,alpha] of obj.lines){
        path(v);
        g.globalAlpha=alpha;g.strokeStyle=colors[c];g.lineWidth=width;g.stroke();
      }
      if(obj===street){
        const intensity = Math.min(1,wave/4,(17.1-wave)/7);
        const count=145;
        const arc=(r,backwards)=>{
          for(let i=0;i<=count;i++){
            const q=(backwards?-1:1)*2*PI*i/count;
            const x=r*sin(q), y=r*cos(q)-4.3, t=y*ca-x*sa, k=25*31/(31+t*cb);
            g.lineTo((x*ca+y*sa)*k,-t*sb*k);
          }
        };
        g.fillStyle=g.strokeStyle=colors[4];
        g.beginPath();arc(wave,false);g.closePath();
        g.lineWidth=.93;g.globalAlpha=.74*intensity;g.stroke();
        g.lineWidth=4;g.globalAlpha=.12*intensity;g.stroke();
        for(let i=0;i<7;i++){
          g.beginPath();arc(wave,false);
          arc(Math.max(0,wave-.32*i-.17),true);g.closePath();
          g.globalAlpha=intensity*(colors===dark?.032:.016);
          g.fill();
        }
      }
    }
    g.setTransform(1,0,0,1,0,0);
    g.globalAlpha=1;g.globalCompositeOperation='destination-in';
    g.drawImage(mask,0,0);
    g.globalCompositeOperation='source-over';
  }
  function resize(){
    const px=Math.min(window.devicePixelRatio||1,2);
    const w=Math.round(canvas.clientWidth*px),h=Math.round(canvas.clientHeight*px);
    if(!w||!h||mask&&canvas.width===w&&canvas.height===h)return;
    canvas.width=w;canvas.height=h;
    mask=document.createElement('canvas');mask.width=w;mask.height=h;
    const c=mask.getContext('2d');c.scale(w,h);
    const fade=c.createRadialGradient(.5,.5,.32,.5,.5,.499);
    fade.addColorStop(0,'#000');fade.addColorStop(.51,'rgba(0,0,0,.64)');fade.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=fade;c.fillRect(0,0,1,1);
    draw();
  }
  function loop(time){
    if(!running)return;
    if(time-last>=1000/25-1){
      now+=Math.min(.08,(time-last)*.001);
      last=time;draw();
    }
    frame=requestAnimationFrame(loop);
  }
  resize();
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  return {
    setRunning(value){
      if (running===!!value)return;
      running=!!value;
      if(running){last=performance.now();frame=requestAnimationFrame(loop);}
      else cancelAnimationFrame(frame);
    },
    setTheme(theme){
      const next=theme==='light'?light:dark;
      if(colors!==next){colors=next;draw();}
    }
  };
};
