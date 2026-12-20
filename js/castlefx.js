// 只畫戰場，動畫取用模擬時間。使用固定位置的粒子，不在每一格抽亂數。
const tau = 2 * Math.PI;
function circle(ctx,x,y,r,fill) {
  ctx.beginPath(); ctx.arc(x,y,r,0,tau);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } else ctx.stroke();
}

export function drawRealm(ctx, realm, w, h, time) {
  const u = Math.min(w,h);
  ctx.save();
  const shade = ctx.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,"rgba(255,255,255,.16)");
  shade.addColorStop(1,"rgba(47,23,86,.22)");
  ctx.fillStyle=shade; ctx.fillRect(0,0,w,h);
  if (realm === "cactus") {
    for (let i = 0; i < 6; i++) {
      const y = h * i / 5;
      ctx.beginPath(); ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.36, y - u * 0.24, w * 0.65, y + u * 0.2, w, y);
      ctx.strokeStyle = "rgba(190,94,38,.16)"; ctx.lineWidth = u * 0.08; ctx.stroke();
      ctx.strokeStyle = "#FFE9B0"; ctx.lineWidth = u * 0.005; ctx.stroke();
    }
  } else if (realm === "jelly") {
    for (let i = 0; i < 7; i++) {
      const x = w * (i + 0.5) / 7 + Math.cos(time * 0.6 + i) * u * 0.04;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + u * 0.08, 0);
      ctx.lineTo(x - u * 0.17, h); ctx.lineTo(x - u * 0.4, h);
      ctx.fillStyle = "rgba(146,247,255,.12)"; ctx.fill();
    }
    ctx.strokeStyle = "#A3ECFF"; ctx.lineWidth = u * 0.003;
    for (let i = 0; i < 22; i++) circle(ctx, w * ((i * 0.618) % 1), h * (1 - (time * 0.06 + i * 0.37) % 1), u * (0.006 + i % 3 * 0.005));
  } else if (realm === "acorn") {
    for (let i = 0; i < 30; i++) {
      const x = w * (i % 2 ? 0.92 : 0.08) + u * Math.sin(i * 2.41 + time * 0.3) * 0.08;
      const y = h * ((i * 0.37 + time * 0.025) % 1);
      ctx.beginPath(); ctx.ellipse(x, y, u * 0.04, u * 0.018, i + time * 0.3, 0, tau);
      ctx.fillStyle = ["#E99959", "#FFE78A", "#86A464"][i % 3]; ctx.fill();
      ctx.strokeStyle = "#AD8045"; ctx.lineWidth = u * 0.003; ctx.stroke();
    }
  } else if (realm === "cog") {
    for (let i = 0; i < 6; i++) {
      ctx.save(); ctx.translate(w * (i % 2 ? 0.93 : 0.07), h * (0.07 + i * 0.17));
      ctx.rotate((i % 2 ? 1 : -1) * time * 0.25);
      ctx.strokeStyle = "rgba(255,222,162,.42)"; ctx.lineWidth = u * 0.018;
      circle(ctx, 0, 0, u * 0.1); circle(ctx, 0, 0, u * 0.03);
      for (let j = 0; j < 12; j++) {
        ctx.rotate(tau / 12); ctx.beginPath(); ctx.moveTo(0, u * (j % 3 ? 0.1 : 0.03)); ctx.lineTo(0, u * 0.126); ctx.stroke();
      }
      ctx.restore();
    }
  } else if (realm === "puffer") {
    // 水草、細沙和氣泡
    for (let i=0; i<22; i++) {
      const x = i*w/21;
      const y = h-u*(0.055+0.08*(i%4)/3);
      const wave = Math.sin(time*1.35+i)*u*0.024;
      ctx.fillStyle=i%2 ? "#328A91" : "#48B5A2";
      ctx.beginPath(); ctx.moveTo(x-u*0.026,h);
      ctx.quadraticCurveTo(x-wave,(y+h)/2,x+wave,y);
      ctx.quadraticCurveTo(x+u*0.032,(y+h)/2,x+u*0.016,h); ctx.fill();
    }
    ctx.fillStyle="#F6DB9F";ctx.beginPath();ctx.moveTo(0,h);
    ctx.quadraticCurveTo(w*0.7,h-0.1*u,w,h-0.025*u);ctx.lineTo(w,h);ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,.65)";ctx.lineWidth=u*0.004;
    for(let i=0;i<22;i++) {
      const x=w*((0.37*i)%1)+u*Math.sin(time+i)*0.018;
      const y=h*(1-((0.517*i+time*0.045)%1)),r=u*(0.01+0.005*(i%4));
      circle(ctx,x,y,r);circle(ctx,x-r*0.34,y-r*0.38,r*0.19,"#FFF");
    }
  } else if (realm === "owl") {
    for(let i=0;i<8;i++) {
      const x=w*(i%2?0.95:0.05)+u*0.045*Math.sin(i+time*0.35),y=h*(0.07+i*0.125);
      for(let j=-1;j<=1;j++) circle(ctx,x+j*u*0.08,y+Math.abs(j)*u*0.035,(j?0.075:0.1)*u,"rgba(235,244,255,.56)");
      if(i%3===1) {
        ctx.fillStyle="#FFF1A2";
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-u*0.055,y+u*0.077);ctx.lineTo(x,y+u*0.065);
        ctx.lineTo(x-u*0.02,y+u*0.14);ctx.lineTo(x+u*0.05,y+u*0.04);ctx.lineTo(x,y+u*0.05);ctx.fill();
      }
    }
  } else if (realm === "ember") {
    for (const side of [0,1]) {
      ctx.save();ctx.translate(w*side,0);if(side)ctx.scale(-1,1);
      ctx.beginPath();ctx.moveTo(0,0);
      for (let i=0;i<=16;i++) ctx.lineTo(u*(0.04+(i*0.61)%0.09),h*i/16);
      ctx.lineTo(0,h);ctx.fillStyle="#864045";ctx.fill();
      ctx.strokeStyle="#FF652E";ctx.lineWidth=u*0.035;ctx.stroke();
      ctx.strokeStyle="#FFE380";ctx.lineWidth=u*0.01;ctx.stroke();ctx.restore();
    }
    for(let i=0;i<24;i++) circle(ctx,w*((i*0.27)%1),h*(1-(time*0.085+i*0.37)%1),u*(0.004+i%3*0.003),"#FFFAAF");
  } else if (realm === "moon") {
    // 星環和月蝕的金色光暈
    const x=w*0.8,y=h*0.215;
    const glow=ctx.createRadialGradient(x,y,0,x,y,u*0.185);
    glow.addColorStop(0.36,"#FFCE74");glow.addColorStop(1,"rgba(242,118,246,0)");
    circle(ctx,x,y,u*0.185,glow);circle(ctx,x,y,u*0.081,"#FFEE9B");
    circle(ctx,x-u*0.016,y-u*0.014,u*0.08,"#342461");
    ctx.strokeStyle="#D4BAFF";ctx.lineWidth=u*0.004;
    ctx.beginPath();ctx.ellipse(x,y,u*0.14,u*0.027,-0.38,0,tau);ctx.stroke();
    for(let i=0;i<48;i++) {
      const sx=w*((i*0.73)%1),sy=h*((i*i*0.113)%1),r=u*(0.005+0.003*Math.sin(i+time*1.5));
      circle(ctx,sx,sy,r,"#FFF0C5");
      if(i%4===0) { ctx.fillRect(sx-r*3,sy-r/3,r*6,r*0.66);ctx.fillRect(sx-r/3,sy-r*3,r*0.66,r*6); }
    }
  }
  ctx.restore();
}

export function drawBurst(ctx, kind, x, y, u, p, color) {
  ctx.save();ctx.translate(x,y);
  ctx.strokeStyle=color || ({pop:"#E4FFFF",portal:"#FFDA6A",dash:"#FFF35B",spark:"#FF682D"})[kind];
  ctx.lineWidth=u*0.006;ctx.lineCap="round";
  const r=u*(0.024+0.092*p);
  if (kind==="portal") {
    circle(ctx,0,0,r,"rgba(70,17,155,.55)");
    circle(ctx,0,0,r);circle(ctx,0,0,r*0.74);
    ctx.rotate(p*2);
  } else if (kind==="power") circle(ctx,0,0,r);
  for(let i=0;i<8;i++) {
    ctx.rotate(tau/8);
    if(kind==="pop") circle(ctx,r,0,u*(0.009+0.004*(i%2)));
    else {
      ctx.beginPath();ctx.moveTo(r*0.52,0);
      if (kind==="dash") {ctx.lineTo(r*0.82,u*0.009);ctx.lineTo(r*0.72,-u*0.007);}
      ctx.lineTo(r*1.16,0);ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawWave(ctx, x, y, u, radius) {
  ctx.save();
  ctx.strokeStyle = "#6842A3"; ctx.lineWidth = u * 0.014;
  circle(ctx, x, y, radius);
  ctx.strokeStyle = "#F2D9FF"; ctx.lineWidth = u * 0.005;
  circle(ctx, x, y, radius);
  ctx.setLineDash([u * 0.034, u * 0.018]);
  circle(ctx, x, y, radius * 0.8);
  ctx.restore();
}

// 以砲塔為原點，朝目標畫出招式，直放、橫放都能沿著射擊方向移動。
export function drawShot(ctx, f, x1, y1, x2, y2, u, progress, color) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const travel = Math.min(1, progress * 1.5);
  const x = length * travel;
  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = u * 0.006;
  if (f.type === "arrow") {
    const tail = x - u * 0.063;
    ctx.beginPath(); ctx.moveTo(tail, 0); ctx.lineTo(x, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - u * 0.024, u * 0.014);
    ctx.lineTo(x - u * 0.024, -u * 0.014); ctx.fill();
    ctx.strokeStyle = "#FFF4C2"; ctx.beginPath();
    ctx.moveTo(tail, -u * 0.01); ctx.lineTo(tail + u * 0.013, 0); ctx.lineTo(tail, u * 0.01); ctx.stroke();
  } else if (f.type === "bomb") {
    const flight = Math.min(1, progress * 2.5);
    const rise = -Math.sin(Math.PI * flight) * u * 0.11;
    if (flight < 1) {
      circle(ctx, length * flight, rise, u * 0.026, "#48374D");
      circle(ctx, length * flight - u * 0.02, rise - u * 0.017, u * 0.012, "#FFD93D");
    } else {
      const radius = f.r * u * (progress - 0.4) / 0.6;
      ctx.lineWidth = u * 0.013;
      circle(ctx, length, 0, radius, "rgba(255,159,33,.23)");
      circle(ctx, length, 0, radius);
      drawBurst(ctx, "spark", length, 0, u, progress, "#FFDA55");
    }
  } else if (f.type === "vine") {
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let i = 1; i <= 24; i++) ctx.lineTo(x * i / 24, Math.sin(i * Math.PI / 4) * u * 0.017);
    ctx.lineWidth = u * 0.011; ctx.stroke();
    for (let i = 1; i <= 4; i++) {
      const side = i % 2 ? 1 : -1;
      ctx.beginPath(); ctx.ellipse(x * i / 4, side * u * 0.016, u * 0.023, u * 0.01, side * 0.85, 0, tau);
      ctx.fillStyle = "#AEED54"; ctx.fill(); ctx.lineWidth = u * 0.004; ctx.stroke();
    }
  } else if (f.type === "star") {
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let i = 1; i <= 16; i++) ctx.lineTo(x * i / 16, -Math.sin(Math.PI * travel * i / 16) * u * 0.085);
    ctx.lineWidth = u * 0.012; ctx.stroke();
    ctx.translate(x, -Math.sin(Math.PI * travel) * u * 0.085);
    ctx.rotate(progress * tau); ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = u * (i % 2 ? 0.019 : 0.042);
      ctx.lineTo(Math.cos(i * tau / 10) * r, Math.sin(i * tau / 10) * r);
    }
    ctx.closePath(); ctx.fillStyle = "#FFED65"; ctx.fill(); ctx.lineWidth = u * 0.005; ctx.stroke();
  } else if (f.type === "ice") {
    ctx.beginPath(); ctx.moveTo(Math.max(0, x - u * 0.13), 0); ctx.lineTo(x, 0); ctx.stroke();
    ctx.translate(x, 0); ctx.strokeStyle = "#1778AF"; ctx.fillStyle = "#D1F9FF";
    for (let i = 0; i < 3; i++) {
      ctx.rotate(tau / 6); ctx.beginPath(); ctx.moveTo(-u * 0.036, 0);
      ctx.lineTo(0, -u * 0.009); ctx.lineTo(u * 0.036, 0); ctx.lineTo(0, u * 0.009);
      ctx.closePath(); ctx.lineWidth = u * 0.003; ctx.stroke(); ctx.fill();
    }
  } else {
    const laser = f.type === "laser", bolt = f.type === "bolt";
    ctx.beginPath(); ctx.moveTo(0, 0);
    if (bolt) {
      const amplitude = Math.min(u * 0.022, length / 5);
      for (let i = 1; i < 6; i++) ctx.lineTo(length * i / 6, (i % 2 ? -1 : 1) * amplitude);
    }
    ctx.lineTo(length, 0);
    if (laser) {
      ctx.lineWidth = f.width * 2 * u; ctx.strokeStyle = "rgba(249,49,78,.15)"; ctx.stroke();
    }
    ctx.strokeStyle = color; ctx.lineWidth = u * (laser ? 0.021 : bolt ? 0.013 : 0.018); ctx.stroke();
    ctx.strokeStyle = "#FFFBE5"; ctx.lineWidth *= 0.38; ctx.stroke();
    if (f.type === "special") drawBurst(ctx, "power", length, 0, u, progress, color);
  }
  ctx.restore();
}

export function drawVortex(ctx,x,y,u,p) {
  ctx.save();ctx.translate(x,y);ctx.rotate(p*5);ctx.lineCap="round";
  for (const color of ["#FF812A","#389CFF"]) {
    ctx.rotate(Math.PI);ctx.beginPath();
    for (let i=0;i<=40;i++) {
      const r=u*(0.08+p*0.36)*i/40;
      ctx.lineTo(r*Math.cos(i*0.13),r*Math.sin(i*0.13));
    }
    ctx.lineWidth=u*0.032;ctx.strokeStyle=color;ctx.stroke();
    ctx.lineWidth=u*0.009;ctx.strokeStyle="#FFF";ctx.stroke();
    const radius=u*(0.08+p*0.36);
    circle(ctx,radius*Math.cos(5.2),radius*Math.sin(5.2),0.026*u,"#FFF2A0");
  }
  ctx.restore();
}
