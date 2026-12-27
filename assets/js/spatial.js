// Project a deterministic, indoor point cloud into a transparent canvas.
window.createSpatialScene = function (canvas) {
  const g = canvas.getContext('2d');
  if (!g) return { setRunning() {}, setTheme() {} };
  const dark = ['#153956','#205d89','#388ac2','#57bff8','#68d9ff','#b4edff','#eeffff',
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
    group.pts[c].push(x+(R()-.5)*j, y+(R()-.5)*j, z+(R()-.5)*j, s*(.72+.57*R()));
  }
  function dots(a,b,c,s=1,step=.049,j=.018) {
    const [x,y,z]=a, dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
    const n=Math.ceil(Math.hypot(dx,dy,dz)/step);
    for(let i=0;i<n;i++){
      const f=(i+.4*R())/n;
      pt(x+dx*f,y+dy*f,z+dz*f,c,s,j);
    }
  }
  function line(coords,c=3,w=.6,alpha=.7) {group.lines.push([coords,c,w,alpha]);}
  function face(coords,c=14,alpha=.91) {group.faces.push([coords,c,alpha]);}

  // Sample the visible surfaces of each item, keeping the layers in depth order.
  function plank(x,y,z,w,d,h,c=3,gap=.06) {
    const rect=t=>[[x,y,t],[x+w,y,t],[x+w,y+d,t],[x,y+d,t],[x,y,t]];
    const hi=rect(z+h),lo=rect(z);
    const tone=c===8?7:c===10?10:Math.max(0,c-2);
    layer();
    face(hi);face([lo[0],lo[1],hi[1],hi[0]]);
    face([lo[1],lo[2],hi[2],hi[1]]);
    face(hi,c,.11);
    for(let t=.01;t<d;t+=gap)dots([x,y+t,z+h],[x+w,y+t,z+h],R()<.25?tone:c,1.06,gap,.023);
    for(let t=.015;t<h;t+=gap){
      dots([x,y,z+t],[x+w,y,z+t],tone,1,gap);
      dots([x+w,y,z+t],[x+w,y+d,z+t],R()>.44?c:tone,.95,gap);
    }
    line(hi,c,.85,.84);line(lo.slice(0,3),c,.64,.72);
    for(let k=0;k<3;k++)line([lo[k],hi[k]],c,.74,.71);
  }
  function ring(x,y,z,r,d=r) {
    return Array.from({length:49},(_,i)=>[x+r*cos(PI*i/24),y+d*sin(PI*i/24),z]);
  }
  function round(x,y,z,r,h,c,top=r,d=r) {
    const end=ring(x,y,z+h,top,d*top/r),base=ring(x,y,z,r,d);
    layer();
    face([...base.slice(24),...end.slice(24).reverse()]);
    face(end);face(end,c,.14);
    for(let dz=0;dz<h;dz+=.041){
      const rt=r+(top-r)*dz/h;
      for(let t=-PI;t<.73;t+=.041/rt)
        pt(x+rt*cos(t),y+rt*d*sin(t)/r,z+dz,R()<.19?5:c,1.2);
    }
    line(base.slice(24),c,.88,.8);line(end,c,1,.97);
  }
  function plant(x,y,r,z=0) {
    round(x,y,z,.64*r,1.6*r,4,r);
    for(let n=0;n<18;n++) {
      const angle=2.4*n, reach=(.85+R()*1.65)*r, h=(1.4+R()*3.4)*r;
      const a=cos(angle),b=sin(angle);
      const leaf=(f,s)=>{
        const width=.4*r*sin(f*PI)*s;
        const k=f*f*reach;
        return [x+k*a-b*width,y+k*b+a*width,z+1.38*r+h*(1.55*f-.65*f*f)-f**5*r-.09*Math.abs(width)];
      };
      const c=n%3===0?8:7;
      for(let i=0;i<=20;i++){
        const f=i/20;
        pt(...leaf(f,0),n%4?8:9,1.22);
        if(i>6)for(let j=0;j<3;j++)pt(...leaf(f,R()*2-1),c,1.16);
      }
      line(Array.from({length:12},(_,i)=>leaf(i/11,0)),c,.67,.74);
    }
  }
  layer();
  // Slatted floor and cutaway wall sections.
  const X=4.1,Y=2.85,H=3.08;
  face([[-X,-Y,0],[X,-Y,0],[X,Y,0],[-X,Y,0]],0,.26);
  for(let x=-X;x<X;x+=.314) {
    line([[x,-Y,0],[x,Y,0]],2,.53,.39);
    for(let y=-Y;y<Y;y+=.062) {
      pt(x,y,0,R()<.13?3:1,.94);
      if(R()<.65)pt(x+R()*.3,y,0,R()<.22?2:1,.83);
    }
    for(let y=-Y+R()*1.9;y<Y;y+=1.97)dots([x,y,0],[x+.308,y,0],1);
  }
  for(let i=0;i<=3;i++) {
    const z=-.053*i;
    const p=[[-X,-Y,z],[X,-Y,z],[X,Y,z]];
    for(let k=1;k<3;k++)dots(p[k-1],p[k],i===0?4:2,1.1);
    if(i===0)line(p,4,1,.81);
  }
  const windowLeft=-2.38,windowRight=.64;
  for(let h=0;h<H;h+=.064){
    for(let y=-Y;y<Y;y+=.063)
      if(R()>.32)pt(-X,y,h,R()<.18?2:1,.99,.032);
    for(let x=-X;x<X;x+=.064) {
      const glass=x>windowLeft&&x<windowRight&&h>.8&&h<2.69;
      if(glass) {
        if(R()<.25)pt(x,Y,h,R()<.16?4:2,1);
      }else if(R()>.27)pt(x,Y,h,R()<.18?2:1,1,.032);
    }
  }
  for(const z of [0,.15,H-.1,H]) {
    line([[-X,-Y,z],[-X,Y,z],[X,Y,z]],3,.86,.73);
    dots([-X,-Y,z],[-X,Y,z],3,1.2);dots([-X,Y,z],[X,Y,z],3,1.2);
  }
  for(const [x,y] of [[-X,-Y],[-X,Y],[X,Y]]) {
    dots([x,y,0],[x,y,H],4,1.4);line([[x,y,0],[x,y,H]],3,1.1);
  }
  // Mullions, sill, glass highlights and a small landscape print.
  for(let i=0;i<5;i++){
    const x=windowLeft+(windowRight-windowLeft)*i/4;
    dots([x,Y,.76],[x,Y,2.7],5,1.5,.035);
    line([[x,Y,.76],[x,Y,2.7]],5,1.25,.67);
  }
  for(const h of [.8,2.19,2.69]){
    dots([windowLeft,Y,h],[windowRight,Y,h],5,1.45);
    line([[windowLeft,Y,h],[windowRight,Y,h]],4,1.29,.9);
  }
  for(let i=0;i<10;i++) {
    const x=windowLeft+R()*2.4;
    dots([x,Y,1.1],[x+.49,Y,2.04],3,.92,.076);
  }
  for(let i=0;i<2;i++){
    const y=-1.03+i*1.16;
    line([[-4,y,1.53],[-4,y+.9,1.53],[-4,y+.9,2.55],[-4,y,2.55],[-4,y,1.53]],5,1);
    for(let j=0;j<180;j++){
      const f=R();
      pt(-4,y+.12+.65*f,1.63+R()*(.24+.29*Math.abs(cos(6*f))),i?8:3,1.21);
    }
    for(let t=0;t<6.3;t+=.16)pt(-4,y+.34+.123*cos(t),2.26+.13*sin(t),5,1.23);
  }
  plank(-2.49,2.59,.75,3.24,.32,.082,5);
  plant(-1.91,2.67,.104,.832);
  // Built-in bookshelves along the study wall.
  for(let j=0;j<=4;j++)plank(1.57,2.29,.12+.55*j,2.27,.44,.063,4,.084);
  for(let j=0;j<3;j++)plank(1.57+1.11*j,2.28,.06,.065,.46,2.32,3,.083);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const start=1.69+1.11*j, z=.19+i*.55;
    if((i+j)%4===1){
      for(let k=0;k<3;k++)plank(start+.12*k,2.32,z+.093*k,.49,.28,.084,k===1?8:5);
      round(start+.82,2.52,z,.11,.31,4,.077);
    }else{
      for(let k=0;k<7;k++){
        const x=start+k*.115,h=.23+R()*.21;
        const c=[3,7,8,5,2][Math.floor(R()*5)];
        plank(x,2.315,z,.091,.28,h,c,.072);
        line([[x,2.31,z+h-.075],[x+.081,2.31,z+h-.075]],5,.91);
      }
    }
  }
  plant(3.4,2.44,.124,2.394);
  // Open passage between living and reading areas.
  plank(1.1,1.15,0,.14,1.7,2.87,2,.092);
  plank(1.1,-.96,2.52,.14,2.11,.35,3,.088);
  plank(1.1,-1,0,.14,.095,2.52,3);
  plank(1.1,-Y,0,.14,1.89,.29,2);
  // Woven rug, sofa on low legs and separate hand-shaped cushions.
  layer();
  for(let i=0;i<5;i++){
    const q=i*.048;
    line([[-3.2+q,-1.63+q,.014],[-.17-q,-1.63+q,.014],[-.17-q,1.55-q,.014],[-3.2+q,1.55-q,.014],[-3.2+q,-1.63+q,.014]],7,.81,.73);
  }
  for(let x=-3;x<-.42;x+=.087)for(let y=-1.43;y<1.31;y+=.105)pt(x,y,.02,R()>.68?7:2,1.12);
  for(let x=-3.76;x<-2.8;x+=.79)for(const y of [-1.28,1.24])plank(x,y,0,.09,.09,.21,4);
  plank(-3.89,-1.42,.14,1.24,2.85,.28,7);
  plank(-3.92,-1.41,.39,.26,2.84,.63,7);
  function cushion(x,y,z,w,d,h,c,tilt=0) {
    const k=t=>Math.sign(t)*Math.pow(Math.abs(t),.37);
    const f=(a,b)=>{
      const q=k(sin(b)),base=k(cos(b));
      return [x+w*k(cos(a))*base-tilt*q,y+d*k(sin(a))*base,z+h*q];
    };
    layer();
    const shell=[];
    for(let i=0;i<51;i++)shell.push(f(i*.126,.026));
    face(shell);line(shell,c,1,.88);
    // A soft superellipsoid sampled across its three visible faces.
    for(let i=0;i<3;i++) {
      const du=i===0?d:w,dv=i===2?d:h;
      const n=Math.ceil(du*52),m=Math.ceil(dv*52);
      for(let j=0;j<n;j++)for(let l=0;l<m;l++){
        const u=(j+R()*.86)*2/n-1,v=(l+R()*.86)*2/m-1;
        const t=1-Math.pow(u,6)-Math.pow(v,6);
        if(t<0)continue;
        const a=Math.pow(t,1/6),b=i===2?a:v;
        pt(x+w*(i===0?a:u)-tilt*b,y+d*(i===1?-a:i===0?u:v),z+h*b,
          R()<.1?5:(i===2||c===5?c:7),1.24,.009);
      }
    }
    line(Array.from({length:51},(_,i)=>f(i*.126,.88)),c,.68,.77);
  }
  for(const y of [.78,0,-.78]) {
    cushion(-3.1,y,.477,.51,.389,.144,8);
    cushion(-3.53,y,.81,.175,.39,.36,8,.092);
  }
  for(const y of [1.36,-1.36])cushion(-3.23,y,.59,.65,.149,.232,7);
  for(const y of [.88,-.89])cushion(-3.2,y,.818,.136,.245,.217,5,.075);
  plant(-3.35,2.14,.36);
  // Tapered reading lamp.
  round(-3.18,-2.12,0,.22,.059,3);
  line([[-3.18,-2.12,.05],[-3.18,-2.12,1.77]],5,1.72);
  round(-3.18,-2.12,1.53,.345,.46,5,.2);
  // Low oak table with books and a planter.
  for(const x of [-1.94,-1.29])for(const y of [-.54,.54]){
    line([[x,y,.42],[x+(x+1.61)*.21,y*1.2,.016]],4,2.2);
  }
  round(-1.6,0,.42,.535,.1,5,.535,.89);
  for(let j=-5;j<=5;j++){
    const e=.86*sqrt(1-(j/5.5)**2);
    dots([-1.6+j*.093,-e,.52],[-1.6+j*.093,e,.52],4,1.16,.055);
  }
  plank(-1.77,-.59,.521,.38,.29,.064,8);
  plant(-1.58,.33,.119,.521);
  // Desk, spindle-back chair, warm cup and target beacon.
  for(const x of [2.67,3.66])for(const y of [-.22,1.28])line([[x,y,.01],[x,y,.79]],4,2.5);
  plank(2.5,-.35,.74,1.36,1.85,.105,4,.068);
  for(let i=0;i<=9;i++)line([[2.54+.14*i,-.31,.851],[2.54+.14*i,1.45,.851]],5,.53,.47);
  plank(3.19,.78,.856,.43,.41,.055,8);
  plank(3.28,.81,.914,.4,.38,.049,5);
  for(const x of [2.96,3.51])for(const y of [-1.64,-1.14]){
    line([[x,y,.53],[x+.24*(x-3.2),y-.12,.02]],3,2.3);
  }
  plank(2.88,-1.76,.49,.73,.71,.117,8);
  for(let i=0;i<5;i++)line([[2.91+i*.164,-1.71,.6],[2.91+i*.164,-1.87,1.23]],4,i%4?1.3:2.4);
  plank(2.86,-1.91,1.18,.77,.12,.167,5);
  const target=[2.91,.33,.854];
  const [tx,ty,tz]=target;
  round(tx,ty,tz,.157,.37,10,.183);
  line(ring(tx,ty,tz+.37,.18),11,1.8,1);
  const handle=[];
  for(let a=0;a<PI;a+=.1)handle.push([tx+.128+.18*sin(a),ty,tz+.19+.115*cos(a)]);
  line(handle,10,2.4,1);

  const route=[];
  const waypoints=[[-1.92,-2.27],[-.47,-2.29],[.01,-2.18],[.26,-1.84],[.4,-.67],[.56,-.27],[.92,.12],[1.38,.312],[1.964,.331]];
  for(let i=1;i<waypoints.length;i++) {
    const p=waypoints[i-1],q=waypoints[i];
    const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.049);
    for(let j=0;j<=n;j++)route.push([p[0]+(q[0]-p[0])*j/n,p[1]+(q[1]-p[1])*j/n,.063]);
  }
  let mask;
  function draw() {
    const W=canvas.width,H=canvas.height;
    if(!W||!H||!mask)return;
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,W,H);
    const scale=Math.min(W/620,H/425);
    g.setTransform(scale,0,0,scale,W/2,H/2+48*scale);
    const a=.645+.041*sin(now*.37), b=.564+.015*sin(now*.41), ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    const sweep=(now*.89+4)%9-4.5;

    function path(points) {
      g.beginPath();
      for(const [x,y,z] of points){
        const t=y*ca-x*sa, k=52*34/(34+t*cb-z*sb);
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
          const x=data[l],y=data[l+1],z=data[l+2],t=y*ca-x*sa, k=52*34/(34+t*cb-z*sb);
          const u=(x*ca+y*sa)*k,v=(-t*sb-z*cb)*k;
          if(Math.abs(u)>330||Math.abs(v)>250||k<=0)continue;
          const glow=Math.max(0,1-Math.abs(y-sweep)*.45);
          const size=data[l+3]*(.48+.01*k)*(1+.27*glow);
          g.fillRect(u-size/2,v-size/2,size,size);
        }
      }
      for(const [v,c,width,alpha] of obj.lines){
        path(v);
        g.globalAlpha=alpha;g.strokeStyle=colors[c];g.lineWidth=width;g.stroke();
      }
    }
    function trace(v,c,w,alpha=1,fill=false) {
      path(v);
      g.globalAlpha=alpha;g.strokeStyle=g.fillStyle=colors[c];g.lineWidth=w;
      if(fill)g.fill();else g.stroke();
    }
    function beam(x,y,z,c,r) {
      const t=y*ca-x*sa, k=52*34/(34+t*cb-z*sb);
      const u=(x*ca+y*sa)*k,v=(-t*sb-z*cb)*k;
      const grad=g.createRadialGradient(u,v,0,u,v,r);
      grad.addColorStop(0,colors[c]);grad.addColorStop(1,colors[c]+'00');
      g.fillStyle=grad;g.globalAlpha=.38;g.fillRect(u-r,v-r,r*2,r*2);
    }
    // Route through the opening. Cumulative samples give constant travel speed.
    const f=(now*.081+.27)%1;
    const progress=Math.min(1,f*1.14);
    const d=Math.round((route.length-1)*progress);
    const [x,y]=route[d];
    g.lineCap='round';g.lineJoin='round';
    trace(route,12,9,.09);trace(route,12,4.6,.26);trace(route,12,1.75,.96);
    trace(route.slice(0,d+1),6,1,.94);
    for(let i=0;i<route.length;i+=13){
      const [u,v]=route[i];trace(ring(u,v,.045,.054),6,1,.94,true);
    }
    trace(ring(1.964,.331,.04,.176),10,1.6);
    const pulse=.5+.5*sin(now*3.1);
    trace(ring(tx,ty,tz+.025,.314+.063*pulse),10,1.2,.99);
    trace(ring(tx,ty,tz+.031,.43+.09*pulse),10,.87,.56);
    beam(tx,ty,tz+.27,10,29);
    trace([[tx,ty,tz+.49],[tx,ty,tz+.9]],11,1.25,.85);
    const dz=tz+.96+.04*pulse;
    trace([[tx,ty,dz+.146],[tx+.137,ty,dz],[tx,ty,dz-.146],[tx-.137,ty,dz],[tx,ty,dz+.146]],11,1.38,1);
    // Mobile robot with a stereo sensor and an active scan.
    const opacity=Math.min(1,f*29,(1-f)*25);
    function robot(v,c,w,a=1,fill=false){trace(v,c,w,a*opacity,fill);}
    function part(cx,cy,z,r,h,color) {
      const hub=ring(cx,cy,z+h,r),foot=ring(cx,cy,z,r);
      const front=pts=>[...pts.slice(29),...pts.slice(1,6)];
      const side=[...front(foot),...front(hub).reverse()];
      robot(side,14,1,1,true);robot(side,color,1,.41,true);
      robot(front(foot),color,1.5);robot(hub,14,1,1,true);
      robot(hub,color,1,.42,true);robot(hub,color,1.5);
    }
    const phase=(now*1.01+.26)%1;
    robot(ring(x,y,.06,.45+.73*phase),8,1.24,.7*(1-phase));
    robot(ring(x,y,.05,.427),12,1.41);
    robot(ring(x,y,.05,.37),8,1,.21,true);
    part(x,y,.096,.3,.182,4);
    part(x,y,.276,.186,.186,5);
    part(x,y,.458,.304,.247,5);
    robot(ring(x,y,.59,.272).slice(31,48),14,5.3);
    for(const dx of [-.092,.092]) {
      const p=x+.183+dx*ca,q=y-.251+dx*sa;
      robot([[p,q,.563],[p,q,.612]],9,2.8);
    }
    part(x,y,.718,.119,.093,12);
    beam(x,y,.784,12,17);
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
    const fade=c.createRadialGradient(.5,.5,.39,.5,.5,.59);
    fade.addColorStop(0,'#000');fade.addColorStop(.61,'rgba(0,0,0,.79)');fade.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=fade;c.fillRect(0,0,1,1);
    draw();
  }
  function loop(time){
    if(!running)return;
    if(time-last>=1000/22-1){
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
