// Designer kits tab for the website admin (admin.html).
// Staff (role 'web') upload a DECAL KIT sheet picture. It is saved in Firestore
// site/kit_* (public read, staff write) and designer.html adds it to the
// "Pick a design" cards for that motorcycle, recoloring its main color live.
(function(){
  // Same ids as MODELS in designer.html. Anything else becomes a new motorcycle.
  var BIKES=[['click125','Honda Click 125','V1,V2,V3'],['click150','Honda Click 150','V1,V2,V3'],['click160','Honda Click 160','Standard'],
             ['aerox','Yamaha Aerox 155','V1,V2,V3'],['nmax','Yamaha NMAX 155','V1,V2'],['sniper150','Yamaha Sniper 150','V1,V2'],['smash','Suzuki Smash 115','Standard']];
  var MAXW=1400, MAXB=880000; // Firestore doc limit is 1 MB

  function slug(s){return String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'').slice(0,30)}
  function hx(r,g,b){return '#'+[r,g,b].map(function(v){return ('0'+Math.round(v).toString(16)).slice(-2)}).join('')}
  function hsv(r,g,b){r/=255;g/=255;b/=255;var mx=Math.max(r,g,b),mn=Math.min(r,g,b),h=0;
    if(mx>mn){if(mx===r)h=((g-b)/(mx-mn))/6;else if(mx===g)h=(2+(b-r)/(mx-mn))/6;else h=(4+(r-g)/(mx-mn))/6;if(h<0)h+=1}
    return [h,mx?(mx-mn)/mx:0,mx]}
  function hueOf(c){c=c.replace('#','');var h=hsv(parseInt(c.substr(0,2),16),parseInt(c.substr(2,2),16),parseInt(c.substr(4,2),16))[0];return Math.round(h*1000)/1000}

  // Most common strong color in the picture = the part customers will recolor.
  function mainColor(cv){
    var x=cv.getContext('2d'),W=cv.width,H=cv.height,d=x.getImageData(0,0,W,H).data,bins=[],step=Math.max(1,Math.floor(W*H/60000));
    for(var i=0;i<36;i++)bins.push([0,0,0,0]);
    for(var p=0;p<W*H;p+=step){var j=p*4,v=hsv(d[j],d[j+1],d[j+2]);if(v[1]<0.45||v[2]<0.3)continue;var b=bins[Math.floor(v[0]*36)%36];b[0]++;b[1]+=d[j];b[2]+=d[j+1];b[3]+=d[j+2]}
    bins.sort(function(a,b){return b[0]-a[0]});var t=bins[0];
    return t[0]?hx(t[1]/t[0],t[2]/t[0],t[3]/t[0]):'#e11d2e';
  }
  function toCanvas(file,max){return new Promise(function(ok,bad){var img=new Image(),u=URL.createObjectURL(file);
    img.onload=function(){var k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c)};
    img.onerror=function(){bad(new Error('Not a picture. Use a JPG or PNG.'))};img.src=u})}
  function jpg(c,limit){var q=.88,o=c.toDataURL('image/jpeg',q);while(o.length>limit&&q>.45){q-=.08;o=c.toDataURL('image/jpeg',q)}
    if(o.length>limit){var s=document.createElement('canvas');s.width=Math.round(c.width*.75);s.height=Math.round(c.height*.75);s.getContext('2d').drawImage(c,0,0,s.width,s.height);return jpg(s,limit)}return o}
  function card(c){var w=420,h=200,s=document.createElement('canvas');s.width=w;s.height=h;var x=s.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);
    var k=Math.max(w/c.width,h/c.height);x.drawImage(c,(w-c.width*k)/2,(h-c.height*k)/2,c.width*k,c.height*k);return s.toDataURL('image/jpeg',.82)}

  function render(p,ctx){
    var db=ctx.db,esc=ctx.esc,cv=null;
    p.innerHTML='<div class="card"><h2>🎨 Add a design to the Decal Designer</h2>'+
      '<p class="muted">Upload a DECAL KIT picture (JPG/PNG). Customers will see it on <a href="designer.html" target="_blank" style="color:#fff">decalboyz.github.io/designer.html</a> and can change its main color.</p>'+
      '<input type="file" id="kf" accept="image/*" hidden><label for="kf" class="upick" id="kpick"><b>📷 Choose kit picture</b><span class="muted">Tap here</span></label>'+
      '<div id="kform" hidden><canvas id="kcv" style="width:100%;border-radius:10px;margin-top:12px;background:#fff;cursor:crosshair"></canvas>'+
      '<p class="muted" style="margin-top:4px">Tip: tap the picture on the color that customers should be able to change.</p>'+
      '<label>Main color (the part that changes color)</label><div class="pair"><input type="color" id="kcol" style="height:46px;padding:4px"><input id="kcolT" readonly></div>'+
      '<label>Motorcycle</label><select id="km">'+BIKES.map(function(b){return '<option value="'+b[0]+'">'+esc(b[1])+'</option>'}).join('')+'<option value="_new">➕ Other motorcycle…</option></select>'+
      '<div id="knewW" hidden><label>Motorcycle name (brand + model)</label><input id="knew" placeholder="e.g. Yamaha Mio i 125" maxlength="40"></div>'+
      '<label>Version</label><input id="kv" list="kvl" placeholder="e.g. V3" maxlength="20"><datalist id="kvl"></datalist>'+
      '<label>Design name</label><input id="kn" placeholder="e.g. Tribal Flame" maxlength="40">'+
      '<label>Price (₱, free shipping)</label><input id="kp" type="number" inputmode="numeric" placeholder="600">'+
      '<div class="row"><button class="btn-red" id="ksave">Post to Designer</button><button id="kcancel">Cancel</button></div></div></div>'+
      '<h2 style="margin-top:20px">Designs you uploaded</h2><div id="klist"><p class="muted">Loading…</p></div>';
    var $=function(id){return document.getElementById(id)};
    function vers(){var b=BIKES.filter(function(x){return x[0]===$('km').value})[0];$('kvl').innerHTML=(b?b[2].split(','):['Standard']).map(function(v){return '<option value="'+v+'">'}).join('');
      if(b&&!$('kv').value)$('kv').value=b[2].split(',').pop();$('knewW').hidden=$('km').value!=='_new'}
    function setCol(c){$('kcol').value=c;$('kcolT').value=c.toUpperCase()}
    $('km').onchange=function(){$('kv').value='';vers()};
    $('kcol').oninput=function(){setCol(this.value)};
    $('kf').onchange=function(){var f=this.files[0];if(!f)return;
      toCanvas(f,MAXW).then(function(c){cv=c;var k=$('kcv');k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0);
        setCol(mainColor(c));$('kform').hidden=false;$('kpick').hidden=true;vers()}).catch(ctx.fail)};
    $('kcv').onclick=function(e){var r=this.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*this.width/r.width),y=Math.floor((e.clientY-r.top)*this.height/r.height);
      var d=this.getContext('2d').getImageData(x,y,1,1).data;setCol(hx(d[0],d[1],d[2]))};
    $('kcancel').onclick=function(){render(p,ctx)};
    $('ksave').onclick=function(){
      var t=this,m=$('km').value,mn,v=$('kv').value.trim()||'Standard',n=$('kn').value.trim(),pr=parseInt($('kp').value,10)||0,col=$('kcol').value;
      if(m==='_new'){mn=$('knew').value.trim();if(!mn){ctx.toast('Type the motorcycle name',true);return}m=slug(mn)}else mn=BIKES.filter(function(b){return b[0]===m})[0][1];
      if(!n){ctx.toast('Type a design name',true);return}
      var hv=hsv(parseInt(col.substr(1,2),16),parseInt(col.substr(3,2),16),parseInt(col.substr(5,2),16));
      if(hv[1]<0.3){ctx.toast('Pick a strong color (not white, black or grey)',true);return}
      t.disabled=true;t.textContent='Posting…';
      var u=ctx.auth.currentUser,doc={type:'kit',on:true,model:m,modelName:mn,version:v,label:n,name:mn+' '+v+' Decal Kit ('+n+')',
        color:col,hue:hueOf(col),price:pr,img:jpg(cv,MAXB),card:card(cv),by:(u&&u.email)||'',createdAt:new Date().toISOString(),order:Date.now()};
      db.collection('site').doc('kit_'+Date.now().toString(36)).set(doc).then(function(){ctx.toast('Posted! Open the Designer to check it.');render(p,ctx)})
        .catch(function(e){ctx.fail(e);t.disabled=false;t.textContent='Post to Designer'})};
    list(p,ctx);
  }

  function list(p,ctx){
    var db=ctx.db,esc=ctx.esc,el=document.getElementById('klist');
    db.collection('site').where('type','==','kit').get().then(function(q){
      var l=q.docs.map(function(d){var x=d.data();x.id=d.id;return x}).sort(function(a,b){return (b.order||0)-(a.order||0)});
      if(!l.length){el.innerHTML='<div class="card muted">No uploaded designs yet. The shop\'s built-in kits stay on the Designer.</div>';return}
      el.innerHTML='<div class="ugrid">'+l.map(function(k){
        return '<div class="uit"><img src="'+k.card+'" alt=""><div><b>'+esc(k.label)+'</b><br><span class="muted">'+esc(k.modelName)+' · '+esc(k.version)+(k.price?' · ₱'+k.price:'')+'</span><br>'+
          '<span class="pill '+(k.on!==false?'ok':'')+'">'+(k.on!==false?'Showing':'Hidden')+'</span> <span style="display:inline-block;width:14px;height:14px;border-radius:50%;vertical-align:middle;background:'+esc(k.color)+'"></span>'+
          '<div class="row" style="margin-top:6px"><button data-tg="'+k.id+'" data-on="'+(k.on!==false?1:0)+'" style="padding:6px 12px">'+(k.on!==false?'Hide':'Show')+'</button><button data-del="'+k.id+'" style="padding:6px 12px">Delete</button></div></div></div>'}).join('')+'</div>';
      el.onclick=function(e){var b=e.target.closest('button');if(!b)return;var ref;
        if(b.dataset.tg){ref=db.collection('site').doc(b.dataset.tg);b.disabled=true;ref.update({on:b.dataset.on!=='1'}).then(function(){list(p,ctx)}).catch(ctx.fail)}
        if(b.dataset.del){if(b.textContent!=='Sure?'){b.textContent='Sure?';return}b.disabled=true;db.collection('site').doc(b.dataset.del).delete().then(function(){ctx.toast('Deleted');list(p,ctx)}).catch(ctx.fail)}};
    }).catch(function(e){el.innerHTML='';ctx.fail(e)});
  }
  window.DZKits={render:render};
})();
