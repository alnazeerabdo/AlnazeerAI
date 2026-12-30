(function(d){d.classList.add('js');
try{addEventListener('click',function(e){sessionStorage.setItem('vt',e.clientX+'px '+e.clientY+'px')},true);
var tag=function(url){if(!url)return;var p=new URL(url).pathname.replace(/\.html$/,'');
document.querySelectorAll('[data-vt]').forEach(function(el){var a=el.closest('a');if(a&&new URL(a.href).pathname.replace(/\.html$/,'')===p){var r=el.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)el.style.viewTransitionName='cover'}})};
addEventListener('pageswap',function(e){if(e.viewTransition&&e.activation)tag(e.activation.entry.url)});
addEventListener('pagereveal',function(e){if(!e.viewTransition)return;d.style.setProperty('--from',sessionStorage.getItem('vt')||'50% 50%');
if(navigation.activation&&navigation.activation.from)tag(navigation.activation.from.url);
e.viewTransition.finished.then(function(){document.querySelectorAll('[data-vt]').forEach(function(el){el.style.viewTransitionName=''})})});
}catch(x){}})(document.documentElement);
