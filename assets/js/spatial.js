// Project a deterministic, indoor point cloud into a transparent canvas.
window.createSpatialScene = function (g) {
  const dark = ['#153956','#205d89','#388ac2','#57bff8','#68d9ff','#b4edff','#eeffff',
    '#279c9f','#3bdcb8','#93ffdd','#ffa651','#ffdf9f','#76ffe1','#72baff','#07101b'];
  const light = ['#c5d7e2','#97b7ce','#608eb8','#3377b2','#0872a3','#004973','#062f52',
    '#308f89','#0a8278','#00564f','#da630c','#a04608','#007e70','#2071ca','#f4f8fa'];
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
  for(const x of [3.18,3.73])for(const y of [-1.64,-1.14]){
    line([[x,y,.53],[x+.24*(x-3.46),y-.12,.02]],3,2.3);
  }
  plank(3.1,-1.76,.49,.73,.71,.117,8);
  for(let i=0;i<5;i++)line([[3.13+i*.164,-1.71,.6],[3.13+i*.164,-1.87,1.23]],4,i%4?1.3:2.4);
  plank(3.08,-1.91,1.18,.77,.12,.167,5);
  const target=[2.91,.33,.854];
  const [tx,ty,tz]=target;
  round(tx,ty,tz,.157,.37,10,.183);
  line(ring(tx,ty,tz+.37,.18),11,1.8,1);
  const handle=[];
  for(let a=0;a<PI;a+=.1)handle.push([tx+.128+.18*sin(a),ty,tz+.19+.115*cos(a)]);
  line(handle,10,2.4,1);

  const route=[];
  const waypoints=[[-1.92,-2.27],[-.47,-2.29],[.01,-2.18],[.26,-1.84],[.4,-.67],[.56,-.27],[.92,.12],[1.38,.312],[1.745,.331]];
  for(let i=1;i<waypoints.length;i++) {
    const p=waypoints[i-1],q=waypoints[i];
    const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.049);
    for(let j=0;j<=n;j++)route.push([p[0]+(q[0]-p[0])*j/n,p[1]+(q[1]-p[1])*j/n,.063]);
  }
  return function draw(now, theme, scale, scatter) {
    const colors = theme === 'light' ? light : dark;
    g.setTransform(scale,0,0,scale,g.canvas.width/2,g.canvas.height/2+48*scale);
    const a=.606-.157*sin((now-4.8)*.39), b=.55+.033*sin(now*.61), ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    // The scanner travels with the robot. The swept plane highlights real 3D returns.
    const t = Math.min(1, now / 7.58);
    const progress = .11 + .89 * t * t * (3 - 2 * t);
    const distance = (route.length - 1) * progress;
    const d = Math.floor(distance), next = route[Math.min(d + 1, route.length - 1)];
    const rx = route[d][0] + (next[0] - route[d][0]) * (distance - d);
    const ry = route[d][1] + (next[1] - route[d][1]) * (distance - d);
    const focus = Math.max(0, Math.min(1, (now - 6.25) / 1.1));
    const bearing = Math.atan2(ty - ry, tx - rx);
    const scan = time => bearing + (1 - focus) * (.83 * sin(time * 1.95) + .15);
    const dx = cos(scan(now)), dy = sin(scan(now));
    const hits = [];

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
      hits.length = 0;
      for(let i=0;i<obj.pts.length;i++){
        const data=obj.pts[i];
        g.fillStyle=colors[i];
        g.globalAlpha=.92;
        for(let l=0;l<data.length;l+=4){
          const x=data[l],y=data[l+1],z=data[l+2],t=y*ca-x*sa, k=52*34/(34+t*cb-z*sb);
          const u=(x*ca+y*sa)*k,v=(-t*sb-z*cb)*k;
          if(Math.abs(u)>330||Math.abs(v)>250||k<=0)continue;
          const sx=x-rx, sy=y-ry, along=sx*dx+sy*dy;
          if(along>.39 && along<4.5 && z<1.62 && Math.abs(sx*dy-sy*dx)<.044+.036*along) hits.push(u,v);
          const size=data[l+3]*(.48+.01*k);
          if(scatter && scatter(u,v,48,size,l))continue;
          g.fillRect(u-size/2,v-size/2,size,size);
        }
      }
      g.fillStyle=colors[9];g.globalAlpha=.89*(1-focus);
      for(let i=0;i<hits.length;i+=2)g.fillRect(hits[i]-1.15,hits[i+1]-1.15,2.3,2.3);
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
    g.lineCap = 'round'; g.lineJoin = 'round';
    const x = rx, y = ry, sensor = [x, y, 1.53];
    // Limit the fan at the edges of the open room and the desk.
    function ray(at) {
      const q = scan(at), u = cos(q), v = sin(q);
      let len = Math.min(4.4, u > 0 ? (X-x)/u : (-X-x)/u, v > 0 ? (Y-y)/v : (-Y-y)/v);
      const depth = (2.5-x)/u;
      if(depth > 0 && y+v*depth > -.35 && y+v*depth < 1.5) len = Math.min(depth, len);
      return [x+u*len, y+v*len, .04];
    }
    const extent = ray(now), strength = 1-focus;
    for(let i=1;i<=20;i++){
      const p = ray(now-i*.013), q = ray(now-(i-1)*.013);
      trace([sensor,p,q],8,1,.19*(1-i/21)*strength,true);
      trace([p,q],12,1.6,.85*(1-i/21)*strength);
    }
    trace([sensor,extent,[extent[0],extent[1],1.36]],8,1,.095*strength,true);
    trace([sensor,extent],12,1.3,.76*strength);
    trace([sensor,[extent[0],extent[1],1.36]],8,.92,.55*strength);

    // A traveling wave follows the planned path. Visited segments cool to blue.
    trace(route,12,10,.10);trace(route,12,4.8,.28);trace(route,12,1.7,.94);
    trace(route.slice(0,d+1),13,2.2,.93);
    for(let i=0;i<route.length;i+=13){
      const [u,v]=route[i];trace(ring(u,v,.068,.049),6,1,.94,true);
    }
    for(let j=0;j<3;j++){
      const f = (now*.37+j/3)%1;
      const i = Math.floor(d + f*(route.length-1-d));
      if(i <= d+2) continue;
      const [u,v] = route[i];
      trace(route.slice(Math.max(i-6,d),i+1),9,3.4,.84);
      beam(u,v,.08,12,10);
      trace(ring(u,v,.084,.06),6,1,1,true);
    }
    const pulse = .5+.5*sin(now*3.1);
    trace(ring(1.745,.331,.04,.176),10,1.6);
    trace(ring(tx,ty,tz+.025,.314+.063*pulse),10,1.2,.99);
    trace(ring(tx,ty,tz+.031,.43+.09*pulse),10,.87,.56);
    beam(tx,ty,tz+.27,10,29);
    const mark = focus === 1 ? 12 : 10;
    // Track the cup in camera coordinates as it comes into view.
    const depth = ty*ca-tx*sa, k = 52*34/(34+depth*cb-(tz+.2)*sb);
    const u = (tx*ca+ty*sa)*k, v = (-depth*sb-(tz+.2)*cb)*k;
    const radius = 18+(1-focus)*(5+2*pulse);
    g.globalAlpha=.94;g.strokeStyle=colors[mark];g.lineWidth=1.65;
    g.beginPath();
    for(const sx of [-1,1])for(const sy of [-1,1]){
      g.moveTo(u+sx*(radius-7),v+sy*radius);
      g.lineTo(u+sx*radius,v+sy*radius);
      g.lineTo(u+sx*radius,v+sy*(radius-7));
    }
    g.stroke();
    if (focus > 0) {
      trace([sensor,[tx,ty,tz+.22]],12,1.55,.85*focus);
      trace(ring(tx,ty,tz+.04+.36*pulse,.24),12,2,focus);
      beam(tx,ty,tz+.04+.36*pulse,12,19);
    }
    // A wheeled service robot. The head pans independently of the base.
    const phase=(now*.92+.24)%1;
    trace(ring(x,y,.06,.53+.68*phase),8,1.45,.69*(1-phase));
    trace(ring(x,y,.04,.51),12,1.55);
    trace(ring(x,y,.04,.48),8,1,.28,true);
    const angle=a+.24+.37*progress+.16*sin(now*1.54), right=cos(angle), front=sin(angle);
    const local=(u,v,h)=>[x+right*u+front*v,y+front*u-right*v,h];
    const shell=(z,w,h,depth,offset=0,exponent=.72)=>{
      const rim=[];
      for(let i=0;i<=40;i++){
        const t=PI*i/20, round=n=>Math.sign(n)*Math.abs(n)**exponent;
        rim.push(local(offset+w*round(cos(t)),depth*round(sin(t)),z+h));
      }
      return rim;
    };
    function plane(points,fill,stroke,width=1,alpha=1){
      path(points);g.globalAlpha=alpha;g.fillStyle=fill;g.fill();
      if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke();}
    }
    const enamel=colors===dark?'#c5ecfa':'#f6fdff';
    const rimColor=colors===dark?'#abf8fe':'#12567e';
    const steel=colors===dark?'#549ab3':'#93b9cd', rubber='#10273b';
    function housing(bottom,top,base,cap,outline=rimColor){
      plane([...bottom.slice(0,21),...top.slice(0,21).reverse()],base,outline,1.1);
      plane(top,cap,outline,1.2);
    }
    housing(ring(x,y,.07,.358),ring(x,y,.26,.373),rubber,steel);
    for(const side of [-1,1]){
      const wheel=Array.from({length:25},(_,i)=>local(side*.335,.185*cos(i*PI/12),.2+.179*sin(i*PI/12)));
      plane(wheel,rubber,colors[3],1.2);
    }
    housing(ring(x,y,.235,.397),ring(x,y,.354,.37),steel,enamel);
    trace(ring(x,y,.29,.403).slice(30,48),12,2.55);
    housing(shell(.355,.23,0,.21),shell(.76,.315,0,.235),steel,enamel);
    trace([local(-.135,.24,.614),local(.136,.24,.614)],1,4);
    trace([local(-.101,.25,.62),local(.085,.25,.62)],9,1.9);
    for(const side of [-1,1]){
      const arm=[local(side*.31,.008,.694),local(side*.425,.057,.505),local(side*.395,.225,.44)];
      trace(arm,14,11);trace(arm,5,8);
      trace(arm.slice(1),3,7);
      housing(shell(.637,.095,0,.107,side*.345),shell(.777,.113,0,.137,side*.345),steel,enamel);
    }
    housing(ring(x,y,.76,.16),ring(x,y,.923,.16),rubber,steel);
    const bob=.014*sin(now*2.2);
    const base=shell(.914+bob,.355,0,.25), brow=shell(1.024+bob,.456,0,.309);
    const crown=shell(1.361+bob,.457,0,.334),top=shell(1.45+bob,.368,0,.264);
    housing(base,brow,steel,steel);housing(brow,crown,enamel,enamel);
    housing(crown,top,enamel,enamel);
    // Tilt the optical visor up toward the target. Both lenses blink together.
    function optic(u,h){
      return local(u,.35-.36*u*u-.38*h,1.225+h+bob);
    }
    const glass=Array.from({length:49},(_,i)=>{
      const t=i*PI/24, r=k=>Math.sign(k)*Math.abs(k)**.6;
      return optic(.392*r(cos(t)),.163*r(sin(t)));
    });
    plane(glass,'#081f32',colors[2],1.3);
    const blink=.056*Math.min(1,.08+Math.abs(sin(now*.82+1))*24);
    for(const u of [-.164,.164]){
      const lens=[optic(u,-blink),optic(u,blink)];
      path(lens);g.lineWidth=4.3;g.strokeStyle='#64ffed';
      g.shadowBlur=6*scale;g.shadowColor='#4bfaff';g.stroke();g.shadowBlur=0;
    }
    housing(ring(x,y,1.452+bob,.151),ring(x,y,1.547+bob,.146),rubber,colors[8]);
    trace(ring(x,y,1.504+bob,.156).slice(30,48),9,1.52);
    beam(x,y,1.558+bob,12,17);
  };
};
