(function(){
"use strict";
var player=document.querySelector("[data-listen-player]");
if(!player)return;
var playBtn=player.querySelector("[data-listen-play]"),stopBtn=player.querySelector("[data-listen-stop]"),rateSel=player.querySelector("[data-listen-rate]"),status=player.querySelector("[data-listen-status]"),bar=player.querySelector("[data-listen-bar]"),tip=player.querySelector("[data-listen-tip]"),infoBtn=player.querySelector("[data-listen-info]"),label=player.querySelector("[data-listen-label]"),icon=player.querySelector("[data-listen-icon]"),timeEl=player.querySelector("[data-listen-time]");
var article=document.querySelector("article.article");
function setTip(open){tip.hidden=!open;infoBtn.setAttribute("aria-expanded",open?"true":"false");}
infoBtn.addEventListener("click",function(e){e.stopPropagation();setTip(tip.hidden);});
infoBtn.addEventListener("mouseenter",function(){setTip(true);});
player.addEventListener("mouseleave",function(){setTip(false);});
infoBtn.addEventListener("focus",function(){setTip(true);});
document.addEventListener("click",function(e){if(!player.contains(e.target))setTip(false);});
document.addEventListener("keydown",function(e){if(e.key==="Escape")setTip(false);});
if(!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window)||!article){
  playBtn.disabled=true;stopBtn.disabled=true;rateSel.disabled=true;
  status.textContent="Ascolto non disponibile in questo browser.";
  tip.textContent="Il tuo browser non supporta la lettura vocale. Prova con Chrome, Edge o Safari aggiornati.";label.textContent="Non disponibile";
  return;
}
function clean(t){return (t||"").replace(/\s+/g," ").replace(/km²/g," chilometri quadrati").replace(/m²/g," metri quadrati").replace(/²/g," quadrati").replace(/°C/g," gradi").replace(/%/g," per cento").replace(/–/g,"-").trim();}
var blocks=[];
article.querySelectorAll(":scope > h1, :scope > .standfirst, :scope > .key, :scope > h2, :scope > h3, :scope > p").forEach(function(el){
  if(el.classList.contains("byline")||el.classList.contains("eyebrow"))return;
  var text=clean(el.innerText);
  if(text.length>1)blocks.push({el:el,text:text});
});
var chunks=[];
blocks.forEach(function(b,bi){
  var parts=b.text.match(/[^.!?:;]+[.!?:;]+["»)]?\s*|[^.!?:;]+$/g)||[b.text],buf="";
  parts.forEach(function(p){
    if((buf+p).length>220&&buf){chunks.push({block:bi,text:buf.trim()});buf=p;}
    else buf+=p;
  });
  if(buf.trim())chunks.push({block:bi,text:buf.trim()});
});
var words=blocks.reduce(function(n,b){return n+b.text.split(/\s+/).length;},0);
var idx=0,playing=false,paused=false,rate=parseFloat(rateSel.value)||1,voice=null,gen=0;
function pickVoice(){
  var vs=window.speechSynthesis.getVoices()||[];
  voice=vs.filter(function(v){return /^it([-_]|$)/i.test(v.lang);})[0]||vs.filter(function(v){return /ital/i.test(v.name);})[0]||null;
}
pickVoice();
if(window.speechSynthesis.onvoiceschanged!==undefined)window.speechSynthesis.onvoiceschanged=pickVoice;
function estMin(){return Math.max(1,Math.round(words/(150*rate)));}function est(){return "Circa "+estMin()+" min di ascolto.";}
function render(){
  var blockNo=chunks.length?(chunks[Math.min(idx,chunks.length-1)].block+1):0;
  status.textContent=playing?(paused?"In pausa · paragrafo "+blockNo+" di "+blocks.length:"Sto leggendo · paragrafo "+blockNo+" di "+blocks.length):(idx>0&&idx<chunks.length?"In pausa · paragrafo "+blockNo+" di "+blocks.length:est());
  bar.style.width=(chunks.length?Math.round((idx/chunks.length)*100):0)+"%";
  label.textContent=playing&&!paused?"Pausa":(idx>0&&idx<chunks.length?"Riprendi":"Ascolta");
  icon.setAttribute("d",playing&&!paused?"M7 5h4v14H7zM13 5h4v14h-4z":"M8 5v14l11-7z");
  timeEl.textContent="~"+estMin()+" min";
  playBtn.setAttribute("aria-label",playing&&!paused?"Metti in pausa la lettura":"Avvia o riprendi la lettura dell’articolo");
  stopBtn.disabled=!playing&&idx===0;
  blocks.forEach(function(b,i){b.el.classList.toggle("listening-now",playing&&!paused&&chunks[idx]&&chunks[idx].block===i);});
}
function speak(){
  if(idx>=chunks.length){stopAll();status.textContent="Lettura terminata. "+est();return;}
  var myGen=++gen,u=new SpeechSynthesisUtterance(chunks[idx].text);
  u.lang="it-IT";u.rate=rate;u.pitch=1;if(voice)u.voice=voice;
  u.onend=function(){if(myGen!==gen||!playing||paused)return;idx++;render();speak();};
  u.onerror=function(e){if(myGen!==gen)return;if(e.error==="interrupted"||e.error==="canceled")return;playing=false;paused=false;render();status.textContent="Lettura interrotta: tocca Riprendi per continuare.";};
  render();window.speechSynthesis.speak(u);
}
function start(){pickVoice();playing=true;paused=false;gen++;window.speechSynthesis.cancel();setTimeout(speak,60);}
function pause(){paused=true;gen++;window.speechSynthesis.cancel();render();}
function stopAll(){playing=false;paused=false;idx=0;gen++;window.speechSynthesis.cancel();render();}
playBtn.addEventListener("click",function(){if(playing&&!paused)pause();else start();});
stopBtn.addEventListener("click",stopAll);
rateSel.addEventListener("change",function(){rate=parseFloat(rateSel.value)||1;if(playing&&!paused)start();else render();});
window.addEventListener("pagehide",function(){gen++;window.speechSynthesis.cancel();});
document.addEventListener("visibilitychange",function(){if(document.hidden&&playing&&!paused){/* alcuni browser sospendono la voce in background: lo segnaliamo senza perdere il punto */status.textContent="Se la voce si interrompe in background, riapri la pagina e tocca Riprendi.";}});
render();
})();
