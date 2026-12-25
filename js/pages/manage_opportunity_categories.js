function openMobileSidebar() {
      document.getElementById('mobile-sidebar').hidden = false;
    }
    function closeMobileSidebar() {
      document.getElementById('mobile-sidebar').hidden = true;
    }
var API=window.CampusHubAPI,U=window.UI,A=window.CampusHubActions=window.CampusHubActions||{};
['openMobileSidebar','closeMobileSidebar','openMobileMenu','closeMobileMenu','openMobileDrawer','closeMobileDrawer'].forEach(function(n){if(typeof window[n]==='function')A[n]=window[n];});
var root=document.getElementById('admin-root'),B='type="button" class="px-gutter-sm py-1 rounded border border-light-border d-border font-label text-label-md"',I='class="w-full p-2 rounded border border-light-border d-border bg-light-surface-card d-bg-card"';
function done(r){if(!r.ok){alert(r.error);return false;}load();return true;}
function admin(start){API.me().then(function(r){if(!r.ok||r.user.role!=='admin')return U.login();start();});}

var rows=[];
root.innerHTML='<form id="add" class="flex gap-2"><input name="name" required placeholder="New category name" '+I+'><button '+B.replace('type="button"','type="submit"')+'>Add</button></form><div id="list" class="flex flex-col gap-2"></div>';
var form=document.getElementById('add');
function load(){API.getCategories().then(function(r){if(!r.ok)return alert(r.error);rows=r.data;document.getElementById('list').innerHTML=rows.map(function(c){return '<div class="flex flex-wrap items-center justify-between gap-2 p-gutter-md rounded-md border border-light-border d-border"><div><strong>'+U.esc(c.name)+'</strong> • '+c.opportunity_count+' published • '+c.status+'</div><div class="flex gap-2">'+
 ['rename:Rename','toggle:'+(c.status==='active'?'Deactivate':'Activate'),'remove:Delete'].map(function(x){var p=x.split(':');return '<button '+B+' data-action="'+p[0]+'" data-args="['+c.id+']">'+p[1]+'</button>';}).join('')+'</div></div>';}).join('');});}
function find(id){return rows.find(function(c){return +c.id===+id;});}
function send(path,method,body){API.request(path,{method:method,body:body}).then(done);}
form.addEventListener('submit',function(e){e.preventDefault();API.request('/categories',{method:'POST',body:{name:form.elements.name.value}}).then(function(r){if(done(r))form.reset();});});
A.rename=function(id){var n=prompt('New name',find(id).name);if(n&&n.trim())send('/categories/'+id,'PUT',{name:n.trim()});};
A.toggle=function(id){send('/categories/'+id,'PUT',{status:find(id).status==='active'?'inactive':'active'});};
A.remove=function(id){if(confirm('Delete "'+find(id).name+'"?'))send('/categories/'+id,'DELETE');};
admin(load);
