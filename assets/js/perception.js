// Project a deterministic, synthetic street scan into a transparent canvas.
window.createPerceptionScene = function (g) {
  const dark = ['#17416c','#1c6091','#388ac2','#57bff8','#68d9ff','#b4edff','#eeffff',
    '#279c9f','#3bdcb8','#93ffdd','#ffa651','#ffdf9f','#76ffe1','#72baff','#07101b',
    '#c4edfc','#65acc8','#0d2e48','#071320','#ff764b'];
  const light = ['#c5d7e2','#97b7ce','#608eb8','#3377b2','#0872a3','#004973','#062f52',
    '#308f89','#0a8278','#00564f','#da630c','#a04608','#007e70','#2071ca','#f4f8fa',
    '#f9feff','#90c4d4','#164a68','#203247','#da4621'];
  let seed = 143;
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
  function car(x,y,v,bc,velocity,ego=false) {
    layer();
    group.velocity=velocity;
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
    // The sensor platform stays at the center of the moving coordinate frame.
    if(ego){
      layer();
      group.velocity=0;
      const panel=(xyz,c,alpha=.91)=>face(xyz.map(p=>at(...p)),c,alpha);
      for(let k=profile.length-1;k>0;k--){
        const [a,h,r]=profile[k-1], [b,H,R]=profile[k];
        panel([[-r,a,h],[r,a,h],[R,b,H],[-R,b,H]],k===3||k===7?17:15);
      }
      face([...side(1),at(1,1,.18),at(1,-1,.18)],16,.93);
      panel([[.96,-.61,.93],[.81,-.30,1.4],[.8,.34,1.4],[.96,.64,.93]],17);
      line([at(.96,.03,.93),at(.8,.03,1.44)],16,2,1);
      line([at(1,-.94,.88),at(1,.92,.88)],15,1.35);
      line([at(1,-.94,.26),at(1,.92,.26)],17,2);
      for(const t of [-.63,.63]){
        for(const [r,c] of [[.36,18],[.23,15],[.16,17],[.065,16]]){
          face(Array.from({length:24},(_,i)=>at(1.017,t+r*cos(PI*i/12)/l,.36+r*sin(PI*i/12))),c,1);
        }
      }
      panel([[-.93,-1,.76],[.93,-1,.76],[1,-1,.28],[.92,-1,.18],[-.94,-1,.18]],15);
      line([at(-.94,-1,.29),at(.94,-1,.29)],17,2.2,.9);
      line([at(-.25,-1,.48),at(.25,-1,.48)],17,3.6,1);
      for(const u of [-1,1]){
        line([at(.47*u,-1,.68),at(.91*u,-1,.68),at(.96*u,-.9,.68)],19,3.6,1);
      }
      const disk=(r,h)=>Array.from({length:33},(_,i)=>[x+r*cos(PI*i/16),y+r*sin(PI*i/16),h]);
      for(const h of [1.53,1.6,1.67,1.74])face(disk(.22,h),17,1);
      line(disk(.225,1.66),12,1.3,.92);face(disk(.22,1.77),15,1);
    }
    if(bc)box(x,y,w+.21,l+.21,roof+(ego?.45:.23),bc);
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
  const sensor=[.08,-4.55,1.7];
  layer();
  group.velocity=0;
  for(let r=1.7;r<27;r+=.27+.018*r) {
    const arc=[];
    for(let a=0;a<6.29;a+=.145/r){
      const x=r*sin(a)+sensor[0],y=r*cos(a)+sensor[1];
      if(Math.abs(x)<10&&y>-12&&R()>.15)pt(x,y,0,R()>.92?3:1,.96,.06);
      if(r<10)arc.push([x,y,0]);
    }
    if(r<10&&Math.floor(r*10)%4===1)line(arc,2,.6,.41);
  }
  layer();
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
  car(-3.55,25.6,false,0,.9);
  car(.24,12.97,true,10,.64);
  car(-3.82,2.8,false,13,-.77);
  car(3.54,2.32,false,12,1.47);
  car(sensor[0],sensor[1],false,12,0,true);
  const vehicle=group;
  layer();
  tree(9.9,-3.53,4.71,1.4);
  tree(8,5.53,4.42,1.32);
  lightPole(6.62,-2.24,1);
  return function draw(now, theme, scale, scatter) {
    const colors = theme === 'light' ? light : dark;
    g.setTransform(scale,0,0,scale,g.canvas.width/2,g.canvas.height/2+16*scale);
    const a=.56+.125*sin((now-4.8)*.39), b=.525+.047*cos(now*.64), ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    const sweep=t=>.95*sin(t*1.78), azimuth=sweep(now);
    const dx=sin(azimuth),dy=cos(azimuth);
    let travel=0;
    function path(points) {
      g.beginPath();
      for(const [x,y0,z] of points){
        const y=y0+travel;
        const t=y*ca-x*sa, k=25*31/(31+t*cb-z*sb);
        g.lineTo((x*ca+y*sa)*k,(-t*sb-z*cb)*k);
      }
    }
    function stroke(points,c,width,alpha) {
      path(points);
      g.strokeStyle=colors[c];g.lineWidth=width;g.globalAlpha=alpha;g.stroke();
    }
    const at=(q,r,z=.065)=>[sensor[0]+r*sin(q),sensor[1]+r*cos(q),z];
    function guidance(){
      // Project the path into the lane. Chevrons flow toward the next vehicle.
      const start=sensor[1]+2, end=8.6;
      path([[-1.32,start,.04],[1.32,start,.04],[1.32,end,.04],[-1.32,end,.04]]);
      g.fillStyle=colors[8];g.globalAlpha=.105;g.fill();
      for(const side of [-1,1]){
        const x=1.32*side, rail=[[x,start,.06],[x,end,.06]];
        stroke(rail,8,6,.14);stroke(rail,12,1.2,.82);
      }
      for(let i=0;i<6;i++){
        const u=(now*.38+i/6)%1, y=start+(end-start)*u;
        const arrow=[[-.58,y,.08],[0,y+.56,.08],[.58,y,.08]];
        const opacity=Math.min(1,6*u,4*(1-u));
        stroke(arrow,8,6,.21*opacity);stroke(arrow,9,1.9,.96*opacity);
      }
      // A rotating laser sheet and a short fading trail from the roof scanner.
      const range=14, ray=at(azimuth,range);
      for(let i=1;i<=20;i++){
        const q=sweep(now-i*.014),prev=sweep(now-(i-1)*.014);
        path([sensor,at(q,range),at(prev,range)]);
        g.fillStyle=colors[4];g.globalAlpha=.23*(1-i/21);g.fill();
      }
      path([sensor,ray,at(azimuth,range,2.5)]);
      g.fillStyle=colors[3];g.globalAlpha=.18;g.fill();
      stroke([sensor,ray],4,4,.19);stroke([sensor,ray],5,1.25,.92);
      stroke([sensor,at(azimuth,range,2.5)],4,.87,.7);
      const sector=Array.from({length:61},(_,i)=>at(i/30-1,range));
      stroke(sector,4,.86,.59);
      for(let i=-12;i<=12;i++){
        const q=i/12;
        stroke([at(q,range),at(q,range+(i%3?.24:.55))],4,1.06,.72);
      }
    }
    const returns=[];
    for(const obj of layers){
      // Relative motion is applied to the points, surfaces and tracking box together.
      travel=(obj.velocity??-1.03)*(now-4.8);
      returns.length=0;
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
          const x=data[l],y=data[l+1]+travel,z=data[l+2],t=y*ca-x*sa, k=25*31/(31+t*cb-z*sb);
          const u=(x*ca+y*sa)*k,v=(-t*sb-z*cb)*k;
          if(Math.abs(u)>330||Math.abs(v)>250||k<=0)continue;
          const size=data[l+3]*(.53+.024*k);
          if(scatter && scatter(u,v,16,size,l))continue;
          g.fillRect(u-size/2,v-size/2,size,size);
          const sx=x-sensor[0],sy=y-sensor[1],depth=sx*dx+sy*dy;
          if(depth>2&&depth<14.2&&Math.abs(sx*dy-sy*dx)<.08+.032*depth&&z<2.6)returns.push(u,v);
        }
      }
      g.globalAlpha=.85;g.fillStyle=colors[5];
      for(let i=0;i<returns.length;i+=2)g.fillRect(returns[i]-.79,returns[i+1]-.79,1.58,1.58);
      for(const [v,c,width,alpha] of obj.lines){
        path(v);
        g.globalAlpha=alpha;g.strokeStyle=colors[c];g.lineWidth=width;g.stroke();
      }
      if(obj===street){
        travel=0;
        guidance();
        const wave=((now+1.45)%3.8)*4.5;
        const intensity = Math.min(1,wave/4,(17.1-wave)/7);
        const count=145;
        const arc=(r,backwards)=>{
          for(let i=0;i<=count;i++){
            const q=(backwards?-1:1)*2*PI*i/count;
            const x=r*sin(q)+sensor[0], y=r*cos(q)+sensor[1], t=y*ca-x*sa, k=25*31/(31+t*cb);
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
      if(obj===vehicle){
        const [x,y,z]=sensor, t=y*ca-x*sa, k=25*31/(31+t*cb-z*sb);
        const u=(x*ca+y*sa)*k,v=(-t*sb-z*cb)*k;
        const glow=g.createRadialGradient(u,v,0,u,v,15);
        glow.addColorStop(0,colors[12]);glow.addColorStop(1,colors[12]+'00');
        g.fillStyle=glow;g.globalAlpha=.66;g.fillRect(u-15,v-15,30,30);
      }
    }
  };
};
