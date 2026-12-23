/* A curved shell of rotating light strands. All five surfaces share the
   same parameterization so each point can travel continuously in 3D. */
(function () {
  'use strict';
  const {sin:S,cos:C,PI}=Math,T=2*PI;
  const palettes=[
    ['#45f9e2','#278bff','#7456ff','#b472ff'],
    ['#72ffe5','#20ddcd','#1598f0','#57f9cb'],
    ['#70e7ff','#3493ff','#886aff','#56ccff'],
    ['#f4afff','#a478ff','#6135e9','#617cff'],
    ['#ffe9a7','#fcb271','#e76558','#ffbc87']
  ];
  function rng(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);}
  const rand=rng(45);
  const dust=Array.from({length:1800},()=>[rand()*T,.19+rand()*.78,rand(),rand()]);
  function glow(c,x,y,r,col,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(.25,col+'75');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function light(c,x,y,r,col){
    glow(c,x,y,r*8,col,.67);glow(c,x,y,r*2,col,.9);
    c.fillStyle='#f5ffff';c.globalAlpha=.98;c.beginPath();c.arc(x,y,r*.66,0,T);c.fill();
  }
  function surface(k,a,b,t){
    const sb=S(b),cb=C(b);
    if(k===1){ // closed three-lobed loop
      const q=.44+.18*C(3*a+t*.23)+.088*cb;
      return [q*C(a*2),q*S(a*2),.26*S(3*a+t*.23)+.105*sb];
    }
    if(k===2){ // double helix, turned diagonally
      const u=S(a),r=.19+.053*cb,v=r*C(6*u+t+(C(a)<0?PI:0)),y=u*.66;
      return [y*.55+v*.83,y*.83-v*.55,r*S(6*u+t+(C(a)<0?PI:0))+.053*sb];
    }
    if(k===3){ // three stacked planes
      const y=(Math.floor((b+PI/2)*3/PI)-1)*.32, r=.44+.126*S(6*b);
      const u=r*Math.sign(C(a))*Math.sqrt(Math.abs(C(a))),v=r*Math.sign(S(a))*Math.sqrt(Math.abs(S(a)));
      return [(u-v)*.76,y+(u+v)*.28,(v+u)*.56];
    }
    if(k===4){ // linked circuits
      const side=b<0?1:-1,q=.325+.056*C(b*4),x=q*C(a)+side*.285,y=q*S(a),z=.05*S(4*b);
      return [x,y*.79-side*z*.62,z*.79+side*y*.62];
    }
    const d=a+b*.73+.23*S(b*3+a*2+.45*t);
    const r=.565+.035*S(3*a+4*b+t*.45)+.024*S(5*a-6*b-t*.4);
    const x=r*cb*C(d), y=r*sb+.075*cb*S(d*3+b*3+t*.62),z=r*cb*S(d);
    const twist=y*1.32+.35*S(x*4+t*.32);
    return [x*C(twist)-y*S(twist),y*C(twist)+x*S(twist),z];
  }
  function paintCore(c,size,t,yaw=0,pitch=0,k=0,prev=k,blend=1,compact=false){
    const pal=palettes[k],R=size/2;
    c.clearRect(0,0,size,size);c.save();c.translate(R,R);c.globalCompositeOperation='lighter';
    glow(c,0,0,R,pal[1],.16);glow(c,-.19*R,-.1*R,.68*R,pal[0],.11);glow(c,.2*R,.16*R,.8*R,pal[2],.16);
    const A=yaw+(k===0?t*.19+.4:S(t*.41)*.24),B=.20+pitch+.17*S(t*.49),D=-.27+.09*S(t*.36);
    const sa=S(A),ca=C(A),sb=S(B),cb=C(B),sd=S(D),cd=C(D);
    function project(x,y,z){
      const X=x*ca+z*sa,Z=z*ca-x*sa,Y=y*cb-Z*sb,h=Z*cb+y*sb,v=R*3.65/(3.8-h);
      return [(X*cd-Y*sd)*v,(X*sd+Y*cd)*v,h];
    }
    const n=compact?30:size<500?72:96,m=compact?48:size<500?94:124;
    const width=Math.max(.55,size/830);
    const sparks=[];
    // Blend strands in short runs. Back surfaces recede into shadow.
    for(let i=0;i<n;i++){
      const b=PI*((i+.5)/n-.5),phase=i*.34+t*.27;
      let start,bucket;
      const col=pal[Math.min(3,Math.floor(i*4/n))];
      for(let j=0;j<=m;j++){
        const a=T*j/m;const p=surface(k,a,b,t);
        if(blend<1){const q=surface(prev,a,b,t);for(let d=0;d<3;d++)p[d]=q[d]+(p[d]-q[d])*blend;}
        const [x,y,z]=project(...p),h=z<-.18?0:z<.1?1:z<.37?2:3;
        if(j===0||bucket!==h){
          if(j){c.lineTo(x,y);c.stroke();}
          c.beginPath();c.moveTo(x,y);bucket=h;
          c.lineWidth=width*(i%9===0?1.32:.86);
          c.strokeStyle=col;
          c.globalAlpha=Math.min(.98,([.049,.11,.23,.37][h])*(.98+.30*S(phase))*(k?.96:1.5)*(compact?2.35:1));
        }else c.lineTo(x,y);
        if(!compact&&(j*3+i*5)%7===0&&h>=1)sparks.push(x,y,h,i);
      }
      c.stroke();
    }
    for(let j=0;j<sparks.length;j+=4){
      const i=sparks[j+3],h=sparks[j+2],r=width*(h*.37+.55);
      c.globalAlpha=.20+.29*(1+S(i*41+j*.05+t));c.fillStyle=i%4?pal[Math.floor(i*4/n)]:'#d5f9ff';
      c.fillRect(sparks[j],sparks[j+1],r,r);
    }
    for(let i=0;i<(compact?100:dust.length);i++){
      const [a,r,z,w]=dust[i],q=a+t*(.020+.074*z),v=(.63+(r-.5)*.58)*R;
      const x=v*C(q),y=v*S(q)*(.87+.19*z),u=width*(.35+1.52*w*w);
      c.fillStyle=pal[i%4];c.globalAlpha=(.08+.69*w*w)*(.75+.25*C(t*z+i));c.fillRect(x,y,u,u);
    }
    if(k===0&&!compact){
      for(let ring=0;ring<3;ring++){
        for(let i=0;i<21;i++){
          const g=i/20-.5;
          const col=[pal[0],pal[2],pal[1]][ring];
          c.beginPath();
          for(let j=0;j<=144;j++){
            const a=T*j/144, b=.23*S(2*a+t*.4+ring)+.06*S(5*a-t*.45)+g*(.14+.13*S(3*a+ring+t*.5));
            const d=[-.36,.74,1.93][ring]+.32*S(t*.24), q=.596+.06*S(a*3+ring*1.5+t*.5)+.045*g;
            const x=q*C(a),y=q*S(a)*S(b),z=q*S(a)*C(b);
            const pt=project(x*C(d)-y*S(d),x*S(d)+y*C(d),z);
            j?c.lineTo(...pt):c.moveTo(...pt);
          }
          c.globalAlpha=(.14+.06*C(g*4))*blend;c.strokeStyle=col;c.lineWidth=width*(i===10?2.2:.84);c.stroke();
        }
      }
    }
    // Asymmetric projected rings. Light packets follow the same paths.
    for(let i=0;i<3;i++){
      let angle=[-.34,.74,-1.13][i]+yaw*.28+.12*S(t*.23+i),tilt=Math.min(.995,Math.max(-.995,[.26,.49,.64][i]+pitch*.22));
      function point(a){
        const x=C(a),y=S(a)*tilt,z=S(a)*Math.sqrt(1-tilt*tilt),s=R*(.90-.062*i)*4/(4.2-z);
        return [s*(x*C(angle)-y*S(angle)),s*(x*S(angle)+y*C(angle))];
      }
      const a=t*(.32+i*.06)+[1.78,3.74,5.8][i];
      for(let j=0;j<28;j++){
        c.beginPath();
        for(let d=0;d<=4;d++){
          const p=point(a-(j+d/4)*T/28);
          d?c.lineTo(...p):c.moveTo(...p);
        }
        c.globalAlpha=(.21+.76*Math.exp(-j*.36))*(i? .77:1);
        c.strokeStyle=pal[i];c.lineWidth=width*(1.05+1.5*Math.exp(-j*.55));c.stroke();
      }
      light(c,...point(a),Math.max(1.1,R*.011),pal[i]);
    }
    if(k===0){
      glow(c,0,0,R*.37,pal[1],.29);glow(c,0,0,R*.16,pal[0],.37);
      light(c,0,0,R*.019,pal[0]);
    }
    c.restore();
  }
  // Fallback depth field behind the page: orbital traces and
  // three star layers that move at different rates as the page scrolls.
  function paintBackground(c,w,h,time,mouse,center,scroll=0){
    c.clearRect(0,0,w,h);c.save();c.globalCompositeOperation='lighter';
    glow(c,center.x,center.y,Math.min(w,h)*.54,'#19358a',.22);
    // Orbital arcs high above, drifting at a slower depth.
    const lift=-((scroll*.06)%(h*1.5));
    c.strokeStyle='#8aa6ff';
    for(let i=0;i<3;i++){
      const r=w*(.52+i*.17),cy=-r*.72+lift+h*.12*i;
      c.globalAlpha=.085-i*.018;c.beginPath();c.arc(w*(.74-i*.2),cy,r,0,T);c.stroke();
    }
    const count=Math.min(620,Math.ceil(w*h/2300));
    for(let i=0;i<count;i++){
      const [a,r,z,v]=dust[i],layer=i%3,speed=[.05,.14,.3][layer];
      const x=a/T*w+mouse.x*z*(8+layer*14);
      const y=(((r-.19)/.78*h+mouse.y*z*(6+layer*12)-scroll*speed)%h+h)%h;
      const distance=Math.hypot(x-center.x,y-center.y),d=Math.max(0,1-distance/230);
      const b=v*v*(.68+.32*S(time*.8+i)),s=.4+b*(.7+layer*.45);
      c.fillStyle=i%4?'#b6dcff':'#9b87ff';c.globalAlpha=.07+b*.5;
      c.fillRect(x+(x-center.x)*d*.2,y+(y-center.y)*d*.2,s,s);
    }
    c.restore();
  }
  const api={paintCore,paintBackground,surface};
  if(typeof module==='object'&&module.exports)module.exports=api;else window.CoreArt=api;
})();
