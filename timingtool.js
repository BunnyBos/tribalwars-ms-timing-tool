
(function(){try{
if(window.exxCleanup)window.exxCleanup();
function ms(s){var m=String(s).match(/(\d+):(\d\d):(\d\d)(?:\s*[.:]\s*(\d{3}))?/);return m?(+m[1]*3600+ +m[2]*60+ +m[3])*1000+ +(m[4]||0):null}
var dur=null; $('td').each(function(){if($(this).text().trim()==='Duration:')dur=ms($(this).next().text())});
var btn=$('#troop_confirm_submit');if(!btn.length)btn=$('input,button').filter(function(){return /send attack|send support/i.test(this.value||$(this).text())}).first();
if(dur===null||!btn.length){alert('Tribalwars MS Timing Tool\n\nThis script can only be used on the Attack or Support Confirmation screen.\n\nPlease prepare your command before activating the script.');return}
var original=btn.attr('style');function restore(){if(original===undefined)btn.removeAttr('style');else btn.attr('style',original)}
function server(){var a=$('#serverDate').text().match(/(\d+)[.\/](\d+)[.\/](\d+)/),b=ms($('#serverTime').text());return a&&b!==null?Date.UTC(+a[3],+a[2]-1,+a[1])+b:null}
var start=server();if(start===null)throw Error('Server clock not found');var last=start,local=Date.now(),audio=null,soundOn=true,lastBeep=null;
function unlock(){try{var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return Promise.resolve(false);if(!audio)audio=new AC();return audio.resume().then(function(){return audio&&audio.state==='running'}).catch(function(){return false})}catch(e){return Promise.resolve(false)}}
function beep(){if(!soundOn||!audio||audio.state!=='running')return false;for(var i=0;i<4;i++){var o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.32;o.type='square';o.frequency.value=i%2?2200:1800;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.85,t+.01);g.gain.setValueAtTime(.85,t+.20);g.gain.linearRampToValueAtTime(0,t+.24);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.25)}return true}
var p=$('<div id="exxPanel">').css({background:'#171b22',color:'white',padding:8,maxWidth:450,fontSize:12,margin:'8px 0',border:'1px solid #756344',borderRadius:5,fontFamily:'Arial'}).insertAfter(btn);
window.exxCleanup=function(){restore();p.remove();if(audio){audio.close().catch(function(){});audio=null}};
p.append('<h2 style="color:#d5ae6b;font-size:16px;margin:0 0 6px">Tribalwars MS Timing Tool</h2>');
var top=$('<div>').css({display:'flex',gap:5,flexWrap:'wrap',alignItems:'end'}).appendTo(p);
function field(label,type,value,max,width){
var w=$('<div>').appendTo(top);
$('<div>').text(label).css({color:'#aaa',fontSize:10}).appendTo(w);
return $('<input>').attr({type:type,min:type==='number'?0:undefined,max:max,step:1}).val(value).css({width:width,background:'#292e38',color:'white',border:'1px solid #666',padding:3,textAlign:'center'}).appendTo(w)}
var date=field('DATE','date',new Date(start).toISOString().slice(0,10),undefined,125),hh=field('HH','number',22,23,38),mm=field('MM','number',0,59,38),ss=field('SS','number',0,59,38),mmm=field('MS','number',500,999,50);
p.on('keydown','input',function(e){if(e.key==='Enter')e.preventDefault()});
p.on('click',function(){if(soundOn)unlock()});
var info=$('<div>').css({lineHeight:1.5,margin:'6px 0',padding:5,background:'#222630'}).appendTo(p),track=$('<div>').css({height:18,background:'#333',overflow:'hidden',border:'1px solid #777'}).appendTo(p),bar=$('<div>').css({height:18,width:0,background:'#ff9933'}).appendTo(track),state=$('<h3>').css({textAlign:'center',fontSize:13,margin:'4px 0'}).appendTo(p);
var commands=$('<div>').css({background:'#222630',padding:5}).appendTo(p),heading=$('<h3>').text('DESTINATION COMMANDS').css({color:'#d5ae6b',fontSize:12}).appendTo(commands),status=$('<div>').appendTo(commands),results=$('<div>').css({maxHeight:160,overflowY:'auto'}).appendTo(commands);
function selectTime(n){
var d=new Date(n);
date.val(d.toISOString().slice(0,10));
hh.val(d.getUTCHours());
mm.val(d.getUTCMinutes());
ss.val(d.getUTCSeconds());
mmm.val(d.getUTCMilliseconds())
}
function parseArrival(text,base){
var t=ms(text);
if(t===null)return null;
var day=Math.floor(base/86400000)*86400000;
if(/tomorrow/i.test(text))day+=86400000;
else if(!/today/i.test(text)){
var d=text.match(/(\d{1,2})[.\/](\d{1,2})(?:[.\/](\d{4}))?/);
if(!d)return null;
day=Date.UTC(+(d[3]||new Date(base).getUTCFullYear()),+d[2]-1,+d[1])
}
return day+t
}
var requestId=0;
function loadCommands(){
var rid=++requestId;
results.empty();
status.text('Loading commands...');
var link;
$('td').each(function(){
if($(this).text().trim()==='Destination:')link=$(this).next().find('a[href*="screen=info_village"]').first().attr('href')
});
if(!link){status.text('Destination link not found');return}
$.get(link).done(function(html){
if(rid!==requestId||!document.body.contains(p[0]))return;
var doc=new DOMParser().parseFromString(html,'text/html'),all=[],base=server()||start;
$(doc).find('table').each(function(){
var table=this,category=null,idx=-1;
$(table).find('tr').filter(function(){
return $(this).closest('table')[0]===table
}).each(function(){
var cells=$(this).children('th,td'),headers=cells.map(function(){return $(this).text().trim()}).get(),joined=headers.join(' '),j=headers.findIndex(function(h){return /arrival time/i.test(h)});
if(j>=0&&/own commands|incomings?|outgoings?/i.test(joined)){
idx=j;
category=/own commands/i.test(joined)?'OWN':/outgoing/i.test(joined)?'OUTGOING':'INCOMING';
return
}
if(idx<0||cells.length<=idx)return;
var text=cells.eq(idx).text().trim(),arrival=parseArrival(text,base);
if(arrival!==null)all.push({category:category,label:cells.eq(0).text().trim(),text:text,arrival:arrival,icon:cells.eq(0).find('img').first().attr('src')})
})
});
all.sort(function(a,b){return a.arrival-b.arrival});
all.forEach(function(c){
var row=$('<div>').css({display:'flex',gap:5,alignItems:'center',padding:4,borderBottom:'1px solid #444'}).appendTo(results);
var desc=$('<div>').css({flex:1}).appendTo(row);
$('<div>').text(c.category).css({color:'#d5ae6b',fontSize:10}).appendTo(desc);
if(c.icon){
try{
var u=new URL(c.icon,location.href);
if(/^https?:$/.test(u.protocol))$('<img>').attr('src',u.href).css({width:16,height:16}).appendTo(desc)
}catch(e){}
}
$('<span>').text(c.label||'Command').appendTo(desc);
$('<span>').text(c.text).appendTo(row);
$('<button type="button">').text('Select').on('click',function(e){
e.preventDefault();
selectTime(c.arrival);
results.children().css('background','');
row.css('background','#304b38')
}).appendTo(row)
});
heading.text('DESTINATION COMMANDS ('+all.length+')');
status.text(all.length?'Own / Incoming / Outgoing':'No visible commands found')
}).fail(function(){
if(rid===requestId)status.text('Could not load destination commands')
})
}
var bottom=$('<div>').css({display:'flex',gap:4,flexWrap:'wrap',marginTop:5}).appendTo(p);
function control(label,fn){
return $('<button type="button">').text(label).on('click',function(e){e.preventDefault();fn.call(this)}).appendTo(bottom)
}
control('Refresh',loadCommands);
var soundButton=control('Sound ON',function(){
soundOn=!soundOn;
$(this).text(soundOn?'Sound ON':'Sound OFF');
if(soundOn)unlock()
});
control('Test Sound',function(){
soundOn=true;
soundButton.text('Sound ON');
unlock().then(function(ok){if(ok)beep();else alert('Audio unavailable')})
});
control('Close',window.exxCleanup);
function fmt(n){return new Date(n).toISOString().slice(0,23).replace('T',' ')}
function valid(f,max){return f.val()!==''&&Number.isInteger(+f.val())&&+f.val()>=0&&+f.val()<=max}
function run(){
if(!document.body.contains(p[0]))return;
var current=server();
if(current!==null&&current!==last){
start=current;
local=Date.now();
last=current
}
var now=start+Date.now()-local,day=Date.parse(date.val()+'T00:00:00Z');
if(valid(hh,23)&&valid(mm,59)&&valid(ss,59)&&valid(mmm,999)&&Number.isFinite(day)){
var arrival=day+(+hh.val()*3600+ +mm.val()*60+ +ss.val())*1000+ +mmm.val(),send=arrival-dur,left=send-now,target=send%1000,phase=now%1000,windowSize=target||1000,w=track.width();
if(left>0&&left<=5000&&lastBeep!==send&&beep())lastBeep=send;
if(left>windowSize){
bar.css({width:w*phase/1000,background:'#ff9933'});
restore();
state.text('WAITING...').css('color','#ff9933')
}else if(left>0){
bar.css({width:w*Math.max(0,Math.min(1,1-left/windowSize)),background:'#00b332'});
btn.css({background:'#008c26',color:'white'});
state.text('GET READY - '+Math.ceil(left)+' ms').css('color','#00dd44')
}else if(left>=-300){
bar.css({width:w,background:'#00dd44'});
btn.css({background:'#00c832',color:'white',boxShadow:'0 0 15px lime'});
state.text('SEND NOW!').css('color','#00ff44')
}else{
bar.css({width:w,background:'#cc3333'});
restore();
state.text('TIME PASSED').css('color','#ff5555')
}
info.html('Server: <b>'+fmt(now)+'</b><br>Arrival: <b>'+fmt(arrival)+'</b><br>Send: <b>'+fmt(send)+'</b><br>Duration: '+Math.floor(dur/1000)+'s | Target MS: '+target+'<br>Countdown: <b>'+(left<0?'Time passed':(left/1000).toFixed(3)+'s')+'</b>')
}else{
restore();
bar.css('width',0);
info.text('Enter valid arrival date and time');
state.text('CHECK TIME')
}
requestAnimationFrame(run)
}
unlock();
run();
loadCommands();
}catch(e){alert('Tribalwars MS Timing Tool: '+e.message)}})();

