/* Custom decal orders sent from decal-order.html. Firestore: web_orders (customers create, admins read). */
window.DZOrders=(function(){
  var list=null,stop=null,known=null,pane=null,ctx0=null;
  /* One live listener for the whole admin page: feeds the Orders tab, the count on the tab and the pop-up. */
  function watch(ctx,go){
    if(stop)stop();list=null;known=null;ctx0=ctx;
    stop=ctx.db.collection('web_orders').orderBy('createdAt','desc').limit(60).onSnapshot(function(q){
      list=q.docs.map(function(d){var x=d.data();x.id=d.id;return x});
      var fresh=list.filter(function(x){return x.status!=='done'}),add=fresh.filter(function(x){return !known||!known[x.id]});
      if(add.length)pop(add,go);
      known=known||{};list.forEach(function(x){known[x.id]=1});
      count();if(pane&&pane.isConnected)draw(pane,ctx);
    },function(e){list=false;console.warn('orders',e&&e.code);count();if(pane&&pane.isConnected)draw(pane,ctx)});
  }
  function off(){if(stop)stop();stop=null;list=null;known=null;var d=document.getElementById('newOrder');if(d)d.remove();document.title='Decalboyz Website Admin'}
  function count(){
    var b=document.querySelector('.tabs [data-t=orders]'),n=(list||[]).filter(function(x){return x.status!=='done'}).length;
    if(b){b.hidden=list===false;b.textContent='🧾 Orders'+(n?' ('+n+')':'')}
    document.title=(n?'('+n+') ':'')+'Decalboyz Website Admin';
  }
  function pop(add,go){
    var old=document.getElementById('newOrder'),d=document.createElement('div'),e=ctx0.esc;if(old)old.remove();
    d.id='newOrder';d.setAttribute('role','alertdialog');d.setAttribute('aria-labelledby','noT');
    d.innerHTML='<div class="card"><h2 id="noT">'+(add.length===1?'May bagong order':'May '+add.length+' bagong order')+'</h2>'+add.slice(0,4).map(function(o){return '<p><b>'+e(o.name)+'</b><br><span class="muted">'+e(o.motor||'Tingnan ang picture ng motor')+' · '+e(o.no)+'</span></p>'}).join('')+(add.length>4?'<p class="muted">at '+(add.length-4)+' pa</p>':'')+'<div class="row"><button class="btn-red" data-go>Tingnan ang order</button><button data-x>Mamaya na</button></div></div>';
    document.body.append(d);d.onclick=function(ev){if(ev.target.closest('[data-go]')){d.remove();go()}else if(ev.target===d||ev.target.closest('[data-x]'))d.remove()};
    d.querySelector('[data-go]').focus();if(navigator.vibrate)try{navigator.vibrate(200)}catch(_){}
  }
  function render(p,ctx){pane=p;draw(p,ctx)}
  function draw(p,ctx){
      var db=ctx.db,esc=ctx.esc,l=list;
      if(l===null){p.innerHTML='<p class="muted">Naglo-load…</p>';return}
      if(l===false){p.innerHTML='<div class="card muted">Hindi mabasa ang mga order. Mag-login gamit ang Gmail ng may-ari.</div>';return}
      var open=p.querySelector('details'),was=open&&open.open;
      var fresh=l.filter(function(x){return x.status!=='done'}),done=l.filter(function(x){return x.status==='done'});
      function card(o){
        var d=o.createdAt&&o.createdAt.toDate?o.createdAt.toDate().toLocaleString('en-PH',{dateStyle:'medium',timeStyle:'short'}):'',tel=String(o.phone||'').replace(/[^\d+]/g,'');
        o.text=String(o.text||'').replace(/^COD fee: .*\n?/m,''); /* first orders had a COD fee that the shop does not charge */
        var det=o.text.split('\n').filter(function(t){return /^[^:]+: /.test(t)&&!/^(Sang-ayon|Pangalan|Cellphone)/.test(t)});
        return '<div class="card ord"><span class="pill '+(o.status==='done'?'ok':'')+'">'+(o.status==='done'?'Nakuha na':'Bago')+'</span> <span class="muted">'+esc(o.no)+' · '+esc(d)+'</span>'+
          '<h2 style="margin:8px 0 0">'+esc(o.name)+'</h2><a href="tel:'+esc(tel)+'" style="color:#fff;font-weight:700;font-size:18px">'+esc(o.phone)+'</a>'+
          '<dl>'+det.map(function(t){var i=t.indexOf(': ');return '<dt>'+esc(t.slice(0,i))+'</dt><dd>'+esc(t.slice(i+2))+'</dd>'}).join('')+'</dl>'+
          '<div class="ophs">'+[['bike','Motor'],['peg','Decals na gusto']].map(function(k){var s=String(o[k[0]]||'');return /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(s)?'<figure><a href="'+s+'" download="'+esc(o.no)+'-'+k[0]+'.jpg"><img src="'+s+'" alt="'+k[1]+'"></a><figcaption>'+k[1]+'</figcaption></figure>':''}).join('')+'</div>'+
          '<div class="row"><button class="btn-red" data-a="copy" data-id="'+o.id+'">I-copy para sa Shop System</button>'+
          (o.status==='done'?'<button data-a="new" data-id="'+o.id+'">Ibalik sa Bago</button>':'<button class="btn-green" data-a="done" data-id="'+o.id+'">✓ Nakuha na</button>')+
          '<button data-a="del" data-id="'+o.id+'">Burahin</button></div></div>';
      }
      p.innerHTML='<h2>Mga bagong order ('+fresh.length+')</h2>'+(fresh.map(card).join('')||'<div class="card muted">Wala pang bagong order.</div>')+
        (done.length?'<details'+(was?' open':'')+'><summary style="padding:12px 0;font-weight:700;cursor:pointer">Nakuha na ('+done.length+')</summary>'+done.map(card).join('')+'</details>':'');
      p.onclick=function(e){
        var b=e.target.closest('button[data-a]');if(!b)return;var a=b.dataset.a,ref=db.collection('web_orders').doc(b.dataset.id);
        if(a==='copy'){var o=l.filter(function(x){return x.id===b.dataset.id})[0];navigator.clipboard.writeText(o.text).then(function(){ctx.toast('Na-copy. Sa Shop System, pindutin ang Paste order.')}).catch(ctx.fail);return}
        if(a==='del'&&b.textContent!=='Sigurado?'){b.textContent='Sigurado?';return}
        b.disabled=true;
        (a==='del'?ref.delete():ref.update({status:a})).then(function(){ctx.toast(a==='del'?'Nabura':'Na-save')}).catch(function(x){b.disabled=false;ctx.fail(x)});
      };
  }
  return {render:render,watch:watch,off:off,count:count};
})();
