/* ============================================================
   ANIMALS VS. TYCOONS
   Living Character Graphics Engine V1.0

   23 Animal Species + 5 Human Classes
   Native Canvas 2D
   No external dependencies
   ============================================================ */

window.HabitatArt = function({
  ctx, g2s, hpBar, shadow, now, findEnemy
}) {

  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;

  const INK = '#19252b';
  const WHITE = '#fffdf1';
  const BLACK = '#101820';

  let g = ctx;
  let t = 0;

  const pathCache = new Map();
  const badgeCache = new Map();

  // ==========================================================
  // BASIC DRAWING HELPERS
  // ==========================================================

  function at(x, y, rotation, draw, sx=1, sy=sx) {
    g.save();
    g.translate(x, y);
    g.rotate(rotation);
    g.scale(sx, sy);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    draw();
    g.restore();
  }

  function oval(
    x, y, rx, ry, fill,
    stroke=INK, width=1.6, rotation=0
  ) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, rotation, 0, TAU);

    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }

    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  }

  function path(d, fill, stroke=INK, width=1.6) {
    let p = pathCache.get(d);

    if (!p) {
      p = new Path2D(d);
      pathCache.set(d, p);
    }

    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }

    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke(p);
    }
  }

  function line(color, width, ...points) {
    g.beginPath();
    g.moveTo(points[0], points[1]);

    for (let i=2; i<points.length; i+=2) {
      g.lineTo(points[i], points[i+1]);
    }

    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();
  }

  function limb(color, width, ...points) {
    line(INK, width+2.4, ...points);
    line(color, width, ...points);
  }

  function box(x, y, w, h, color, border=INK) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);

    if (border) {
      g.strokeStyle = border;
      g.lineWidth = 1.4;
      g.strokeRect(x, y, w, h);
    }
  }

  function text(str, x, y, color='#fff', size=10) {
    g.save();

    g.font = `800 ${size}px system-ui`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    g.lineWidth = 2.6;
    g.strokeStyle = 'rgba(9,20,17,.88)';
    g.strokeText(str, x, y);

    g.fillStyle = color;
    g.fillText(str, x, y);

    g.restore();
  }

  function pulse(value, duration) {
    if (!value || value <= 0) return 0;

    return Math.sin(
      Math.min(1, value / duration) * PI
    );
  }

  function star(x, y, radius, color='#fde047') {
    g.beginPath();

    for (let i=0; i<10; i++) {
      const angle = -PI/2 + i * PI/5;
      const r = i%2 === 0 ? radius : radius*.43;

      const px = x + Math.cos(angle)*r;
      const py = y + Math.sin(angle)*r;

      if (i===0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }

    g.closePath();
    g.fillStyle = color;
    g.fill();

    g.strokeStyle = '#8a4f11';
    g.lineWidth = .9;
    g.stroke();
  }

  // ==========================================================
  // EXPRESSIVE EYES
  // ==========================================================

  function eye(x, y, radius, direction=1, closed=false, lookY=0) {

    const blink = Math.sin(t*2.35) > .991;

    if (closed || blink) {
      line(
        INK, 1.9,
        x-radius*.75, y,
        x, y+1,
        x+radius*.75, y
      );
      return;
    }

    oval(x, y, radius, radius*1.08, WHITE);

    const px = x + direction*radius*.29;
    const py = y + lookY*radius*.3;

    oval(
      px, py,
      radius*.55,
      radius*.68,
      BLACK, null
    );

    oval(
      px-radius*.15,
      py-radius*.26,
      radius*.19,
      radius*.20,
      '#ffffff', null
    );
  }

  function angryBrow(x, y, direction=1) {
    line(
      INK, 2.1,
      x-direction*4, y-2,
      x+direction*3, y+1
    );
  }

  // ==========================================================
  // CHAMELEON FAMILY
  // ==========================================================

  function chameleon(u, target) {

    const s = u.s;

    const parsons = s.id === 'parsons_chameleon';
    const panther = s.id === 'panther_chameleon';
    const mellers = s.id === 'mellers_chameleon';

    const holding = u.cTarget != null;

    const sway = Math.sin(t*2.1)*1.4;
    const breath = Math.sin(t*4)*.65;

    // Tree trunk

    path(
      'M-9 1 L-5 -16 L-7 -35 L1 -42 L6 -33 L5 -16 L10 1 Z',
      '#80502b'
    );

    path(
      'M1 0 L0 -20 L2 -36 L6 -31 L5 -16 L10 1 Z',
      '#5b351d', null
    );

    line('#b88348', 2.1, -4,-2,-2,-18,-4,-29);

    // Tree roots

    limb('#80502b', 4, -2,-6,-14,0);
    limb('#80502b', 4, 3,-5,15,0);

    // Back foliage

    at(sway, 0, 0, () => {

      oval(-16,-47,15,14,'#24663c');
      oval(15,-46,15,15,'#235c38');
      oval(0,-55,19,15,'#338649');

      oval(-8,-58,12,8,'#67b75b',null);
      oval(11,-52,9,7,'#51a34e',null);

      // Leaves

      for (let i=0; i<5; i++) {
        const x = -20+i*10;
        const y = -54-Math.sin(i)*5;

        oval(
          x,y,4.3,2.2,
          '#9bd367',null,0,
          Math.sin(t*2+i)*.3
        );
      }

    });

    // Branch

    limb('#9b6939', 5, -23,-34,6,-32,24,-35);

    // Elastic tongue

    if (u.tAnim>0 && target) {

      const elapsed = .30-u.tAnim;

      const extension = elapsed<.10
        ? elapsed/.10
        : Math.max(0,1-(elapsed-.10)/.20);

      const startX = -22;
      const startY = -43+breath;

      const tx = startX+(target.x-startX)*extension;
      const ty = startY+(target.y-startY)*extension;

      const mx = (startX+tx)*.5;
      const my = (startY+ty)*.5+2.5;

      limb(
        '#ff82af',3.8,
        startX,startY,
        mx,my,
        tx,ty
      );

      oval(tx,ty,5.5,4.5,'#f65a92');

      oval(tx-1,ty-1,2,1,'#ffc6de',null);
    }

    // Living chameleon

    at(0,breath,0,()=>{

      // Curled tail

      at(11,-41,Math.sin(t*3.2)*.12,()=>{

        path(
          'M0 0 C17 -8 19 10 8 10 C0 10 -1 1 6 1 C10 1 11 5 7 6',
          null,INK,6
        );

        path(
          'M0 0 C17 -8 19 10 8 10 C0 10 -1 1 6 1 C10 1 11 5 7 6',
          null,s.c2,3.5
        );

      });

      // Rear legs

      limb(s.c1,3,5,-40,10,-34,15,-35);
      limb(s.c1,3,-6,-41,-10,-34,-15,-34);

      // Body

      oval(
        0,-44,
        mellers?17:14,
        mellers?10:8,
        s.c1
      );

      oval(
        -1,-42,
        11,4,
        s.c2,null
      );

      if (panther) {

        for (let i=0;i<4;i++) {
          line(
            i%2?'#ec4899':'#f9a8d4',
            2.6,
            -6+i*5,-50,
            -9+i*5,-43
          );
        }

      } else {

        for (let i=0;i<3;i++) {
          oval(
            -3+i*5,-46,
            1.8,1.8,
            s.c2,null
          );
        }
      }

      // Meller's dorsal crest

      if (mellers) {

        path(
          'M-11 -50 L-8 -58 L-4 -51 L0 -60 L4 -51 L9 -57 L12 -48 Z',
          '#facc15'
        );
      }

      // Inflating throat

      if (holding) {

        const puff = 8+Math.sin(t*9)*1;

        oval(
          -13,-39,
          9,puff,
          '#f59fbd'
        );

        oval(
          -16,-40,
          4,4,
          '#ffd1dd',null
        );
      }

      // Head

      oval(
        -14,-46,
        mellers?12:10,
        9,
        s.c2
      );

      // Parson's twin horns

      if (parsons) {
        limb('#b8f6db',2.5,-20,-50,-26,-54);
        limb('#b8f6db',2.5,-21,-47,-27,-49);
      }

      // Rotating eye

      oval(-15,-48,6.5,6.5,s.c1);

      eye(
        -15,-48,
        4.8,
        holding?-.8:Math.sin(t*2.2),
        false,
        Math.cos(t*2.2)
      );

      // Mouth

      if (holding) {

        oval(-22,-43,2.5,2,'#8d2149');

      } else {

        line(
          '#21432e',1.5,
          -23,-43,-18,-42,-15,-43
        );
      }

    });

  }

  // ==========================================================
  // MANTIS FAMILY
  // ==========================================================

  function mantis(u, target) {

    const s = u.s;

    const giant = s.id==='giant_mantis';
    const orchid = s.id==='orchid_mantis';

    const grabbing = u.gt!=null;
    const attack = pulse(u.atkAnim,.22);

    const main = s.c1;
    const light = s.c2;

    // Orchid camouflage

    if (u.stl) {

      const sway = Math.sin(t*2.7)*2;

      limb('#39904b',3.5,0,0,3,-16,sway,-32);

      oval(-6,-13,8,3,'#60b85c',INK,1.1,-.5);
      oval(8,-19,7,3,'#80d66a',INK,1.1,.5);

      at(sway,-33,Math.sin(t*2.7)*.09,()=>{

        for (let i=0;i<6;i++) {

          const a = i*TAU/6;

          oval(
            Math.cos(a)*10,
            Math.sin(a)*9,
            9,5.8,
            i%2?'#f9a8d4':'#fbcfe8',
            '#9d356c',1.3,a
          );
        }

        oval(0,0,6,6,'#fde68a');

        // Hidden eyes occasionally peek out

        if (Math.sin(t*1.7)>.5) {
          eye(-2,0,2.5,1);
          eye(3,0,2.5,1);
        }

      });

      return;
    }

    const lean = grabbing
      ? 3+attack*3
      : Math.sin(t*3)*.7;

    // Walking legs

    limb(main,2.5,-8,-15,-20,-11,-25,-1);
    limb(main,2.5,-2,-14,-6,-7,-8,-1);
    limb(main,2.5,1,-16,12,-9,16,-1);

    // Abdomen

    oval(
      -9,-18,
      giant?15:13,
      giant?9:7,
      main,INK,1.7,-.3
    );

    oval(
      -10,-20,
      10,3.6,
      light,null,0,-.3
    );

    // Wing panels

    path(
      'M-20 -19 Q-14 -31 1 -23 Q-4 -13 -20 -19 Z',
      orchid?'#fff0f6':light
    );

    // Thorax

    limb(main,giant?9:7,0,-20,6+lean,-37);

    line(light,2.2,0,-21,5+lean,-34);

    // Antennae

    const antenna = Math.sin(t*4)*2;

    line(
      INK,1.5,
      4+lean,-46,
      -1+antenna,-55,
      -5+antenna,-57
    );

    line(
      INK,1.5,
      11+lean,-46,
      16+antenna,-55,
      20+antenna,-56
    );

    // Head

    at(7+lean,-41,Math.sin(t*3)*.04,()=>{

      path(
        'M-11 -6 Q0 -12 12 -5 L5 5 Q0 10 -5 5 Z',
        light
      );

      eye(-6,-3,4,1,u.fl>0);
      eye(7,-3,4.6,1,u.fl>0);

      if (grabbing) {
        angryBrow(6,-9,1);
        oval(3,4,3,2.5,'#832946');
      } else {
        line(INK,1.3,0,4,3,5,6,3);
      }

    });

    // Orchid petal shoulders

    if (orchid) {

      oval(-1,-31,7,4,'#fff1f8',INK,1.2,-.7);
      oval(11,-29,8,4,'#fbcfe8',INK,1.2,.7);
    }

    // Articulated raptorial claws

    for (const side of [-1,1]) {

      const strike = grabbing
        ? Math.sin(t*22+side*1.6)*3
        : 0;

      const targetX = grabbing && target
        ? Math.max(13,target.x-5)
        : 19+side*3;

      const targetY = grabbing && target
        ? target.y
        : -23;

      const shoulderX = 6+lean;
      const shoulderY = -33+side*4;

      const elbowX =
        shoulderX+(targetX-shoulderX)*.55;

      const elbowY =
        shoulderY+side*(8+strike*.5);

      const clawY =
        targetY+side*(grabbing?5+strike*.5:7);

      limb(
        main,
        giant?4.7:3.5,
        shoulderX,shoulderY,
        elbowX,elbowY,
        targetX,clawY
      );

      // Curved blade

      at(targetX,clawY,-side*.25,()=>{

        path(
          'M-2 -2 Q9 -4 9 5 Q7 10 1 11 L4 5 L-3 2 Z',
          orchid?'#fff7fc':'#e1ffab',
          INK,1.3
        );

        if (giant) {

          line(
            '#507c25',1.2,
            1,1,4,3,1,5,4,7
          );
        }

      },1,side);

    }

  }

  // ==========================================================
  // HEDGEHOG FAMILY
  // ==========================================================

  function hedgehog(u) {

    const s = u.s;

    const desert = s.id==='desert_hedgehog';
    const brandt = s.id==='brandts_hedgehog';
    const moonrat = s.id==='greater_moonrat';

    const spinning = u.spin>0;

    const nose = Math.sin(t*7)*.8;
    const breath = Math.sin(t*3.5)*.7;

    // Moonrat tail

    if (moonrat && !spinning) {

      const wag = Math.sin(t*3.5)*4;

      limb(
        '#e0b6b0',2.7,
        -13,-12,
        -23,-8+wag,
        -30,-13+wag,
        -32,-18+wag
      );
    }

    // Jump and spin around the BODY CENTER

    const lift = spinning
      ? Math.sin(u.spin/.38*PI)*7
      : 0;

    at(
      0,-17-lift+breath,
      spinning?(1-u.spin/.38)*TAU*2:0,
      ()=>{

        const count = spinning?17:12;

        for (let i=0;i<count;i++) {

          const angle = spinning
            ? i*TAU/count
            : .92*PI+i/(count-1)*1.07*PI;

          const r = spinning?13:14;

          const x = Math.cos(angle)*r;
          const y = Math.sin(angle)*r*.9;

          at(x,y,angle,()=>{

            path(
              'M-5 -4 L10 0 L-5 5 Z',
              i%2?s.c1:s.c2,
              INK,1.1
            );

          });
        }

        oval(
          -3,0,
          spinning?16:19,
          spinning?16:15,
          s.c1
        );

        if (spinning) {

          oval(0,0,9,9,s.c2);

          path(
            'M-5 0 Q-2 -9 5 -4 Q10 3 1 5 Q-5 6 -3 1',
            null,INK,2
          );

          return;
        }

        // Belly

        oval(1,7,14,7,s.c2);

        // Feet

        oval(-10,14,5,3,'#936b52');
        oval(8,14,5,3,'#936b52');

        // Ears

        const earWiggle = Math.sin(t*4)*.15;

        oval(
          6,-9,
          desert?6:4,
          desert?10:5,
          s.c2,INK,1.5,earWiggle
        );

        oval(
          6,-9,
          desert?3.5:2,
          desert?6:3,
          '#f7ae99',null
        );

        // Face

        oval(11,1,12,10,s.c2);

        if (moonrat) {

          oval(11,-1,7,5,'#374151',null);
        }

        eye(13,-2,4,1,u.fl>0);

        if (brandt || moonrat) {
          angryBrow(13,-8,1);
        }

        // Sniffing nose

        oval(23,4+nose,4.5,3.5,BLACK);

        oval(22,3+nose,1.4,1,'#a9b9c3',null);

        line(INK,1.2,14,7,17,8,19,6);

        // Cheek

        oval(9,5,3,1.6,'#ed9b85',null);

      }
    );

    // Spin streaks

    if (spinning) {

      for (let i=0;i<7;i++) {

        const a = t*23+i*TAU/7;

        line(
          moonrat?'#7dd3fc':'#fde047',
          2.1,
          Math.cos(a)*21,
          -17-lift+Math.sin(a)*20,
          Math.cos(a)*29,
          -17-lift+Math.sin(a)*27
        );
      }
    }
  }

  // ==========================================================
  // INDIVIDUAL FLYING BEE
  // ==========================================================

  function tinyBee(x,y,size,color,angle=0) {

    at(x,y,angle,()=>{

      const wing = Math.sin(t*44+x)*.45;

      oval(
        -2,-4,4,2.4,
        'rgba(225,248,255,.9)',
        '#98c9df',.7,
        -.55+wing
      );

      oval(
        2,-4,4,2.4,
        'rgba(225,248,255,.9)',
        '#98c9df',.7,
        .55-wing
      );

      oval(0,0,5,3.7,color,INK,1.1);

      line(INK,1.5,-2,-2.5,-2,2.5);
      line(INK,1.5,1,-2.5,1,2.5);

      oval(4,-.5,2.5,2.5,BLACK,null);
      oval(5,-1,1,1,WHITE,null);

      line(INK,1,-5,0,-7,0);

    },size);

  }

  // ==========================================================
  // BEE HIVE FAMILY
  // ==========================================================

  function hive(u) {

    const s = u.s;

    const carpenter = s.id==='carpenter_bee';
    const japanese = s.id==='japanese_bee';
    const giant = s.id==='giant_bee';

    const launch = pulse(u.atkAnim,.28);

    const sway = Math.sin(t*2.3)*.04;

    // Wooden post

    limb('#84502d',6,-13,0,-13,-49);
    limb('#a36a39',5,-15,-48,16,-48);

    line('#d6a361',1.7,-15,-5,-15,-43);

    // Leaf

    oval(-18,-45,7,3,'#67b85b',INK,1,-.6);

    // Rope

    line('#d0a55d',2.3,5,-48,5,-40);

    at(5,-40,sway+launch*.13,()=>{

      if (carpenter) {

        // Wooden hollow log

        path(
          'M-15 0 L9 0 Q18 1 18 13 L18 22 L-8 25 Q-18 24 -18 12 Z',
          '#905025'
        );

        line('#c28548',2,-14,6,10,5);
        line('#c28548',2,-14,18,10,17);

        oval(11,12,9,13,'#d8a469');
        oval(11,12,5.5,8,'#2d1b17');

      } else {

        const extra = giant?3:0;

        for (let i=0;i<5;i++) {

          const w = [9,14,17,16,11][i]+extra;

          oval(
            0,4+i*5.5+launch*2,
            w,6,
            i%2?s.c1:s.c2,
            '#6f4318',1.4
          );
        }

        oval(
          4,19+launch*2,
          5.5,5,
          '#432612'
        );

        oval(
          2,17+launch*2,
          2,1,
          '#895321',null
        );

        if (japanese) {

          oval(
            -4,9,4.7,4.7,
            '#ef5735','#fff0b7',1
          );
        }

        if (giant) {

          line('#fff1ac',2.5,-14,12,13,12);
        }
      }

    });

    // Individually orbiting bees

    const count = giant?4:3;

    for (let i=0;i<count;i++) {

      const a = t*(3.1+i*.45)+i*TAU/count;

      const bx = 5+Math.cos(a)*(19+launch*5);
      const by = -27+Math.sin(a*1.3)*12;

      tinyBee(
        bx,by,
        giant?.9:.68,
        carpenter?'#a38bd8':
        japanese?'#ff9a38':'#facc15',
        Math.sin(a)*.25
      );
    }

    if (launch>.1) {
      star(22,-32,4+launch*3,'#fff5ae');
    }

  }

  // ==========================================================
  // OX FAMILY
  // ==========================================================

  function ox(u) {

    const s = u.s;

    const buffalo = s.id==='water_buffalo';
    const gaur = s.id==='gaur';
    const musk = s.id==='musk_ox';

    const charging = u.ox==='chg';

    const gallop = charging
      ? Math.sin(u.x*8)*6
      : 0;

    const bounce = charging
      ? Math.abs(Math.sin(u.x*8))*4
      : Math.sin(t*3.4)*.8;

    const fur = s.c1;
    const light = s.c2;

    // Animated tail

    const tail = charging
      ? -6
      : Math.sin(t*3.7)*5;

    limb(
      fur,2.5,
      -20,-25,
      -28,-20+tail,
      -29,-12+tail
    );

    oval(-29,-11+tail,3.5,5,'#37231b');

    // Four articulated legs

    for (let i=0;i<4;i++) {

      const baseX = [-17,-9,7,15][i];

      const offset = (i%2?1:-1)*gallop;

      const hoofY =
        -1-(charging?Math.max(0,offset*.75):0);

      limb(
        i%2?fur:'#47362d',
        5.5,
        baseX,-18-bounce,
        baseX+offset*.5,-9,
        baseX+offset,hoofY
      );

      if (gaur) {

        line(
          '#ebdbb9',4.2,
          baseX+offset*.5,-8,
          baseX+offset,hoofY-1
        );
      }

      oval(
        baseX+offset,
        hoofY,
        4.5,2.4,
        '#24201d'
      );
    }

    at(0,-bounce,0,()=>{

      // Body

      oval(
        -3,-24,
        gaur?25:23,
        gaur?17:15,
        fur
      );

      // Shoulder hump

      oval(
        8,-30,
        gaur?16:13,
        gaur?15:12,
        fur
      );

      oval(
        -8,-31,
        13,5,
        'rgba(255,255,255,.13)',
        null,0,-.15
      );

      // Musk Ox shaggy coat

      if (musk) {

        for (let i=0;i<8;i++) {

          const x = -23+i*5.7;

          at(x,-22,Math.sin(t*4+i)*.06,()=>{

            path(
              'M-4 0 L4 0 L3 11 L0 17 L-3 12 Z',
              i%2?'#694533':'#835941',
              '#432e25',.9
            );

          });
        }
      }

      // Head lowers while charging

      at(
        19,
        charging?-19:-27,
        charging?.28:Math.sin(t*2.1)*.035,
        ()=>{

          // Rear horn

          if (buffalo) {

            path(
              'M-7 -7 Q-28 -21 -18 -28 Q-18 -17 1 -13 Z',
              '#d0d9d9'
            );

          } else {

            path(
              'M-7 -6 Q-15 -16 -9 -22 Q-7 -13 2 -11 Z',
              light
            );
          }

          // Ears

          oval(
            -9,-4,
            6,3.4,
            fur,INK,1.3,
            Math.sin(t*4)*.2
          );

          // Face

          oval(0,0,12,12,fur);

          // Near horn

          if (buffalo) {

            path(
              'M0 -9 Q15 -25 20 -19 Q13 -17 8 -5 Z',
              '#c2d1d7'
            );

          } else if (musk) {

            path(
              'M-7 -12 Q12 -18 14 -3 Q15 5 8 7 Q12 -8 1 -8 Z',
              '#f2dcb4'
            );

          } else {

            path(
              'M-2 -9 Q5 -21 10 -19 Q7 -12 12 -7 Z',
              light
            );
          }

          // Eye

          eye(4,-3,4.1,1,u.fl>0);

          if (charging || gaur) {
            angryBrow(4,-9,1);
          }

          // Muzzle

          const chew = charging
            ? 0
            : Math.sin(t*4.5)*.65;

          oval(
            7,6+chew,
            9,6,
            musk?'#cfac88':'#dca882'
          );

          oval(5,5+chew,1.5,1.1,INK,null);
          oval(11,5+chew,1.5,1.1,INK,null);

          line(
            '#75452d',1.1,
            4,9+chew,
            10,9+chew
          );

        }
      );

      // Speed streaks

      if (charging) {

        line('#ffe4a2',2.5,-39,-29,-23,-29);
        line('#ffad62',2,-44,-22,-27,-22);
        line('#fff3cd',1.5,-35,-16,-22,-16);
      }

    });

  }

  // ==========================================================
  // PANGOLIN FAMILY
  // ==========================================================

  function pangolin(u) {

    const s = u.s;

    const giant = s.id==='giant_pangolin';
    const sunda = s.id==='sunda_pangolin';
    const ground = s.id==='ground_pangolin';

    const hurt = u.fl>0;

    const breath = Math.sin(t*2.8)*.65;
    const armor = ground && u.sqd
      ? '#fbbf24'
      : s.c2;

    at(0,breath,0,()=>{

      // Armored tail

      path(
        'M-9 -19 Q-25 -22 -31 -13 Q-22 -13 -27 -4 Q-10 -4 -4 -12 Z',
        s.c1
      );

      line(armor,2,-25,-13,-17,-10,-12,-14);

      // Feet

      oval(-10,-3,7,3.5,s.c1);
      oval(12,-3,7,3.5,s.c1);

      // Main body

      oval(
        0,-16,
        giant?25:21,
        giant?20:17,
        s.c1
      );

      // Overlapping armor scales

      const rows = giant?4:3;

      for (let row=0;row<rows;row++) {

        const count = row===0?3:4;

        for (let i=0;i<count;i++) {

          const x = (i-(count-1)*.5)*9;
          const y = -31+row*7-(giant?5:0);

          at(x,y,0,()=>{

            path(
              'M-6 0 Q0 -5 6 0 L5 4 Q0 10 -5 4 Z',
              (row+i)%2?s.c1:armor,
              '#27343a',1.1
            );

            path(
              'M-4 0 Q0 -3 4 0',
              null,
              'rgba(255,255,255,.47)',
              1.2
            );

          });
        }
      }

      // Sunda Pangolin sharp scales

      if (sunda) {

        for (let i=0;i<5;i++) {

          at(-17+i*8,-29,0,()=>{

            path(
              'M-4 2 L0 -9 L4 2 Z',
              '#bae6fd'
            );

          });
        }
      }

      // Retracting head

      const headX = hurt?12:20;

      at(headX,-11,hurt?-.3:0,()=>{

        oval(0,0,9,7,armor);

        path(
          'M3 -4 L12 0 L4 4 Z',
          armor
        );

        eye(2,-2,3.2,1,hurt);

        oval(11,0,2.1,1.8,INK,null);

      });

      // Ground Pangolin quake activation

      if (ground && u.sqd) {

        for (let i=0;i<3;i++) {

          const glow = .55+.3*Math.sin(t*6+i);

          g.save();
          g.globalAlpha *= glow;

          star(
            -14+i*13,
            -30-Math.sin(t*3+i)*3,
            3.5,
            '#fde68a'
          );

          g.restore();
        }
      }

    });

  }

  // ==========================================================
  // ANIMAL BODY DISPATCHER
  // ==========================================================

  function animalBody(u,target=null) {

    switch (u.s.fam) {

      case 'Chameleon':
        chameleon(u,target);
        break;

      case 'Mantis':
        mantis(u,target);
        break;

      case 'Hedgehog':
        hedgehog(u);
        break;

      case 'Bee':
        hive(u);
        break;

      case 'Ox':
        ox(u);
        break;

      case 'Pangolin':
        pangolin(u);
        break;
    }
  }

  // ==========================================================
  // ANIMAL WORLD RENDERING
  // ==========================================================

  const animalHeights = {
    Chameleon:77,
    Mantis:63,
    Hedgehog:49,
    Bee:59,
    Ox:59,
    Pangolin:48
  };

  function animal(u) {

    if (u.ret && u.x < -1.2) return;

    g = ctx;
    t = now()+u.uid*1.731;

    const p = g2s(u.y+.78,u.x+.5);

    const scale = p.sc;
    const fam = u.s.fam;

    let target = null;

    // Resolve actual attack target position

    const victim = u.gt!=null
      ? findEnemy(u.gt)
      : u.tAnim>0
        ? u.tPt
        : null;

    if (victim) {

      const tp = g2s(
        victim.y+.78,
        victim.x+.5
      );

      target = {
        x:(tp.x-p.x)/scale,
        y:(tp.y-p.y-24*tp.sc)/scale
      };
    }

    // Ground shadow

    shadow(
      p.x,p.y,
      (fam==='Ox'?30:23)*scale,
      8*scale,
      u.spin>0?7:0
    );

    at(p.x,p.y,0,()=>{

      if (u.ret) {
        g.globalAlpha = .55;
        g.scale(-1,1);
      }

      animalBody(u,target);

      // Damage feedback

      if (u.fl>0 && !u.ret) {

        star(
          -16,
          -32,
          3.5+pulse(u.fl,.15)*3,
          '#ffdb6a'
        );
      }

      // Critical HP warning

      if (
        !u.s.inv &&
        !u.ret &&
        u.hp<=u.mhp*.25
      ) {

        const wobble = Math.sin(t*6)*1.8;

        oval(
          19,-32+wobble,
          2.5,4.5,
          '#7dd3fc',
          '#1e6b92',1
        );
      }

    },scale);

    if (u.ret) return;

    const topY =
      p.y-animalHeights[fam]*scale;

    // Chameleon special status

    if (fam==='Chameleon') {

      if (u.cTarget!=null) {

        const held = findEnemy(u.cTarget);

        text(
          `${held?held.d.ic:''} ${u.cHold.toFixed(1)}s`,
          p.x,topY,
          '#f9a8d4',11
        );

      } else if (u.cCd>0) {

        text(
          `CD ${u.cCd.toFixed(1)}s`,
          p.x,topY,
          '#5eead4',10
        );
      }

    } else {

      const healthColor =
        u.hp/u.mhp>.5
          ? '#59dc7e'
          : u.hp/u.mhp>.25
            ? '#fbbf24'
            : '#fb7185';

      hpBar(
        p.x,topY,
        37*scale,
        u.hp,u.mhp,
        healthColor
      );

      // Bee launch progress

      if (fam==='Bee') {

        const percent = Math.max(
          0,Math.min(1,1-u.btm/u.s.cd)
        );

        g.fillStyle = '#17201b';

        g.fillRect(
          p.x-18*scale,
          topY-5,
          36*scale,3
        );

        g.fillStyle = '#fde047';

        g.fillRect(
          p.x-18*scale,
          topY-5,
          36*scale*percent,3
        );
      }

      // Ox cooldown

      if (fam==='Ox' && u.ox==='cd') {

        text(
          `${u.ocd.toFixed(1)}s`,
          p.x,p.y-20*scale,
          '#ffcf85',11
        );
      }

      // Poison status

      if (u.tox>0) {

        text(
          '☠',
          p.x+22*scale,
          topY,
          '#c4f56b',14
        );
      }
    }

    // Name label

    text(
      u.s.short,
      p.x,
      p.y+13*scale,
      '#f0fff4',
      Math.max(9,Math.round(10*scale))
    );

  }

  // ==========================================================
  // HUMAN PROPS
  // ==========================================================

  function humanTool(e,attack,stride) {

    const type = e.tp;

    const x = -12-attack*8;
    const y = -22+stride*.35;

    // Arm and glove

    limb(e.d.coat,5,-5,-29,x,y);

    oval(x,y,3.5,3.5,'#ffd4ac');

    if (type==='surveyor') {

      // Rolled construction blueprint

      at(x-2,y,-.45-attack*.45,()=>{

        box(-4,-11,8,18,'#68b6eb');

        oval(0,-11,4,2,'#dbeafe');

        line('#e0f2fe',1,-2,-6,2,-6,2,-2);
        line('#e0f2fe',1,-2,-3,-2,2,2,2);

      });

    } else if (type==='contractor') {

      // Crowbar

      at(x,y,-.45-attack*.9,()=>{

        limb(
          '#b6c5ce',2.8,
          0,4,
          -2,-13,
          -6,-15,
          -8,-12
        );

        line('#eaf4f6',1,-3,-11,-2,-4);

      });

    } else if (type==='dumper') {

      // SOLD placard

      at(x,y,Math.sin(t*4)*.08,()=>{

        limb('#a06f40',2.2,0,7,0,-15);

        box(-10,-18,20,10,'#ffe09a');

        text('SOLD',0,-13,'#fff1af',6.5);

      });

    } else if (type==='sprayer') {

      // Spray wand

      limb(
        '#aebac6',2.8,
        x,y,
        x-13,-25
      );

      box(
        x-17,-28,
        6,6,
        '#4d7c0f'
      );

      oval(
        x-17,-25,
        2+attack*3,
        2+attack*3,
        '#b8f459'
      );

    } else if (type==='boss') {

      // Heavy bulldozer shield

      at(x-5,y+1,-.07,()=>{

        path(
          'M-7 -13 L6 -13 L9 -8 L8 12 L-7 12 Z',
          '#f4b92d'
        );

        for (let i=0;i<3;i++) {

          line(
            '#242522',3.5,
            -4,-10+i*8,
            5,-5+i*8
          );
        }

        oval(-5,-10,1.2,1.2,'#fff',null);
        oval(5,9,1.2,1.2,'#fff',null);

      });
    }

  }

  // ==========================================================
  // HUMAN CHARACTER BODY
  // ==========================================================

  function humanBody(e) {

    const type = e.tp;
    const d = e.d;

    const boss = type==='boss';
    const contractor = type==='contractor';
    const sprayer = type==='sprayer';
    const dumper = type==='dumper';

    const attacking = pulse(e.atkAnim,.28);

    const stopped =
      e.st>0 ||
      e.pin!=null ||
      e.atkAnim>0;

    // Distance-based walking prevents foot sliding

    const stride = stopped
      ? 0
      : Math.sin(e.x*9+e.uid)*5.5;

    const walkingBounce = stopped
      ? 0
      : Math.abs(stride)*.53;

    const hurt = e.fl>0;

    const coat = type==='surveyor'
      ? '#34475f'
      : d.coat;

    // Retreat faces screen-right

    at(0,0,0,()=>{

      // Legs

      for (const side of [-1,1]) {

        const x = side*4;
        const swing = side*stride;

        limb(
          '#263549',4.8,
          x,-16-walkingBounce,
          x+swing*.45,-8,
          x+swing,-1
        );

        oval(
          x+swing-2,
          -1,
          5,2.8,
          '#141e2d'
        );
      }

      const lean =
        (contractor?-.09:0)
        -attacking*.14
        +(hurt?.08:0);

      at(
        -attacking*4,
        -walkingBounce,
        lean,
        ()=>{

          // Rear arm

          limb(
            coat,4.5,
            6,-28,
            12+stride*.4,-17
          );

          oval(
            12+stride*.4,
            -17,
            3,3,
            '#f6c39a'
          );

          // Sprayer tank

          if (sprayer) {

            box(7,-36,12,23,'#34444e');

            box(
              9,-32,
              8,15,
              '#9acd32',
              '#56773a'
            );

            oval(13,-36,5,3,'#8e9ca4');

            path(
              'M14 -17 Q18 -5 -5 -14 L-10 -22',
              null,'#192b26',2.7
            );
          }

          // Oversized garbage sack

          if (dumper) {

            at(
              11,-27,
              Math.sin(t*5)*.09,
              ()=>{

                oval(3,0,12,15,'#652a88');

                oval(0,-3,7,9,'#8b3eb0',null);

                path(
                  'M-1 -13 L-5 -19 L2 -17 L8 -21 L7 -13 Z',
                  '#a855c5'
                );

                line('#d7b4ed',1.8,-3,-13,7,-13);

                oval(
                  0,-4,
                  3,5,
                  'rgba(255,255,255,.17)',
                  null,0,-.4
                );

              }
            );
          }

          // Torso

          oval(
            0,-24,
            boss?15:11.5,
            boss?15:13,
            coat
          );

          // Shirt / suit

          if (type==='surveyor' || boss) {

            path(
              'M-6 -34 L0 -23 L5 -34 Z',
              '#f5f8fb'
            );

            path(
              'M-2 -32 L2 -32 L3 -21 L0 -18 L-3 -21 Z',
              boss?'#f2bd39':'#ed4a57'
            );

            line('#798ba3',1.2,-7,-29,-3,-25);
          }

          // High visibility vest

          if (contractor) {

            path(
              'M-10 -32 L-3 -35 L0 -26 L4 -35 L10 -31 L9 -15 L-9 -15 Z',
              '#ff792d'
            );

            line('#fff091',2.5,-7,-31,-6,-18);
            line('#fff091',2.5,7,-31,6,-18);
            line('#fff091',2.5,-9,-21,9,-21);
          }

          // Sprayer suit stripes

          if (sprayer) {

            line('#bcdf76',2.2,-9,-23,9,-23);
            line('#bcdf76',2.2,0,-33,0,-16);
          }

          // Belt

          line('#1f2937',3,-8,-15,8,-15);

          box(-2,-17,5,4,'#d5b06d');

          // Equipment

          humanTool(e,attacking,stride);

          // Head

          at(
            0,-41,
            e.st>0?Math.sin(t*10)*.1:0,
            ()=>{

              oval(
                0,0,
                boss?14:12,
                boss?13:11,
                '#efbb8d'
              );

              // Ear

              oval(10,1,3.7,4.4,'#e4a57a');

              // Cheek shading

              oval(
                -3,5,
                6,3,
                '#dc986f',
                null
              );

              // Nose

              oval(-10,2,3.9,3,'#edaf7f');

              // Facial expression

              if (e.ret) {

                eye(-5,-1,4.2,-1);

                oval(-5,6,3.5,4,'#7e2a36');

                oval(
                  10,-5,
                  2.5,4,
                  '#7dd3fc',
                  '#307da0',1
                );

              } else if (sprayer) {

                // Goggles

                box(-11,-5,17,7,'#263842');

                box(
                  -10,-4,
                  6,5,
                  '#b6f268',
                  '#526d37'
                );

                box(
                  -2,-4,
                  6,5,
                  '#b6f268',
                  '#526d37'
                );

                // Respirator

                oval(-5,5,7,5,'#465763');

                box(-13,3,5,5,'#91aa5e');

              } else if (e.st>0) {

                // Dizzy expression

                line(INK,1.8,-9,-4,-3,2);
                line(INK,1.8,-3,-4,-9,2);

                oval(-5,6,2.8,2.8,'#803745');

              } else {

                eye(-5,-1,4,-1,hurt);

                angryBrow(-5,-7,-1);

                if (boss) {

                  // Boss moustache

                  path(
                    'M-5 4 Q-10 0 -15 5 Q-11 10 -5 7 Q0 10 5 5 Q0 1 -5 4 Z',
                    '#5a382b'
                  );

                } else if (hurt) {

                  oval(-7,6,3.5,2.5,'#702637');

                } else {

                  line(INK,1.5,-10,6,-6,5,-3,6);
                }
              }

              // Hardhat lifts when retreating

              const lift = e.ret
                ? -8-Math.abs(Math.sin(t*15))*4
                : 0;

              at(0,lift,0,()=>{

                path(
                  'M-13 -4 Q-13 -17 0 -17 Q12 -17 13 -4 Z',
                  d.col
                );

                box(-15,-6,29,4,d.col);

                line(
                  'rgba(255,255,255,.65)',
                  2.3,
                  -8,-10,
                  -5,-13,
                  -1,-14
                );

                line(
                  'rgba(50,30,15,.25)',
                  2,
                  4,-15,
                  5,-7
                );

                if (boss) {
                  star(-2,-11,4,'#fff2a1');
                }

              });

            }
          );

          // Toxic slow visual

          if (e.sl>0) {

            oval(
              0,-24,
              15,17,
              'rgba(112,205,255,.2)',
              null
            );
          }

        }
      );

    },e.ret?-1:1,1);

  }

  // ==========================================================
  // HUMAN WORLD RENDERING
  // ==========================================================

  function enemy(e) {

    if (e.heldBy!=null) return;

    g = ctx;
    t = now()+e.uid*1.431;

    const p = g2s(e.y+.78,e.x+.5);

    const scale =
      p.sc*(e.tp==='boss'?1.18:1);

    const jump = Math.sin(e.hop*PI)*20;

    shadow(
      p.x,p.y,
      18*scale,
      7*scale,
      jump
    );

    at(
      p.x,
      p.y-jump*p.sc,
      0,
      ()=>{

        if (e.ret) g.globalAlpha = .9;

        humanBody(e);

        // Orbiting stun stars

        if (e.st>0) {

          for (let i=0;i<3;i++) {

            const a = t*6+i*TAU/3;

            star(
              Math.cos(a)*13,
              -62+Math.sin(a)*4,
              4.1
            );
          }
        }

        // Impact spark

        if (e.fl>0 && !e.ret) {

          star(
            -16,-31,
            4+pulse(e.fl,.14)*3,
            '#ffdc80'
          );
        }

      },
      scale
    );

    if (e.ret) return;

    const topY =
      p.y-jump*p.sc-71*scale;

    hpBar(
      p.x,topY,
      35*p.sc,
      e.hp,e.mhp,
      '#f46762'
    );

    text(
      `${Math.ceil(e.hp)}/${e.mhp}`,
      p.x,topY-7,
      '#fff5e9',
      Math.max(9,Math.round(10*p.sc))
    );

    let status = '';

    if (e.st>0) status+='⚡';
    if (e.sl>0) status+='❄';
    if (e.pin!=null) status+='🔒';

    if (status) {

      text(
        status,
        p.x+24*p.sc,
        topY,
        '#fff4a6',12
      );
    }
  }

  // ==========================================================
  // ANIMATED AIRBORNE BEE SWARM
  // ==========================================================

  function swarm(b) {

    g = ctx;
    t = now()+b.id;

    const p = g2s(b.y+.75,b.x+.5);
    const scale = p.sc;

    const altitude =
      33+Math.sin(t*13)*3;

    shadow(
      p.x,p.y,
      12*scale,
      4*scale,
      altitude
    );

    at(p.x,p.y-altitude*scale,0,()=>{

      for (let i=0;i<3;i++) {

        const a = t*5+i*TAU/3;

        tinyBee(
          Math.cos(a)*8,
          Math.sin(a)*5,
          .82,
          b.col,
          Math.sin(a)*.2
        );
      }

    },scale);
  }

  // ==========================================================
  // MINIATURE PORTRAITS FOR UNIT CARDS
  // ==========================================================

  function badge(element,spec,humanKey=null) {

    if (!element) return;

    const cacheKey = humanKey
      ? 'human_'+humanKey
      : 'animal_'+spec.id;

    let url = badgeCache.get(cacheKey);

    if (!url) {

      const canvas = document.createElement('canvas');

      canvas.width = 96;
      canvas.height = 96;

      const oldG = g;
      const oldT = t;

      try {

        g = canvas.getContext('2d');
        t = .25;

        g.translate(48,85);

        g.scale(1.15,1.15);

        g.lineCap = 'round';
        g.lineJoin = 'round';

        if (humanKey) {

          humanBody({
            tp:humanKey,
            d:spec,
            x:0,
            uid:0,
            ret:0,
            st:0,
            sl:0,
            pin:null,
            fl:0,
            atkAnim:0
          });

        } else {

          animalBody({
            s:spec,
            uid:0,
            x:0,
            hp:spec.hp,
            cTarget:null,
            gt:null,
            stl:false,
            spin:0,
            atkAnim:0,
            tAnim:0,
            ox:'idle',
            fl:0,
            sqd:0
          });
        }

        url = canvas.toDataURL('image/png');

        badgeCache.set(cacheKey,url);

      } finally {

        g = oldG;
        t = oldT;
      }
    }

    const img = new Image();

    img.src = url;
    img.alt = '';

    img.width = 38;
    img.height = 38;

    img.style.cssText = `
      width:38px;
      height:38px;
      object-fit:contain;
      flex-shrink:0;
      vertical-align:middle;
      filter:drop-shadow(0 2px 2px rgba(0,0,0,.4));
    `;

    const name = document.createElement('span');

    name.textContent = humanKey
      ? spec.name
      : spec.short;

    element.replaceChildren(img,name);

    element.style.display = 'flex';
    element.style.alignItems = 'center';
    element.style.gap = '3px';
    element.style.minWidth = '0';
  }

  return {
    animal,
    enemy,
    swarm,
    badge
  };

};