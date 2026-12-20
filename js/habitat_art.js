// File: js/habitat_art.js
// Summary: Full-body Canvas 2D character art engine (A2) for all 6 animal families and 5 Tycoon classes.
(function(){
'use strict';
window.createHabitatArt = function createHabitatArt(env){

  const g=env.ctx, g2s=env.g2s, drawGroundShadow=env.drawGroundShadow;

  const PI=Math.PI;
  const TAU=PI*2;
  const sin=Math.sin;
  const cos=Math.cos;

  const ink='#202c27';
  const cream='#fff9df';

  const cache=new Map();

  function save(x,y,a,fn,sx=1,sy=sx){
    g.save();
    g.translate(x,y);
    g.rotate(a);
    g.scale(sx,sy);
    g.lineCap='round';
    g.lineJoin='round';
    fn();
    g.restore();
  }

  function oval(x,y,rx,ry,color,edge=ink,w=1.35,a=0){
    g.beginPath();
    g.ellipse(x,y,rx,ry,a,0,TAU);

    if(color){
      g.fillStyle=color;
      g.fill();
    }

    if(edge){
      g.strokeStyle=edge;
      g.lineWidth=w;
      g.stroke();
    }
  }

  function path(d,color,edge=ink,w=1.35){
    let p=cache.get(d);

    if(!p){
      p=new Path2D(d);
      cache.set(d,p);
    }

    if(color){
      g.fillStyle=color;
      g.fill(p);
    }

    if(edge){
      g.strokeStyle=edge;
      g.lineWidth=w;
      g.stroke(p);
    }
  }

  function line(color,w,...v){
    g.beginPath();
    g.moveTo(v[0],v[1]);

    for(let i=2;i<v.length;i+=2){
      g.lineTo(v[i],v[i+1]);
    }

    g.strokeStyle=color;
    g.lineWidth=w;
    g.lineCap='round';
    g.lineJoin='round';
    g.stroke();
  }

  function limb(color,w,...v){
    line(ink,w+2,...v);
    line(color,w,...v);
  }

  function box(x,y,w,h,color,edge=ink){
    g.fillStyle=color;
    g.fillRect(x,y,w,h);

    if(edge){
      g.strokeStyle=edge;
      g.lineWidth=1.2;
      g.strokeRect(x,y,w,h);
    }
  }

  function grad(y1,y2,a,b){
    const c=g.createLinearGradient(0,y1,0,y2);
    c.addColorStop(0,a);
    c.addColorStop(1,b);
    return c;
  }

  function star(x,y,r,color='#ffe769'){
    g.beginPath();

    for(let i=0;i<10;i++){
      const a=-PI/2+i*PI/5;
      const k=i%2?r*.43:r;

      const px=x+cos(a)*k;
      const py=y+sin(a)*k;

      if(i===0)g.moveTo(px,py);
      else g.lineTo(px,py);
    }

    g.closePath();
    g.fillStyle=color;
    g.fill();
    g.strokeStyle='#946e21';
    g.lineWidth=.8;
    g.stroke();
  }

  function eye(x,y,r,dir,state,t){
    if(state==='hurt'||
       (state==='idle'&&sin(t*2.4)>.995)){

      line(ink,1.6,
        x-r*.8,y-1.4,
        x+r*.25,y,
        x-r*.8,y+1.5);

      return;
    }

    oval(x,y,r,r*1.1,cream,ink,1.15);

    if(state==='critical'){
      g.beginPath();

      for(let i=0;i<32;i++){
        const a=i*.39;
        const k=r*.82*i/31;
        const px=x+cos(a)*k;
        const py=y+sin(a)*k;

        if(!i)g.moveTo(px,py);
        else g.lineTo(px,py);
      }

      g.strokeStyle=ink;
      g.lineWidth=1.15;
      g.stroke();

      return;
    }

    oval(x+dir*r*.28,y+.15,
      r*.53,r*.7,'#17251c',null);

    oval(x+dir*r*.15,y-r*.31,
      r*.2,r*.22,'#fff',null);

    if(state==='attack'){
      line(ink,1.7,
        x-dir*r,y-r*1.2,
        x+dir*r*.78,y-r*.68);
    }
  }

  function mood(u){
    if(u.ret||(!u.s.inv&&u.hp<=u.mhp*.25)){
      return 'critical';
    }

    if(u.fl>0||u.spin>0)return 'hurt';

    if(u.gt!==null||
       u.cTarget!==null||
       u.atkAnim>0||
       u.ox==='chg'){
      return 'attack';
    }

    return 'idle';
  }

  /* ==========================================================
     MANTIS
     Four supporting legs + two grasping forelegs.
     All body parts drawn independently.
     ========================================================== */

  function mantis(u,t,target){

    const giant=u.id==='giant_mantis';
    const orchid=u.id==='orchid_mantis';

    const state=mood(u);
    const grabbing=!!target;

    const dark=orchid?'#9e4e76':
      giant?'#44672b':'#26713e';

    const mid=orchid?'#e990b7':
      giant?'#82a541':'#55ad54';

    const light=orchid?'#ffe3ef':
      giant?'#d4ed7b':'#b5ee83';

    const breathe=sin(t*3.4)*.65;

    const lean=grabbing?
      3+sin(t*12)*1.4:
      sin(t*2.2)*.65;

    const hx=7+lean-(u.fl>0?2.5:0);
    const hy=-38+breathe;

    /* Original Orchid Mantis camouflage mechanic */

    if(u.stl&&!u.ret){
      const sway=sin(t*2.4)*1.5;

      limb('#438e42',3,
        0,0,1,-14,sway,-26);

      oval(-6,-10,8,3.5,
        '#7ec95b',ink,1,-.45);

      oval(7,-16,8,3.5,
        '#99d974',ink,1,.45);

      save(sway,-28,sin(t*2.2)*.06,()=>{

        for(let i=0;i<6;i++){
          const a=i*TAU/6;

          oval(cos(a)*9,sin(a)*8,
            9,5.8,
            i%2?'#fff2f8':'#f6a8cd',
            '#a7507d',1.2,a);
        }

        oval(0,0,5,5,'#ffe477');

        if(sin(t*2)>.65){
          eye(-2.4,0,2,1,'idle',t);
          eye(2.4,0,2,1,'idle',t);
        }
      });

      return;
    }

    /* Supporting walking legs */

    const legs=[
      [-11,-15,-24,-23,-30,-1],
      [-7,-16,-15,-11,-17,0],
      [-2,-15,5,-11,3,0],
      [1,-15,15,-13,20,-1]
    ];

    legs.forEach((leg,i)=>{
      const [ax,ay,kx,ky,fx,fy]=leg;

      const wave=sin(t*3.2+i*1.7)*.65;
      const step=u.ret?sin(t*17+i*PI/2)*3:0;

      limb(i%2?mid:dark,2.65,
        ax,ay+breathe,
        kx+step*.5,ky+wave,
        fx+step,fy);

      oval(kx+step*.5,ky+wave,
        1.95,1.95,light,ink,.9);

      line(ink,1.7,
        fx+step,fy,
        fx+step+3.7,fy);

      line(light,.8,
        ax,ay+breathe,
        kx+step*.5,ky+wave);
    });

    /* Long segmented abdomen */

    save(-9,-17+breathe,-.20,()=>{

      path(
        'M-21 -3 Q-15 -11 -2 -10 Q10 -9 14 -1 Q8 9 -6 8 Q-17 6 -21 -3 Z',
        grad(-10,9,light,dark),
        ink,1.7
      );

      for(let i=0;i<4;i++){
        save(-14+i*5,0,0,()=>{
          path(
            'M0 -5 Q3 0 0 5',
            null,dark,1
          );
        });
      }

      /* Folded wings */

      path(
        'M-20 -4 Q-6 -14 10 -6 Q6 -1 -15 1 Z',
        orchid?'#fff0f7':light,
        ink,1.15
      );

      path(
        'M-16 -4 Q-7 -8 7 -6',
        null,'#ffffffaa',1.1
      );

      line(dark,.85,-15,-3,2,-4);

      if(giant){
        line('#649133',1.2,-10,-7,-4,-3,4,-6);
      }
    });

    /* Prothorax and shoulder plates */

    limb(mid,giant?8.5:7,
      0,-16+breathe,
      hx-2,hy+7);

    line(light,2.7,
      -1,-18+breathe,
      hx-3,hy+7);

    oval(0,-19+breathe,6,5,mid);
    oval(-1,-20+breathe,3.4,2,light,null);

    if(orchid){
      oval(-4,-23,8,4.5,
        '#fff5fa',ink,1.2,-1);

      oval(10,-25,8,4.5,
        '#ffe4ee',ink,1.2,.7);
    }

    /* Individually articulated raptorial forelegs */

    function claw(side){

      const wave=sin(t*16+side*1.8);

      const ax=hx-2;
      const ay=hy+10+side*2.5;

      let ex,ey,wx,wy;

      if(grabbing){
        wx=Math.max(14,target.x-9+wave*1.6);
        wy=target.y+side*(5+wave*1.5);

        ex=ax+(wx-ax)*.47;
        ey=ay+side*8-3+wave*1.5;
      }else{
        ex=18+lean+side*2;
        ey=-31+side*4+sin(t*3+side);
        wx=14+lean+side*3;
        wy=-17+side*3+sin(t*3+side);
      }

      limb(side<0?dark:mid,giant?4.3:3.7,
        ax,ay,ex,ey);

      oval(ex,ey,2.6,2.6,light);

      limb(light,giant?4.8:4,
        ex,ey,wx,wy);

      line('#ffffff88',1,
        ex-1,ey-1,wx-1,wy-1);

      /* Curved serrated blade */

      save(wx,wy,
        grabbing?side*.22:-.33,
        ()=>{

          path(
            'M-3 -2 Q7 -5 10 1 Q11 8 1 12 L4 7 L1 8 L3 4 L0 5 L-2 2 Z',
            orchid?'#fff7fc':'#e1f5ab',
            ink,1.3
          );

          path(
            'M1 -1 Q7 -2 7 3',
            null,'#fff',1
          );

          if(giant){
            line(dark,1,0,0,4,2,1,4);
          }

        },1,side);
    }

    claw(-1);

    /* Head */

    save(hx,hy,
      state==='hurt'?-.16:
      sin(t*2.2)*.035,
      ()=>{

        /* Two independently moving antennae */

        const a=sin(t*4.3)*1.7;
        const b=sin(t*3.7+1)*1.8;

        g.beginPath();
        g.moveTo(-4,-7);
        g.quadraticCurveTo(-6,-14,-11+a,-18);
        g.strokeStyle=ink;
        g.lineWidth=1.35;
        g.stroke();

        g.beginPath();
        g.moveTo(3,-8);
        g.quadraticCurveTo(7,-16,15+b,-18);
        g.strokeStyle=ink;
        g.lineWidth=1.35;
        g.stroke();

        oval(-11+a,-18,.9,.9,dark,null);
        oval(15+b,-18,.9,.9,dark,null);

        /* Triangular facial structure */

        path(
          'M-12 -5 Q-10 -12 0 -11 Q11 -12 14 -4 L11 4 L5 10 Q1 12 -4 9 L-10 4 Z',
          grad(-11,11,light,mid),
          ink,1.7
        );

        path(
          'M-4 -7 Q2 -10 6 -7 L8 2 Q5 7 1 7 L-3 3 Z',
          light,dark,.85
        );

        oval(-8,-3,6.5,7.3,
          light,ink,1.35,-.25);

        oval(10,-3,5.4,6.6,
          light,ink,1.35,.15);

        if(state==='critical'){
          eye(-8,-3,4.7,1,state,t);
          eye(10,-3,4.1,1,state,t);
        }else if(state==='hurt'||sin(t*2.7)>.995){

          line(ink,1.7,-12,-5,-7,-2,-12,0);
          line(ink,1.7,13,-5,8,-2,13,0);

        }else{

          oval(-7,-2,2.6,3.7,'#253e21',null);
          oval(11,-2,2.1,3.3,'#253e21',null);

          oval(-8,-4,1.2,1.4,'#fff',null);
          oval(10,-4,1,1.2,'#fff',null);

          oval(-10,-6,2,1.2,'#ffffff99',null);
          oval(9,-6,1.7,.9,'#ffffff99',null);

          if(grabbing){
            line(ink,2,-14,-9,-4,-5);
            line(ink,2,14,-9,7,-5);
          }
        }

        /* Mandibles */

        if(grabbing||state==='critical'){
          oval(3,7,4.3,3.5,'#76363c');

          path(
            'M-1 5 L1 8 L3 5 L5 8 L7 5 Z',
            '#fff5cf',ink,.65
          );
        }else{
          line(ink,1.3,0,7,3,8,6,7);
        }

        path(
          'M-3 5 Q-5 11 1 12 L0 9 Z',
          light,ink,1
        );

        path(
          'M8 5 Q11 10 6 12 L7 9 Z',
          light,ink,1
        );

        if(state==='hurt'){
          oval(-15,0,1.7,3.3,
            '#8cd6ff','#31769a',.8);
        }

      },giant?1.04:.93);

    claw(1);
  }

  /* ==========================================================
     CHAMELEON FAMILY
     ========================================================== */

  function chameleon(u,t,target){

    const a=u.s.c1;
    const b=u.s.c2;
    const state=mood(u);

    const giant=u.id==='mellers_chameleon';
    const panther=u.id==='panther_chameleon';
    const parsons=u.id==='parsons_chameleon';

    const sway=sin(t*2.2)*1.5;
    const holding=u.cTarget!==null;

    /* Branching trunk */

    path(
      'M-10 1 L-5 -16 L-7 -34 L0 -41 L7 -32 L5 -15 L11 1 Z',
      '#88552e'
    );

    path(
      'M1 0 L0 -30 L6 -33 L5 -15 L11 1 Z',
      '#543722',null
    );

    line('#d39b5c',1.8,-5,-5,-3,-18,-5,-29);

    limb('#895930',4,-4,-5,-16,0);
    limb('#895930',4,3,-6,16,0);

    save(sway,0,0,()=>{

      oval(-15,-46,15,13,'#245e36');
      oval(16,-46,16,15,'#286842');
      oval(0,-55,20,14,'#368447');

      oval(-9,-57,11,7,'#65ad56',null);
      oval(11,-51,10,8,'#499f50',null);

      for(let i=0;i<6;i++){
        oval(-22+i*9,-53-cos(i)*5,
          4.3,2.4,'#a3d977',null,0,sin(t+i)*.35);
      }
    });

    limb('#a57340',5.5,-24,-29,7,-30,25,-32);

    if(target&&u.tAnim>0){

      const k=Math.max(0,Math.min(1,
        (.30-u.tAnim)/.10,
        u.tAnim/.20));

      const tx=-23+(target.x+23)*k;
      const ty=-39+(target.y+39)*k;

      limb('#ed669a',4,-23,-39,tx,ty);
      line('#ffbed8',1.3,-23,-40,tx,ty-1);
      oval(tx,ty,5,4,'#ff90b3');
    }

    save(0,sin(t*3.6)*.65,0,()=>{

      /* Curled tail */

      save(12,-38,sin(t*3)*.1,()=>{

        const d=
          'M0 0 C19 -10 19 12 8 10 C-1 9 1 -1 7 1 C12 2 10 7 6 6';

        path(d,null,ink,6.2);
        path(d,null,b,3.6);
      });

      /* Four gripping feet */

      limb(a,2.6,-8,-40,-14,-33,-17,-30);
      limb(a,2.6,6,-40,12,-33,16,-31);

      oval(0,-42,giant?18:15,giant?10:8.5,
        grad(-51,-32,b,a));

      oval(0,-38,11,3.5,b,null);

      limb(b,2.8,-5,-38,-8,-30,-12,-29);
      limb(b,2.8,8,-38,10,-30,14,-30);

      for(let i=0;i<4;i++){
        if(panther){
          line(i%2?'#f167a4':'#b5f8dc',2.5,
            -6+i*5,-49,-9+i*5,-41);
        }else{
          oval(-4+i*4,-44,1.6,1.6,b,null);
        }
      }

      if(giant){
        path(
          'M-12 -48 L-9 -56 L-5 -49 L0 -58 L5 -49 L9 -55 L13 -46 Z',
          '#f7d54b'
        );
      }

      if(holding){
        oval(-13,-36,9,8+sin(t*8),
          '#f9a6b8',ink,1.3);

        oval(-15,-38,4,3,'#ffd7d9',null);
      }

      oval(-15,-44,giant?12:10,9,b);

      if(parsons){
        limb('#bef5d8',2.5,-20,-48,-27,-54);
        limb('#bef5d8',2.5,-21,-45,-28,-47);
      }

      oval(-15,-46,6.8,6.8,a);
      eye(-15,-46,4.7,
        holding?-1:sin(t*2),state,t);

      if(holding){
        oval(-22,-40,3,2,'#802545');
      }else{
        line(ink,1.3,-24,-41,-19,-40,-15,-41);
      }
    });
  }

  /* ==========================================================
     HEDGEHOG AND MOONRAT FAMILY
     ========================================================== */

  function hedgehog(u,t){

    const a=u.s.c1;
    const b=u.s.c2;

    const moon=u.id==='greater_moonrat';
    const desert=u.id==='desert_hedgehog';
    const dark=u.id==='brandts_hedgehog';

    const state=mood(u);
    const spinning=u.spin>0;

    const rot=spinning?
      (1-u.spin/.38)*TAU*2:0;

    const lift=spinning?
      sin(u.spin/.38*PI)*6:0;

    if(moon&&!spinning){
      limb('#d5a69c',2.6,
        -15,-14,-25,-9,-32,-14+sin(t*4)*3);
    }

    save(0,-17-lift,rot,()=>{

      if(!moon){

        const count=spinning?18:13;

        for(let i=0;i<count;i++){

          const angle=spinning?
            i*TAU/count:
            PI*.90+i/(count-1)*PI*1.13;

          save(cos(angle)*14,sin(angle)*12,
            angle,()=>{

              path(
                'M-5 -4 L10 0 L-5 5 Z',
                i%2?a:b,ink,1
              );
            });
        }
      }

      oval(-3,0,spinning?16:19,15,
        grad(-17,13,b,a));

      if(spinning){

        oval(0,0,10,10,b);

        path(
          'M-6 0 Q-3 -10 5 -5 Q12 4 2 7 Q-6 7 -3 0',
          null,ink,2
        );

        return;
      }

      oval(0,7,15,7,b);

      oval(-10,14,5,3,'#875e43');
      oval(9,14,5,3,'#875e43');

      oval(5,-9,desert?7:4.8,
        desert?10:6,b,ink,1.3,
        sin(t*4)*.13);

      oval(5,-9,desert?4:2.5,
        desert?6:3,'#eaa790',null);

      oval(11,1,13,10,b);

      if(moon){
        oval(12,-1,7,5,'#374151',null);
      }

      eye(13,-2,4.3,1,state,t);

      if(dark||moon){
        line(ink,1.8,9,-8,16,-5);
      }

      oval(23,4+sin(t*7)*.7,
        4.3,3.5,'#182027');

      oval(22,3+sin(t*7)*.7,
        1.3,1,'#fff',null);

      oval(8,5,3,1.8,'#eaa18a',null);

      line(ink,1.2,14,7,17,8,20,6);
    });

    if(spinning){
      for(let i=0;i<7;i++){

        const v=t*20+i*TAU/7;

        line(moon?'#8ceaff':'#ffe967',2,
          cos(v)*21,-17+sin(v)*20,
          cos(v)*28,-17+sin(v)*27);
      }
    }
  }

  /* ==========================================================
     BEE FAMILY
     ========================================================== */

  function bee(x,y,k,color,t){

    save(x,y,sin(t*3)*.12,()=>{

      const flap=sin(t*45)*.45;

      oval(-2,-4,4.5,2.5,
        '#e7f8ffdd','#7795a2',.7,-.6+flap);

      oval(2,-4,4.5,2.5,
        '#e7f8ffdd','#7795a2',.7,.6-flap);

      oval(0,0,5.5,3.8,color,ink,1.1);

      line(ink,1.5,-2,-3,-2,3);
      line(ink,1.5,1,-3,1,3);

      oval(4,-.5,2.6,2.6,'#29251c',null);
      oval(5,-1.2,1,1,'#fff',null);

      line(ink,1,-5,0,-7,0);

      for(let i=-1;i<=1;i++){
        line(ink,.8,i*2,2,i*2+1,4.5);
      }

    },k);
  }

  function hive(u,t){

    const carpenter=u.id==='carpenter_bee';
    const japanese=u.id==='japanese_bee';
    const giant=u.id==='giant_bee';

    const attack=u.atkAnim>0;

    limb('#82502e',6,-13,0,-13,-44);
    limb('#a56b39',5,-15,-43,16,-43);

    line('#d8a264',1.7,-15,-5,-15,-38);

    oval(-18,-40,7,3.5,
      '#86c25c',ink,1,-.65);

    line('#d8ae75',2.5,5,-43,5,-36);

    save(5,-36,
      sin(t*2.7)*(attack?.15:.045),
      ()=>{

        if(carpenter){

          path(
            'M-15 0 L9 0 Q18 2 18 13 L18 22 L-8 25 Q-18 24 -18 12 Z',
            '#915426'
          );

          line('#c78f48',2,-14,6,10,5);
          line('#c78f48',2,-14,18,10,17);

          oval(11,12,9,13,'#d8a66e');
          oval(11,12,5.5,8,'#302016');

        }else{

          for(let i=0;i<5;i++){

            const w=[9,14,17,16,11][i]+
              (giant?2:0);

            oval(0,4+i*5.3,w,6,
              i%2?u.s.c1:u.s.c2,
              '#745123',1.3);
          }

          oval(4,19,5.5,5,'#40280e');
          oval(2,17,2,1,'#925c25',null);

          if(japanese){
            oval(-5,9,4.5,4.5,
              '#ed673c','#fff1a5',1);
          }

          if(giant){
            line('#fff0a3',2.5,-14,12,13,12);
          }
        }
      });

    const count=giant?5:3;

    for(let i=0;i<count;i++){

      const a=t*(3.2+i*.4)+i*TAU/count;
      const r=attack?25:19;

      bee(
        5+cos(a)*r,
        -24+sin(a*1.3)*11,
        giant?.9:.7,
        carpenter?'#b5a1ed':
          japanese?'#ff9b40':'#ffda4c',
        t+i
      );
    }

    if(attack){
      star(25,-31,4+sin(t*11)*1.5);
    }
  }

  /* ==========================================================
     OX FAMILY
     ========================================================== */

  function ox(u,t){

    const a=u.s.c1;
    const b=u.s.c2;

    const buffalo=u.id==='water_buffalo';
    const gaur=u.id==='gaur';
    const musk=u.id==='musk_ox';

    const charge=u.ox==='chg';
    const state=mood(u);

    const stride=(charge||u.ret)?
      sin(t*22)*5.5:0;

    const bounce=charge?
      Math.abs(sin(t*22))*3.5:
      sin(t*3.3)*.65;

    const wag=charge?-7:sin(t*3.6)*4;

    limb(a,2.5,
      -20,-24,-28,-19+wag,-29,-11+wag);

    oval(-29,-10+wag,3.5,5,'#34231a');

    /* Four independently animated legs */

    for(let i=0;i<4;i++){

      const x=[-17,-9,7,15][i];
      const off=(i%2?1:-1)*stride;
      const foot=-1-Math.max(0,off*.65);

      limb(i%2?a:'#493932',5.4,
        x,-17-bounce,
        x+off*.5,-8,
        x+off,foot);

      if(gaur){
        line('#f2dfb4',4.2,
          x+off*.5,-8,x+off,foot);
      }

      oval(x+off,foot,4.5,2.5,'#25211d');
    }

    save(0,-bounce,0,()=>{

      oval(-3,-22,gaur?25:23,
        gaur?16:14,a);

      oval(8,-27,gaur?16:13,
        gaur?14:11,a);

      oval(-8,-29,13,5,
        '#ffffff25',null,0,-.15);

      if(musk){
        for(let i=0;i<8;i++){

          save(-23+i*5.7,-21,
            sin(t*4+i)*.07,()=>{

              path(
                'M-4 0 L4 0 L3 11 L0 17 L-3 12 Z',
                i%2?'#694533':'#835941',
                '#432e25',.9
              );
            });
        }
      }

      save(19,charge?-17:-25,
        charge?.3:sin(t*2.1)*.04,
        ()=>{

          if(buffalo){
            path(
              'M-7 -7 Q-28 -21 -18 -26 Q-18 -17 1 -13 Z',
              '#d0d9d9'
            );
          }else{
            path(
              'M-7 -6 Q-15 -16 -9 -21 Q-7 -13 2 -11 Z',
              b
            );
          }

          oval(-9,-4,6,3.5,
            a,ink,1.3,sin(t*4)*.2);

          oval(0,0,12,12,a);

          if(buffalo){
            path(
              'M0 -9 Q15 -25 20 -19 Q13 -17 8 -5 Z',
              '#c2d1d7'
            );
          }else if(musk){
            path(
              'M-7 -12 Q12 -18 14 -3 Q15 5 8 7 Q12 -8 1 -8 Z',
              '#f2dcb4'
            );
          }else{
            path(
              'M-2 -9 Q5 -21 10 -19 Q7 -12 12 -7 Z',
              b
            );
          }

          eye(4,-3,4.2,1,state,t);

          const chew=charge?0:sin(t*4.5)*.7;

          oval(7,6+chew,9,6,
            musk?'#cfac88':'#dfa987');

          oval(5,5+chew,1.5,1.1,ink,null);
          oval(11,5+chew,1.5,1.1,ink,null);

          line('#815039',1.1,
            4,9+chew,10,9+chew);
        });

      if(charge){
        line('#ffe5ac',2.5,-39,-27,-23,-27);
        line('#ffa355',2,-44,-20,-27,-20);
        line('#fff0cc',1.5,-35,-14,-22,-14);
      }
    });
  }

  /* ==========================================================
     PANGOLIN FAMILY
     ========================================================== */

  function pangolin(u,t){

    const a=u.s.c1;
    const b=u.s.c2;

    const giant=u.id==='giant_pangolin';
    const sunda=u.id==='sunda_pangolin';
    const ground=u.id==='ground_pangolin';

    const state=mood(u);

    const activated=ground&&u.sqd;
    const armor=activated?'#ffcf5b':b;

    const retract=u.fl>0;

    save(0,sin(t*2.7)*.55,0,()=>{

      /* Scaled tail */

      save(-9,-15,sin(t*2.3)*.035,()=>{

        path(
          'M0 -4 Q-16 -7 -23 2 Q-14 1 -19 11 Q-1 11 5 3 Z',
          a
        );

        line(armor,2,-16,2,-9,5,-3,1);
      });

      oval(-10,-3,7,3.5,a);
      oval(12,-3,7,3.5,a);

      for(let i=0;i<3;i++){
        line('#f3e2bc',1.2,
          11+i*2,-3,13+i*2,-.5);
      }

      oval(0,-16,giant?25:21,
        giant?20:17,a);

      const rows=giant?4:3;

      for(let row=0;row<rows;row++){

        const count=row===0?3:4;

        for(let i=0;i<count;i++){

          const x=(i-(count-1)*.5)*9;
          const y=-30+row*7-(giant?5:0);

          save(x,y,0,()=>{

            path(
              'M-6 0 Q0 -5 6 0 L5 4 Q0 10 -5 4 Z',
              (row+i)%2?a:armor,
              '#283837',1.1
            );

            path(
              'M-4 0 Q0 -3 4 0',
              null,'#ffffff77',1.2
            );
          });
        }
      }

      if(sunda){
        for(let i=0;i<5;i++){
          save(-17+i*8,-28,0,()=>{
            path(
              'M-4 2 L0 -9 L4 2 Z',
              '#c0ebff'
            );
          });
        }
      }

      save(retract?12:20,-11,
        retract?-.3:0,()=>{

          oval(0,0,9,7,armor);

          path(
            'M3 -4 L12 0 L4 4 Z',
            armor
          );

          eye(2,-2,3.2,1,state,t);
          oval(11,0,2.1,1.8,ink,null);

          if(!retract&&sin(t*2)>.8){
            line('#f19ca4',1.1,
              10,2,15,3,17,2);
          }
        });

      if(activated){
        for(let i=0;i<3;i++){
          star(-14+i*13,
            -34-sin(t*3+i)*3,
            3.3,'#ffe59c');
        }
      }
    });
  }

  /* ==========================================================
     TYCOON FULL-BODY GRAPHICS
     ========================================================== */

  function humanBody(e,t,stride,pulse){

    const d=e.d;

    const boss=e.tp==='boss';
    const runner=e.tp==='contractor';
    const spray=e.tp==='sprayer';
    const dump=e.tp==='dumper';

    const state=e.st>0?'critical':
      e.fl>0?'hurt':
      e.ret?'idle':'attack';

    /* Walking legs */

    for(const side of [-1,1]){

      const x=side*4;
      const swing=side*stride;

      limb('#293a51',4.8,
        x,-15,
        x+swing*.45,-8,
        x+swing,-1);

      oval(x+swing-2,-1,
        5,2.7,'#121a26');
    }

    /* Rear arm */

    limb(d.coat,4.5,
      6,-27,
      12+stride*.4,-16);

    oval(12+stride*.4,-16,
      3.3,3.4,'#f7c59e');

    if(spray){

      box(7,-34,12,22,'#30444d');

      box(9,-30,8,14,
        '#a1d53c','#597845');

      oval(13,-34,5,3,'#8c9ba3');

      path(
        'M14 -16 Q18 -5 -5 -14 L-10 -22',
        null,'#182f27',2.5
      );
    }

    if(dump){
      save(11,-25,sin(t*5)*.09,()=>{

        oval(3,0,12,14,'#673889');
        oval(0,-3,7,9,'#934fb0',null);

        path(
          'M-1 -13 L-5 -19 L2 -17 L8 -21 L7 -13 Z',
          '#ab65d2'
        );

        line('#d3afe8',1.8,-3,-13,7,-13);
      });
    }

    /* Torso */

    oval(0,-22,boss?14:11,
      boss?14:12,d.coat);

    if(e.tp==='surveyor'||boss){

      path(
        'M-6 -32 L0 -21 L5 -32 Z',
        '#fcfbef'
      );

      path(
        'M-2 -30 L2 -30 L3 -19 L0 -16 L-3 -19 Z',
        boss?'#e8b731':'#e54a56'
      );
    }

    if(runner){

      path(
        'M-10 -30 L-3 -33 L0 -24 L4 -33 L10 -29 L9 -14 L-9 -14 Z',
        '#fa792f'
      );

      line('#fff091',2.4,-7,-29,-6,-17);
      line('#fff091',2.4,7,-29,6,-17);
      line('#fff091',2.4,-9,-20,9,-20);
    }

    if(spray){

      line('#c8e885',2.2,-9,-22,9,-22);
      line('#c8e885',2.2,0,-31,0,-15);
    }

    line('#1f2937',3,-8,-14,8,-14);
    box(-2,-16,5,4,'#e1b46b');

    /* Tool hand */

    const ax=-12-pulse*8;
    const ay=-21+stride*.35;

    limb(d.coat,4.8,-5,-27,ax,ay);
    oval(ax,ay,3.5,3.5,'#ffd4ac');

    if(e.tp==='surveyor'){

      save(ax-2,ay,-.45-pulse*.45,()=>{

        box(-4,-11,8,18,'#68b6eb');

        oval(0,-11,4,2,'#dbeafe');

        line('#e0f2fe',1,-2,-6,2,-6,2,-2);
        line('#e0f2fe',1,-2,-3,-2,2,2,2);
      });

    }else if(runner){

      save(ax,ay,-.45-pulse*.9,()=>{

        limb('#b6c5ce',2.8,
          0,4,-2,-13,-6,-15,-8,-12);

        line('#eaf4f6',1,-3,-11,-2,-4);
      });

    }else if(dump){

      save(ax,ay,sin(t*4)*.08,()=>{

        limb('#a06f40',2.2,0,7,0,-15);

        box(-10,-18,20,10,'#ffe09a');

        g.fillStyle='#572a1a';
        g.font='900 6px system-ui';
        g.textAlign='center';
        g.fillText('SOLD',0,-11);
      });

    }else if(spray){

      limb('#aebac6',2.8,
        ax,ay,ax-13,-24);

      box(ax-17,-27,6,6,'#4d7c0f');

      oval(ax-17,-24,
        2+pulse*3,2+pulse*3,'#b8f459');

    }else if(boss){

      save(ax-5,ay+1,-.07,()=>{

        path(
          'M-7 -13 L6 -13 L9 -8 L8 12 L-7 12 Z',
          '#f4b92d'
        );

        for(let i=0;i<3;i++){
          line('#252523',3.5,
            -4,-10+i*8,5,-5+i*8);
        }

        oval(-5,-10,1.2,1.2,'#fff',null);
        oval(5,9,1.2,1.2,'#fff',null);
      });
    }

    /* Head */

    save(0,-38,
      e.st>0?sin(t*10)*.1:0,
      ()=>{

        oval(0,0,boss?13:11,
          boss?12:10,'#efbb8d');

        oval(9,1,3.5,4,'#e4a57a');
        oval(-3,5,6,3,'#dc986f',null);
        oval(-9,2,3.8,3,'#edaf7f');

        if(e.ret){

          eye(-5,-1,4,-1,'idle',t);

          oval(-5,6,3.4,3.8,'#7e2a36');

          oval(10,-5,2.4,4,
            '#7dd3fc','#307da0',1);

        }else if(spray){

          box(-11,-5,17,7,'#263842');

          box(-10,-4,6,5,
            '#b6f268','#526d37');

          box(-2,-4,6,5,
            '#b6f268','#526d37');

          oval(-5,5,7,5,'#465763');
          box(-13,3,5,5,'#91aa5e');

        }else{

          eye(-5,-1,4,-1,state,t);

          if(boss){

            path(
              'M-5 4 Q-10 0 -15 5 Q-11 10 -5 7 Q0 10 5 5 Q0 1 -5 4 Z',
              '#5a382b'
            );

          }else if(e.fl>0||e.st>0){

            oval(-7,6,3.5,2.7,'#702637');

          }else{

            line(ink,1.5,-10,6,-6,5,-3,6);
          }
        }

        /* Safety helmet */

        const lift=e.ret?
          -7-Math.abs(sin(t*15))*3:0;

        save(0,lift,0,()=>{

          path(
            'M-12 -4 Q-12 -16 0 -16 Q11 -16 12 -4 Z',
            d.col
          );

          box(-14,-6,27,4,d.col);

          line('#ffffffaa',2.2,
            -8,-10,-5,-13,-1,-14);

          line('#321e0f44',2,
            4,-14,5,-7);

          if(boss){
            star(-2,-10,3.8,'#fff2a1');
          }
        });
      });

    if(e.sl>0){
      oval(0,-22,15,17,'#70cdff44',null);
    }

    if(e.st>0){
      for(let i=0;i<3;i++){

        const a=t*6+i*TAU/3;

        star(cos(a)*13,
          -59+sin(a)*3,3.7);
      }
    }

    if(e.fl>0){
      star(-17,-29,5.2);
    }
  }

  /* ==========================================================
     ORIGINAL WORLD COORDINATE ADAPTER
     No game logic is modified here.
     ========================================================== */

  function animal(u,p,s){

    const t=env.getVisT()+u.uid*1.731;
    const fam=u.s.fam;

    let target=null;

    if(fam==='Mantis'&&u.gt!==null){

      const victim=env.getEnemies().find(e=>
        e.uid===u.gt&&!e.ret&&e.heldBy===null
      );

      if(victim){

        const tp=g2s(victim.y+.78,victim.x+.5);

        const jump=sin(victim.hop*PI)*20;

        const height=victim.tp==='boss'?27:22;

        target={
          x:(tp.x-p.x)/s,
          y:(tp.y-p.y-(height+jump)*tp.sc)/s
        };
      }
    }

    if(fam==='Chameleon'&&u.tAnim>0&&u.tPt){

      const tp=g2s(u.tPt.y+.78,u.tPt.x+.5);

      target={
        x:(tp.x-p.x)/s,
        y:(tp.y-p.y-22*tp.sc)/s
      };
    }

    const shadowWidth=
      fam==='Ox'?29:
      fam==='Chameleon'?24:
      fam==='Pangolin'?25:22;

    drawGroundShadow(
      p.x,p.y,
      shadowWidth*s,7.8*s,
      u.spin>0?6:0
    );

    save(p.x,p.y,0,()=>{

      if(u.ret){
        g.globalAlpha=.55;
        g.scale(-1,1);
      }

      switch(fam){

        case 'Mantis':
          mantis(u,t,target);
          break;

        case 'Chameleon':
          chameleon(u,t,target);
          break;

        case 'Hedgehog':
          hedgehog(u,t);
          break;

        case 'Bee':
          hive(u,t);
          break;

        case 'Ox':
          ox(u,t);
          break;

        case 'Pangolin':
          pangolin(u,t);
          break;
      }

      if(u.fl>0&&!u.ret){
        star(-17,-30,5,'#ffe694');
      }

      if(!u.s.inv&&!u.ret&&u.hp<=u.mhp*.25){
        oval(20,-31+sin(t*6)*2,
          2.2,3.8,'#a0e6ff','#3c8cad',1);
      }

    },s);
  }

  function human(e,p,s,jumpY){

    const t=env.getVisT()+e.uid*1.31;

    const moving=
      e.ret||
      !(e.st>0||e.pin!==null||e.atkAnim>0);

    const freq=e.ret?19:
      e.tp==='contractor'?12:9;

    const stride=moving?sin(t*freq)*5.4:0;

    const walk=Math.abs(stride)*.5;

    const pulse=e.atkAnim>0?
      sin(e.atkAnim/.28*PI):0;

    drawGroundShadow(
      p.x,p.y,
      17*s,6.8*p.sc,
      walk+jumpY
    );

    save(
      p.x-pulse*6*p.sc,
      p.y-(walk+jumpY)*p.sc,
      0,
      ()=>{

        if(e.ret){
          g.globalAlpha=.88;
          g.scale(-1,1);
        }

        if(e.tp==='contractor'&&!e.ret){
          g.rotate(-.08);
        }

        if(pulse>0){
          g.rotate(-.12*pulse);
        }

        humanBody(e,t,stride,pulse);
      },
      s
    );
  }

  return {animal,human};
}
})();
