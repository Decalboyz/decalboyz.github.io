// Content uploads + Staff access for the website admin (admin.html).
// Staff upload wrap photos/videos to a "Decalboyz Content Uploads" folder in
// their own Google Drive (app-created, scope drive.file), shared with the
// owner's Gmail. Claude's daily 5 AM content task reads that folder.
// Videos are made smaller in the browser so each file is under ~9.5 MB
// (the limit Claude can download).
(function(){
  var FOLDER = 'Decalboyz Content Uploads';
  var MAXB = 9.5 * 1024 * 1024;
  var API = 'https://www.googleapis.com/drive/v3/';
  var UP = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name';
  var SCOPE = 'https://www.googleapis.com/auth/drive.file';
  var NAMES = ['April Mary','Ryan'];

  function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch(_){return null}}
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(_){return null}}
  function fmt(n){return n>1048576?(n/1048576).toFixed(1)+' MB':Math.round(n/1024)+' KB'}
  function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
  function slug(s){return String(s||'').normalize('NFKD').replace(/[^\w\s-]/g,'').trim().replace(/\s+/g,'-').slice(0,40)}

  // ---- Google Drive token (from the Google sign-in, scope drive.file) ----
  function saveTok(cred){ if(cred&&cred.accessToken){ss('dz_gt',cred.accessToken);ss('dz_gt_exp',String(Date.now()+50*60*1000));} }
  function getTok(ctx){
    var t=ss('dz_gt'),e=+ss('dz_gt_exp')||0;
    if(t&&e>Date.now())return Promise.resolve(t);
    var p=new firebase.auth.GoogleAuthProvider();p.addScope(SCOPE);
    var u=ctx.auth.currentUser;p.setCustomParameters({login_hint:u&&u.email||''});
    return u.reauthenticateWithPopup(p).then(function(r){saveTok(r.credential);return r.credential.accessToken});
  }
  function g(tok,url,opt){
    opt=opt||{};opt.headers=Object.assign({Authorization:'Bearer '+tok},opt.headers||{});
    return fetch(url,opt).then(function(r){
      if(r.status===401){ss('dz_gt','');throw new Error('Google Drive login expired. Tap Upload again.')}
      if(!r.ok)return r.text().then(function(t){var m='';try{m=JSON.parse(t).error.message}catch(_){m=t.slice(0,160)}throw new Error('Drive: '+m)});
      return r.status===204?null:r.json();
    });
  }
  function folder(ctx,tok){
    var cached=ls('dz_folder_'+ctx.auth.currentUser.uid);
    var q="name='"+FOLDER+"' and mimeType='application/vnd.google-apps.folder' and trashed=false";
    return g(tok,API+'files?fields=files(id,name)&q='+encodeURIComponent(q)).then(function(r){
      if(r.files&&r.files.length)return r.files[0].id;
      return g(tok,API+'files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:FOLDER,mimeType:'application/vnd.google-apps.folder',description:'Photos and videos for Decalboyz daily Facebook content. Uploaded from decalboyz.github.io/admin.html'})}).then(function(f){return f.id});
    }).then(function(id){
      ls('dz_folder_'+ctx.auth.currentUser.uid,id);
      if(ls('dz_shared_'+id))return id;
      // share with the owner Gmail(s) listed in web_cfg/main.shareWith
      return ctx.db.collection('web_cfg').doc('main').get().then(function(s){
        var to=(s.exists&&s.data().shareWith)||[],me=ctx.auth.currentUser.email.toLowerCase();
        to=to.filter(function(x){return x&&x.toLowerCase()!==me});
        return Promise.all(to.map(function(em){return g(tok,API+'files/'+id+'/permissions?sendNotificationEmail=false',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'user',role:'writer',emailAddress:em})})}))
          .then(function(){if(to.length||!s.exists)ls('dz_shared_'+id,'1');return id});
      }).catch(function(e){console.warn('share',e);return id});
    });
  }
  function upload(tok,blob,meta,onp){
    return new Promise(function(ok,bad){
      var b='dzb'+Math.random().toString(36).slice(2);
      var body=new Blob(['--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+b+'\r\nContent-Type: '+(blob.type||'application/octet-stream')+'\r\n\r\n',blob,'\r\n--'+b+'--'],{type:'multipart/related; boundary='+b});
      var x=new XMLHttpRequest();x.open('POST',UP);x.setRequestHeader('Authorization','Bearer '+tok);
      x.upload.onprogress=function(e){if(e.lengthComputable)onp(e.loaded/e.total)};
      x.onload=function(){if(x.status>=200&&x.status<300)ok(JSON.parse(x.responseText));else{if(x.status===401)ss('dz_gt','');var m='';try{m=JSON.parse(x.responseText).error.message}catch(_){m='HTTP '+x.status}bad(new Error('Drive: '+m))}};
      x.onerror=function(){bad(new Error('No internet connection?'))};
      x.send(body);
    });
  }

  // ---- make files smaller ----
  function shrinkPhoto(f){
    return new Promise(function(ok){
      var img=new Image(),u=URL.createObjectURL(f);
      img.onload=function(){
        var k=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight));
        if(k===1&&f.type==='image/jpeg'&&f.size<MAXB){ok(f);return}
        var c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        c.toBlob(function(b){ok(b?new File([b],f.name.replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'}):f)},'image/jpeg',.9);
      };
      img.onerror=function(){ok(f)};img.src=u;
    });
  }
  function shrinkVideo(f,onp){
    return new Promise(function(ok,bad){
      if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return bad(new Error('This phone cannot make videos smaller. Trim the clip to 5–8 seconds and try again.'));
      var v=document.createElement('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
      v.style.cssText='position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none';
      document.body.appendChild(v);v.src=URL.createObjectURL(f);
      function done(err,file){v.pause();v.remove();err?bad(err):ok(file)}
      v.onerror=function(){done(new Error('Cannot read this video on this phone.'))};
      v.onloadedmetadata=function(){
        var dur=v.duration||0;
        if(dur>60)return done(new Error('Video is '+Math.round(dur)+' s. Please trim it to 60 seconds or less (shorter is better).'));
        var k=Math.min(1,1280/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');
        c.width=Math.round(v.videoWidth*k/2)*2;c.height=Math.round(v.videoHeight*k/2)*2;
        var cx=c.getContext('2d'),st=c.captureStream(30);
        var types=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'];
        var mt=types.filter(function(t){return MediaRecorder.isTypeSupported(t)})[0]||'';
        var br=Math.max(8e5,Math.min(4e6,Math.floor(MAXB*8*.85/Math.max(dur,1))));
        var rec;try{rec=new MediaRecorder(st,mt?{mimeType:mt,videoBitsPerSecond:br}:{videoBitsPerSecond:br})}catch(e){return done(e)}
        var parts=[];rec.ondataavailable=function(e){if(e.data&&e.data.size)parts.push(e.data)};
        rec.onstop=function(){var type=(rec.mimeType||mt||'video/webm').split(';')[0];done(null,new File(parts,f.name.replace(/\.\w+$/,'')+(type.indexOf('mp4')>=0?'.mp4':'.webm'),{type:type}))};
        var raf;function draw(){cx.drawImage(v,0,0,c.width,c.height);onp(Math.min(.99,v.currentTime/dur));if(!v.ended)raf=requestAnimationFrame(draw)}
        v.onended=function(){cancelAnimationFrame(raf);setTimeout(function(){rec.stop()},150)};
        rec.start(1000);
        v.play().then(draw).catch(function(){done(new Error('Could not play the video. Tap Upload again.'))});
      };
    });
  }

  // ---- zip files: opened in the browser, photos/videos inside are uploaded one by one ----
  var MIME={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic',heif:'image/heif',gif:'image/gif',mp4:'video/mp4',mov:'video/quicktime',m4v:'video/mp4',webm:'video/webm','3gp':'video/3gpp',avi:'video/x-msvideo',mkv:'video/x-matroska'};
  function isZip(f){return /\.zip$/i.test(f.name)||/zip/.test(f.type)}
  var jszip=null;
  function loadZip(){return jszip||(jszip=new Promise(function(ok,bad){if(window.JSZip)return ok(window.JSZip);var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';s.onload=function(){ok(window.JSZip)};s.onerror=function(){jszip=null;bad(new Error('No internet connection?'))};document.head.appendChild(s)}))}
  function unzip(f){
    return loadZip().then(function(Z){return Z.loadAsync(f)}).then(function(z){
      var ents=[];z.forEach(function(path,e){var base=path.split('/').pop(),ext=(base.split('.').pop()||'').toLowerCase();if(!e.dir&&base[0]!=='.'&&path.indexOf('__MACOSX')<0&&MIME[ext])ents.push([e,base,MIME[ext]])});
      return Promise.all(ents.map(function(x){return x[0].async('blob').then(function(b){return new File([b],x[1],{type:x[2]})})}));
    });
  }

  // ---- Content uploads tab ----
  function render(p,ctx){
    var esc=ctx.esc,picked=[],stage='after';
    var saved=ls('dz_who')||'';
    p.innerHTML='<div class="card"><h2>Upload wrap photos &amp; videos</h2>'+
      '<p class="muted">Every morning Claude picks from these to make the Facebook video and picture.</p>'+
      '<label for="uWho">Your name</label><input id="uWho" list="uNames" value="'+esc(saved||NAMES[0])+'"><datalist id="uNames">'+NAMES.map(function(n){return '<option value="'+esc(n)+'">'}).join('')+'</datalist>'+
      '<label class="upick" for="uFiles"><b>+ Add photos / videos</b><span class="muted">Tap to choose from your gallery or files. You can pick many at once. A .zip file also works (it is opened on your phone).</span></label>'+
      '<input id="uFiles" type="file" accept="image/*,video/*,.zip,application/zip,application/x-zip-compressed" multiple hidden>'+
      '<div id="uQ"></div>'+
      '<label>What does it show?</label><div class="row" id="uStage" style="margin-top:0">'+
        [['before','Before'],['progress','In progress'],['after','After / finished']].map(function(s){return '<button type="button" data-v="'+s[0]+'" class="'+(s[0]===stage?'on':'')+'">'+s[1]+'</button>'}).join('')+'</div>'+
      '<label for="uVeh">Vehicle (optional)</label><input id="uVeh" placeholder="e.g. Honda Click 125i, matte black full wrap">'+
      '<label for="uNote">Note for Claude (optional)</label><textarea id="uNote" placeholder="e.g. nice reveal at the end, customer okay to post"></textarea>'+
      '<button class="btn-red" id="uGo" style="width:100%;padding:14px;margin-top:14px" disabled>Upload</button><p id="uMsg" class="muted" style="margin-top:8px"></p></div>'+
      '<details class="card"><summary><b>Tips for good content</b></summary><ul class="muted" style="margin:8px 0 0 18px">'+
        '<li>Hold the phone upright (vertical) and steady.</li>'+
        '<li>Videos: 5 to 30 seconds each. Peeling, squeegee, heat gun, slow pan, the final reveal.</li>'+
        '<li>Take a BEFORE shot, then the same angle AFTER.</li>'+
        '<li>Avoid customer faces and readable plate numbers.</li>'+
        '<li>Big videos are made smaller on your phone first. This takes as long as the clip plays, so keep this page open.</li></ul></details>'+
      '<div class="card"><h2>Or send a Google Drive link</h2><p class="muted">Photos or videos already in Google Drive? Paste the link of the folder or file. In Drive, tap Share and set it to “Anyone with the link”, or share it with Ryan.</p>'+
      '<label for="uLink">Google Drive link</label><input id="uLink" type="url" inputmode="url" autocapitalize="off" placeholder="https://drive.google.com/drive/folders/...">'+
      '<label for="uLinkNote">Note (optional)</label><input id="uLinkNote" placeholder="e.g. Aerox matte black, before and after">'+
      '<button class="btn-red" id="uLinkGo" style="width:100%;padding:14px;margin-top:14px">Send link</button><p id="uLinkMsg" class="muted" style="margin-top:8px"></p></div>'+
      '<h2>Your recent uploads</h2><div id="uList" class="ugrid"><p class="muted">Tap “Show my uploads” to load them.</p></div><div class="row"><button id="uLoad">Show my uploads</button></div>';
    var $=function(id){return document.getElementById(id)};
    $('uStage').onclick=function(e){var b=e.target.closest('button');if(!b)return;stage=b.dataset.v;[].forEach.call($('uStage').children,function(x){x.classList.toggle('on',x===b)})};
    $('uFiles').onchange=function(e){
      var raw=[].slice.call(e.target.files);
      if(!raw.some(isZip)){show(raw);return}
      $('uQ').innerHTML='<p class="muted">Opening zip…</p>';$('uGo').disabled=true;
      Promise.all(raw.map(function(f){return isZip(f)?unzip(f):[f]})).then(function(l){show([].concat.apply([],l))})
        .catch(function(err){$('uQ').innerHTML='';$('uMsg').textContent='Could not open the zip: '+(err.message||err)});
    };
    function show(list){
      picked=list.filter(function(f){return /^(image|video)\//.test(f.type)});
      if(list.length&&!picked.length){$('uQ').innerHTML='';$('uMsg').textContent='No photos or videos found.';$('uGo').disabled=true;return}
      $('uQ').innerHTML=picked.map(function(f,i){var u=URL.createObjectURL(f),isV=/^video/.test(f.type);
        return '<div class="uq" id="uq'+i+'">'+(isV?'<video src="'+u+'#t=0.3" muted playsinline preload="metadata"></video>':'<img src="'+u+'" alt="">')+
          '<div><div>'+esc(f.name)+' · '+fmt(f.size)+(isV&&f.size>MAXB?' · will be made smaller':'')+'</div><div class="ubar"><i></i></div><div class="muted ust"></div></div></div>'}).join('');
      $('uGo').disabled=!picked.length;$('uMsg').textContent=picked.length<list.length?(list.length-picked.length)+' file(s) skipped (not a photo or video).':'';
    }
    $('uLinkGo').onclick=function(){
      var url=$('uLink').value.trim(),by=$('uWho').value.trim()||'Staff',btn=this;
      if(!/^https:\/\/(drive|docs)\.google\.com\//.test(url)){$('uLinkMsg').textContent='Please paste a Google Drive link (starts with https://drive.google.com/).';return}
      btn.disabled=true;$('uLinkMsg').textContent='Saving…';var t=new Date();
      getTok(ctx).then(function(tok){return folder(ctx,tok).then(function(fid){
        var meta={kind:'drive-link',url:url,note:$('uLinkNote').value.trim(),by:by,uploaded:t.toISOString()};
        var blob=new Blob([JSON.stringify(meta,null,1)],{type:'application/json'});
        return upload(tok,blob,{name:today()+'_link_'+slug(by)+'_'+('0'+t.getHours()).slice(-2)+('0'+t.getMinutes()).slice(-2)+('0'+t.getSeconds()).slice(-2)+'.json',parents:[fid],description:JSON.stringify(meta)},function(){});
      })}).then(function(){$('uLinkMsg').textContent='Link sent. Salamat!';$('uLink').value='';$('uLinkNote').value='';ctx.toast('Link sent!')})
        .catch(function(e){$('uLinkMsg').textContent='Not sent: '+(e.message||e)}).then(function(){btn.disabled=false});
    };
    function setQ(i,pct,t){var q=$('uq'+i);if(!q)return;q.querySelector('.ubar i').style.width=Math.round(pct*100)+'%';if(t!=null)q.querySelector('.ust').textContent=t}
    $('uGo').onclick=function(){
      var by=$('uWho').value.trim();if(!by){ctx.toast('Type your name first',true);return}
      ls('dz_who',by);var btn=this;btn.disabled=true;$('uMsg').textContent='Connecting to Google Drive…';
      var tok,fid,ok=0,bad=0,veh=$('uVeh').value.trim(),note=$('uNote').value.trim(),d=today();
      getTok(ctx).then(function(t){tok=t;return folder(ctx,tok)}).then(function(id){fid=id;$('uMsg').textContent='';
        return picked.reduce(function(chain,f,i){return chain.then(function(){
          var isV=/^video/.test(f.type);
          var prep=isV?(f.size>MAXB?(setQ(i,0,'Making it smaller… keep this page open'),shrinkVideo(f,function(x){setQ(i,x*.7)})):Promise.resolve(f)):(setQ(i,.05,'Preparing…'),shrinkPhoto(f));
          return prep.then(function(ff){
            if(ff.size>10*1024*1024)throw new Error('Still too big ('+fmt(ff.size)+'). Trim the clip shorter and try again.');
            var ext=(ff.name.match(/\.\w+$/)||[isV?'.mp4':'.jpg'])[0].toLowerCase();
            var t=new Date(),hh=('0'+t.getHours()).slice(-2)+('0'+t.getMinutes()).slice(-2)+('0'+t.getSeconds()).slice(-2);
            var name=[d,stage,slug(by),slug(veh)].filter(Boolean).join('_')+'_'+hh+'-'+(i+1)+ext;
            setQ(i,.72,'Uploading…');
            return upload(tok,ff,{name:name,parents:[fid],description:JSON.stringify({stage:stage,vehicle:veh,note:note,by:by,kind:isV?'video':'photo',uploaded:t.toISOString()})},function(x){setQ(i,.72+x*.28)});
          }).then(function(){ok++;setQ(i,1,'Uploaded ✓')},function(e){bad++;setQ(i,0,'Not uploaded: '+(e.message||e))});
        })},Promise.resolve());
      }).then(function(){
        $('uMsg').textContent=ok+' uploaded'+(bad?', '+bad+' not uploaded (see above)':'')+'. Salamat!';
        if(ok){ctx.toast(ok+' uploaded!');$('uNote').value='';$('uFiles').value='';picked=[];}
        btn.disabled=!picked.length;
      }).catch(function(e){btn.disabled=false;$('uMsg').textContent='Not uploaded: '+(e.message||e.code||e);});
    };
    var armed=null;
    function list(){
      var L=$('uList');L.innerHTML='<p class="muted">Loading…</p>';
      getTok(ctx).then(function(t){return folder(ctx,t).then(function(id){
        return g(t,API+'files?pageSize=40&orderBy=createdTime%20desc&fields=files(id,name,mimeType,createdTime,thumbnailLink,size,description)&q='+encodeURIComponent("'"+id+"' in parents and trashed=false"));
      }).then(function(r){
        var f=r.files||[];
        L.innerHTML=f.length?f.map(function(x){var m={};try{m=JSON.parse(x.description||'{}')}catch(_){}
          var dt=new Date(x.createdTime);
          return '<div class="uit">'+(x.thumbnailLink&&/^https:\/\//.test(x.thumbnailLink)?'<img src="'+esc(x.thumbnailLink)+'" alt="" referrerpolicy="no-referrer">':'<div class="uph">'+(/^video/.test(x.mimeType)?'Video':'Photo')+'</div>')+
            '<div><span class="pill">'+esc({before:'Before',progress:'In progress',after:'After'}[m.stage]||'')+'</span> '+(/^video/.test(x.mimeType)?'🎬':'')+'<br><span class="muted">'+esc(dt.toLocaleDateString('en-PH',{month:'short',day:'numeric'})+' '+dt.toLocaleTimeString('en-PH',{hour:'numeric',minute:'2-digit'}))+(m.vehicle?' · '+esc(m.vehicle):'')+'</span><br><button data-del="'+esc(x.id)+'" style="padding:4px 12px;font-size:12px;margin-top:4px">Delete</button></div></div>'}).join(''):'<p class="muted">No uploads yet.</p>';
        L.onclick=function(e){var b=e.target.closest('button[data-del]');if(!b)return;
          if(armed!==b){armed=b;b.textContent='Tap again to delete';return}
          b.disabled=true;g(t,API+'files/'+b.dataset.del,{method:'DELETE'}).then(function(){ctx.toast('Deleted');list()}).catch(function(e){ctx.toast(e.message,true)})};
      })}).catch(function(e){L.innerHTML='<p class="muted">Could not load: '+esc(e.message||e)+'</p>'});
    }
    $('uLoad').onclick=list;
  }

  // ---- Staff access tab (owner / admins) ----
  function staff(p,ctx){
    var esc=ctx.esc,db=ctx.db,me=ctx.auth.currentUser.email.toLowerCase();
    // remember the owner/admin Gmail so staff upload folders get shared to it
    db.collection('web_cfg').doc('main').set({shareWith:firebase.firestore.FieldValue.arrayUnion(me)},{merge:true}).catch(function(){});
    db.collection('members').get().then(function(q){
      var l=q.docs.map(function(d){var x=d.data();x.id=d.id;return x}).filter(function(x){return x.role==='web'});
      p.innerHTML='<div class="card"><h2>Website staff</h2><p class="muted">These Gmail accounts can log in here to upload photos/videos and manage the website (reviews, prices, hours, before/after). They cannot see payroll, sales or expenses.</p>'+
        '<label for="sName">Name</label><input id="sName" placeholder="April Mary">'+
        '<label for="sMail">Gmail</label><input id="sMail" type="email" inputmode="email" autocapitalize="off" placeholder="name@gmail.com">'+
        '<div class="row"><button class="btn-red" id="sAdd">+ Add staff</button></div></div>'+
        (l.length?l.map(function(x){return '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><b>'+esc(x.name||'')+'</b><br><span class="muted">'+esc(x.id)+'</span></div><button data-rm="'+esc(x.id)+'">Remove</button></div>'}).join(''):'<div class="card muted">No website staff yet.</div>');
      document.getElementById('sAdd').onclick=function(){
        var em=document.getElementById('sMail').value.trim().toLowerCase(),nm=document.getElementById('sName').value.trim();
        if(!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(em)){ctx.toast('Type a valid Gmail',true);return}
        db.collection('members').doc(em).set({role:'web',name:nm,added:new Date().toISOString()}).then(function(){ctx.toast('Added. '+em+' can log in now.');staff(p,ctx)}).catch(ctx.fail);
      };
      p.onclick=function(e){var b=e.target.closest('button[data-rm]');if(!b)return;
        if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='Tap again to remove';return}
        db.collection('members').doc(b.dataset.rm).delete().then(function(){ctx.toast('Removed');staff(p,ctx)}).catch(ctx.fail)};
    }).catch(function(e){p.innerHTML='<div class="card muted">Only the owner can manage staff here.</div>'});
  }

  window.DZUploads={render:render,staff:staff,saveTok:saveTok,SCOPE:SCOPE};
})();
