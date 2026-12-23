import { Rig, PI, sides, sin, cos, stroke, hoop, bud, gold, bronze, ink, ivory, jade, mint, red } from './rig.ts'

export function owl(r:Rig) {
  const moss = 0x518258, bark = 0x6d3f33
  const chest = r.part(r.body,[0,2.04,0],b=>{
    b.lathe([[-1.428,.014,.013,-.56],[-1.072,.853,.757,-.3],[-.213,1.243,1.045],
      [.54,1.167,.956],[1.031,.582],[1.214,.002]],bark,24)
    for(let row=0;row<3;row++) for(let j=-2;j<=2;j++) {
      const a = j*.417, d = .801+.081*row
      b.oval([sin(a)*d*1.28,-.731+.374*row,cos(a)*d],[.294,.477,.172],
        row===1?0xf3c779:ivory,[-.29,a,0])
    }
    for (const s of sides) {
      b.oval([s*.557,-1.203,0],[.375,.514,.389],moss)
      for(let j=-1;j<=1;j++) {
        stroke(b,[[s*.529,-1.456,0,.189],[s*.529+j*.187,-1.722,.298,.143],
          [s*.529+j*.241,-1.859,.55,.094],[s*.529+j*.279,-1.98,.604,0]],gold,ink)
      }
    }
  })
  r.core(chest,[0,-.09,1.097],.348)
  const head = r.part(chest,[0,1.223,.142],b=>{
    b.oval([0,0,0],[1.423,1.065,1.088],moss,undefined,24)
    for(const s of sides) {
      b.oval([s*.616,-.053,.65],[.738,.784,.483],ivory,[0,s*.218,0],18)
      b.oval([s*.614,-.046,.965],[.594,.616,.234],bark)
      hoop(b,[s*.604,-.026,1.087],.557,.059,gold)
      stroke(b,[[s*.029,.34,1.178,.012],[s*.659,.611,.999,.202],
        [s*1.214,.706,.631,.177],[s*1.637,1.057,.24,0]],jade,mint)
      for (let j=0;j<3;j++) {
        b.oval([s*1.203,-.434+j*.282,.193],[.296,.438,.42],j===1?jade:moss,[0,0,-s*.559])
      }
    }
    stroke(b,[[0,.019,1.057,.19],[0,-.231,1.341,.235],[0,-.636,1.421,0]],gold,bronze,1,12)
    bud(b,[0,.733,.821],.227)
  })
  r.eyes(head,[0,-.044,1.153],.607,.468,.13)
  for(const s of sides) {
    const tree = r.part(head,[s*.716,.778,-.111],b=>{
      stroke(b,[[0,0,0,.211],[s*.21,.536,-.132,.174],[s*.621,.832,-.049,.138],
        [s*.934,1.168,-.319,.088],[s*.903,1.569,-.188,0]],bark,gold)
      stroke(b,[[s*.445,.677,-.114,.118],[s*.393,1.123,.014,.087],
        [s*.157,1.366,.118,0]],bark,gold)
      stroke(b,[[s*.845,1.088,-.199,.071],[s*1.296,1.216,-.127,0]],bark,bronze)
      for (let i=0;i<3;i++) {
        b.oval([s*(.279+i*.479),1.262+.171*(i%2),-.073],[.138,.361,.115],
          i===1?mint:jade,[-.61,0,s*(.67-i*.729)])
      }
      for (let i=0;i<2;i++) {
        b.pillar([s*(.413+i*.29),.239-.182*i,.02],.082,.069,.464,ivory)
        b.oval([s*(.413+i*.29),.475-.182*i,.02],[.29,.126,.251],red)
        b.oval([s*(.413+i*.29),.583-.182*i,.031],[.116,.029,.113],ivory)
      }
    })
    const wing = r.part(chest,[s*1.039,.394,-.148],b=>{
      for(let row=0;row<3;row++) for(let j=0;j<5;j++) {
        const y = -.771+.397*row+.159*j, x = s*(.242+.176*j)
        const length = 1.27-.302*row-.061*j
        stroke(b,[[0,.037,0,.193],[x,y*.57,.168*row-.105*j,.278],
          [x+s*.087*j,y-length*.446,.132*row-.12*j,.189],
          [x+s*.141*j,y-length,.103*row-.164*j,0]],
          [ink,moss,jade][row],[jade,mint,gold][row],1,9)
      }
      b.oval([s*.165,.169,.159],[.602,.505,.449],moss)
      bud(b,[s*.285,.248,.561],.263)
    })
    r.moves.push(({t,breath,gather,charge,strike,follow,stun,fury,run})=>{
      wing.rotation.set(-.225*breath-1.12*strike-.284*run+.31*follow,s*(.143-.503*strike),
        s*(.08+.097*sin(t*3)-.21*gather+1.12*charge+.55*fury*(1-stun)-.27*stun+.23*follow))
      wing.scale.x = 1+.24*fury
      tree.rotation.z = -s*(.08*breath+.418*fury)
      tree.scale.y = .823+.24*fury
    })
  }
  r.moves.push(({t,breath,step,gather,charge,strike,follow,stun})=>{
    chest.position.y = 2.04+.067*breath+.2*Math.abs(step)+.48*charge+.17*follow
    chest.position.z = .856*strike
    chest.rotation.x = .23*strike-.128*charge
    head.position.y = 1.223-.26*gather-.27*stun
    head.rotation.set(.28*stun-.173*charge,-.277*step,.186*sin(t*1.98)-.432*charge+.33*stun)
  })
}

export function scorpion(r:Rig) {
  const clay = 0x984331, sand = 0xe99645
  const body = r.part(r.body,[0,1.282,0],b=>{
    b.oval([0,0,-.118],[1.288,.85,1.612],clay,undefined,22)
    for(let j=0;j<4;j++){
      b.oval([0,.402,-.904+j*.437],[1.074+.142*sin(j),.614,.631],j%2?bronze:sand)
      b.rock([0,.924,-.904+j*.437],[.224,.297,.308],gold)
    }
    b.oval([0,.181,.936],[1.086,.696,.761],ink,undefined,18)
    for(const s of sides) {
      b.oval([s*.544,.561,1.227],[.664,.237,.471],sand,[0,.297*s,.261*s])
      stroke(b,[[s*.579,-.092,1.425,.14],[s*.521,-.316,1.693,.126],
        [s*.225,-.383,1.923,0]],gold,ivory)
    }
  })
  r.eyes(body,[0,.234,1.567],.407,.293,.32)
  r.core(body,[0,-.207,1.691],.24)
  for(const s of sides) {
    for(let j=-1;j<=1;j++) {
      const foot = r.part(body,[s*.815,0,j*.796],b=>{
        stroke(b,[[0,0,0,.231],[s*.482,-.163,.141*j,.175],[s*.973,.168,.231*j,.181],
          [s*1.165,-.532,.31*j,.126],[s*1.245,-1.294,.46*j,0]],clay,ink,1,10)
        b.rock([s*.963,.15,j*.213],[.293,.29,.318],gold)
        b.oval([s*.673,.077,j*.161],[.467,.246,.254],sand,[0,0,s*.514])
      })
      r.moves.push(({step,strike,stun})=>{
        const walk = step*s*(j===0?-1:1)
        foot.position.y = .276*Math.max(walk,0)+.13*strike+.11*stun
        foot.rotation.y = .296*s*walk
      })
    }
    const arm = r.part(body,[s*.91,.036,.649],b=>{
      stroke(b,[[0,0,0,.256],[s*.637,.08,.341,.258],[s*.731,.064,.814,.292]],ink,clay)
      b.oval([s*.734,0,.976],[.565,.437,.71],sand)
      b.oval([s*.733,.282,1.088],[.435,.231,.547],bronze)
      b.rock([s*.737,.475,1.114],[.213,.147,.287],jade)
      stroke(b,[[s*.935,.015,1.136,.341],[s*1.005,.012,1.621,.259],
        [s*.894,.014,2.065,.151],[s*.53,.041,2.406,0]],sand,ivory,1,13)
    })
    const claw = r.part(arm,[s*.561,0,1.256],b=>{
      stroke(b,[[0,0,0,.246],[-s*.158,.013,.43,.167],[-s*.034,0,.924,0]],clay,gold,1,12)
    })
    r.moves.push(({t,gather,charge,strike,follow,stun,step,fury})=>{
      arm.rotation.set(-.122-.126*step*s-.92*charge+.141*strike+.29*stun,
        s*(.114+.13*fury-.21*gather+.39*charge-.382*strike+.27*follow+.32*stun),s*.245*fury)
      claw.rotation.y = s*(.136*sin(t*5)-.635*charge+.322*strike-.43*stun)
    })
  }
  const tail = r.part(body,[0,.283,-1.201],b=>{
    stroke(b,[[0,0,0,.319],[0,.827,-.402,.313],[0,2.143,-.278,.274],
      [0,3.207,.467,.246],[0,3.561,1.195,.172]],ink,bronze,1,12)
    for(let i=0;i<7;i++) {
      const a = -.41+.337*i, y = 1.298+2.119*sin(a), z = 1.213-1.577*cos(a)
      b.oval([0,y,z],[.487-.017*i,.536,.417],i%2?clay:sand,[a,0,0],14)
      for(const s of sides) {
        b.rock([s*(.39-.013*i),y,z],[.142,.231,.24],gold,[a,0,0])
      }
    }
    hoop(b,[0,3.416,1.241],.573,.097,gold)
    b.rock([0,3.432,1.24],[.423,.423,.416],jade,undefined,1)
    stroke(b,[[0,3.456,1.513,.261],[0,3.215,1.992,.326],[0,2.733,2.18,.18],
      [0,2.275,2.036,0]],jade,mint,1,14)
  })
  const sun = r.part(tail,[0,3.416,1.028],b=>{
    for(let i=0;i<12;i++) {
      const a = i*PI/6
      b.pillar([.76*sin(a),.76*cos(a),0],.188,.005,i%2?.41:.716,gold,6,[0,0,-a])
    }
  },true)
  r.moves.push(({t,breath,step,charge,strike,follow,fury,stun})=>{
    body.position.y = 1.282+.04*breath-.131*strike
    body.position.z = .839*strike-.211*charge
    body.rotation.y = .06*step
    tail.rotation.set(-.386*charge+.61*strike+.27*follow+.053*breath,.063*step,
      .172*sin(t*2)+.66*stun-.26*fury*(1-stun))
    sun.scale.setScalar((.22+.89*fury+.18*charge)*(1-.92*stun))
    sun.rotation.z = t*1.793
  })
}
