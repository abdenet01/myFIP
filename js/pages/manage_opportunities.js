    function openMobileSidebar() {
      document.getElementById('mobile-sidebar').removeAttribute('hidden');
    }
    function closeMobileSidebar() {
      document.getElementById('mobile-sidebar').setAttribute('hidden', '');
    }
var API=window.CampusHubAPI,U=window.UI,A=window.CampusHubActions=window.CampusHubActions||{};
['openMobileSidebar','closeMobileSidebar','openMobileMenu','closeMobileMenu','openMobileDrawer','closeMobileDrawer'].forEach(function(n){if(typeof window[n]==='function')A[n]=window[n];});
var root=document.getElementById('admin-root'),B='type="button" class="px-gutter-sm py-1 rounded border border-light-border d-border font-label text-label-md"',I='class="w-full p-2 rounded border border-light-border d-border bg-light-surface-card d-bg-card"';
function done(r){if(!r.ok){alert(r.error);return false;}load();return true;}
function admin(start){API.me().then(function(r){if(!r.ok||r.user.role!=='admin')return U.login();start();});}

var rows=[],cats=[],editing=null;
root.innerHTML='<a href="campushub_create_new_opportunity.html">+ Add Opportunity</a><form id="edit" hidden class="flex flex-col gap-2"></form><div id="list" class="flex flex-col gap-2"></div>';
var form=document.getElementById('edit'),list=document.getElementById('list');
function load(){API.getOpportunities({all:'true',limit:50,sort:'newest'}).then(function(r){if(!r.ok)return alert(r.error);rows=r.data;
 list.innerHTML=rows.map(function(o){return '<div class="flex flex-wrap items-center justify-between gap-2 p-gutter-md rounded-md border border-light-border d-border"><div><strong>'+U.esc(o.title)+'</strong><br>'+U.esc(o.organization)+' • '+U.esc(o.category_name)+' • '+U.day(o.deadline)+' • '+o.status+'</div><div class="flex gap-2">'+
 '<button '+B+' data-action="edit" data-args="['+o.id+']">Edit</button><button '+B+' data-action="toggle" data-args="['+o.id+']">'+(o.status==='published'?'Unpublish':'Publish')+'</button><button '+B+' data-action="remove" data-args="['+o.id+']">Delete</button></div></div>';}).join('')||'No opportunities yet.';});}
function find(id){return rows.find(function(o){return +o.id===+id;});}
function field(k,label,v,type){return '<label>'+label+'<input '+I+' name="'+k+'" type="'+(type||'text')+'" value="'+U.esc(v)+'"'+(k==='stipend'?'':' required')+'></label>';}
A.edit=function(id){var o=find(id);editing=id;form.innerHTML=field('title','Title',o.title)+field('organization','Organization',o.organization)+
 '<label>Category<select name="category_id" '+I+'>'+cats.map(function(c){return '<option value="'+c.id+'"'+(+c.id===+o.category_id?' selected':'')+'>'+U.esc(c.name)+'</option>';}).join('')+'</select></label>'+
 field('location','Location',o.location)+field('deadline','Deadline',o.deadline,'date')+field('stipend','Stipend',o.stipend)+field('apply_url','Apply URL',o.apply_url,'url')+
 '<label>Description<textarea name="description" required '+I+'>'+U.esc(o.description)+'</textarea></label><label>Eligibility<textarea name="eligibility" '+I+'>'+U.esc(o.eligibility)+'</textarea></label>'+
 '<div class="flex gap-2"><button '+B.replace('type="button"','type="submit"')+'>Save changes</button><button '+B+' data-action="cancel">Cancel</button></div>';form.hidden=false;form.scrollIntoView();};
A.cancel=function(){form.hidden=true;};
form.addEventListener('submit',function(e){e.preventDefault();API.updateOpportunity(editing,Object.fromEntries(new FormData(form))).then(function(r){if(done(r))form.hidden=true;});});
A.toggle=function(id){API.updateOpportunity(id,{status:find(id).status==='published'?'draft':'published'}).then(done);};
A.remove=function(id){if(confirm('Delete "'+find(id).title+'"? Saved items and applications for it are deleted too.'))API.deleteOpportunity(id).then(done);};
admin(function(){API.getCategories().then(function(r){cats=r.data||[];load();});});
