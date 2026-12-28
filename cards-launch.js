/* Cards launch and companion. Independent from the existing course state. */
(function(){
"use strict";
const $=id=>document.getElementById(id),stage=$("cl-stage"),sign=$("cl-sign"),menu=$("cl-menu"),trail=$("cl-trail"),cards=[...stage.querySelectorAll(".cl-card")],buttons=[...menu.querySelectorAll("[data-destination]")],course=$("cl-course");
if(!stage||!sign||!menu)return;
const colors=["lime","pink","violet"],palette={lime:"#d7f56b",pink:"#eea8c4",violet:"#a997ec"},reduced=matchMedia("(prefers-reduced-motion: reduce)");
const actions=["smile","phone","smoke","beer","sleep"],ACT_INTERVAL=20100,ACT_DURATION=8000;
let hooks={},front=0,phase="idle",idleTimer=null,morphTimers=[],ready=false,failed=false,hasProgress=false,actionBag=[],lastAction=null,actionTimer=null,actionEnd=null;
function later(fn,ms){morphTimers.push(setTimeout(fn,ms))}
function clearMorph(){morphTimers.forEach(clearTimeout);morphTimers=[]}
function stopIdle(){clearInterval(idleTimer);idleTimer=null}
function frontCard(index){front=index;cards.forEach((c,i)=>{c.dataset.pos=i===front?"front":i===(front+1)%3?"right":"left"});stage.dataset.color=colors[front]}
function startIdle(){stopIdle();idleTimer=setInterval(()=>{if(phase==="idle"&&!document.hidden)frontCard((front+1)%3)},2700)}
function setMenu(on){stage.classList.toggle("cl-open",on);menu.inert=!on;menu.setAttribute("aria-hidden",String(!on));sign.setAttribute("aria-expanded",String(on))}
function setInert(on){for(const id of ["home","wrap","cards-about"]){const el=$(id);if(el)el.inert=on}}
function layout(){
 const app=$("app"),home=$("home"),about=$("cards-about"),wrap=$("wrap");
 let rect;
 if(wrap&&!wrap.hidden&&app)rect=app.getBoundingClientRect();
 else if(about&&!about.hidden)rect=about.querySelector(".ca-shell")?.getBoundingClientRect();
 else if(home&&!home.hidden)rect=home.querySelector(".brandbar")?.getBoundingClientRect();
 const mobile=innerWidth<=680,x=Math.min(innerWidth-36,Math.max(40,(rect?.right||innerWidth)-(mobile?36:45))),y=Math.max(mobile?30:38,(rect?.top||0)+(mobile?30:32));
 stage.style.setProperty("--cl-corner-x",x+"px");
 stage.style.setProperty("--cl-corner-y",y+"px");
}
function stopActions(){clearTimeout(actionTimer);clearTimeout(actionEnd);actionTimer=null;actionEnd=null;stage.dataset.action="idle"}
function shuffled(a){const v=a.slice();for(let i=v.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[v[i],v[j]]=[v[j],v[i]]}return v}
function scheduleAction(){clearTimeout(actionTimer);actionTimer=setTimeout(()=>{if(phase!=="companion")return;if(document.hidden||document.querySelector("dialog[open]")){scheduleAction();return}nextAction()},ACT_INTERVAL)}
function nextAction(){if(phase!=="companion")return;clearTimeout(actionEnd);if(!actionBag.length){actionBag=shuffled(actions);if(actionBag[0]===lastAction)[actionBag[0],actionBag[1]]=[actionBag[1],actionBag[0]]}lastAction=actionBag.shift();stage.dataset.action=lastAction;actionEnd=setTimeout(()=>{if(phase==="companion")stage.dataset.action="idle"},ACT_DURATION);scheduleAction()}
function startActions(){stopActions();actionBag=[];lastAction=null;scheduleAction()}
// The home-screen tip is independent from study progress and never overlays lessons.
const tip=$("cl-install-hint"),tipSteps=$("cl-install-steps"),tipClose=$("cl-install-close"),tipKey="cards-install-hint-dismissed-v1";
const ua=navigator.userAgent||"",isIOS=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),isAndroid=/Android/i.test(ua);
const installed=()=>navigator.standalone===true||["standalone","fullscreen","minimal-ui"].some(mode=>matchMedia("(display-mode: "+mode+")").matches);
let tipDismissed=false,tipTimer;
try{tipDismissed=localStorage.getItem(tipKey)==="1"}catch{}
function hideInstallHint(){clearTimeout(tipTimer);tip.hidden=true}
function showInstallHint(){
 hideInstallHint();
 if(tipDismissed||installed()||!(isIOS||isAndroid)||phase!=="idle")return;
 tipSteps.textContent=isIOS?"В Safari: «Поделиться» ↑ → «На экран Домой» → «Добавить».":"В Chrome: меню ⋮ → «Добавить на главный экран» (или «Установить приложение»).";
 tipTimer=setTimeout(()=>{if(phase==="idle"&&!tipDismissed&&!installed())tip.hidden=false},350);
}
tipClose.addEventListener("click",()=>{tipDismissed=true;try{localStorage.setItem(tipKey,"1")}catch{}hideInstallHint()});
function reset(advance=false){clearMorph();stopIdle();stopActions();trail.replaceChildren();phase="idle";document.body.classList.remove("cards-companion");stage.classList.remove("cl-turning","cl-buddy-visible","cl-focus-view");setMenu(false);setInert(true);sign.disabled=false;sign.setAttribute("aria-label","Открыть меню");frontCard(advance?(front+1)%3:front);startIdle();showInstallHint()}
function makeBubbles(color){trail.replaceChildren();if(reduced.matches)return;const n=20,shades=[palette[color],"#f7e9fb","#eea8c4","#a997ec","#d7f56b"];for(let i=0;i<n;i++){const t=i/(n-1),angle=-Math.PI/2+2*Math.PI*t,r=55.5*(1-.64*t),direction=angle+.34,b=document.createElement("i");b.className="cl-bubble";b.style.setProperty("--x",Math.cos(angle)*r+"px");b.style.setProperty("--y",Math.sin(angle)*r+"px");b.style.setProperty("--dx",Math.cos(direction)*(15+i%4*4)+"px");b.style.setProperty("--dy",(Math.sin(direction)*17-15)+"px");b.style.setProperty("--size",(4+(i*7)%11)+"px");b.style.setProperty("--delay",Math.round(t*900)+"ms");b.style.setProperty("--bubble",shades[i%5]);trail.append(b)}}
function morph(){
 if(phase!=="idle")return;phase="turning";hideInstallHint();stopIdle();const color=colors[front];stage.dataset.color=color;sign.disabled=true;sign.setAttribute("aria-label","Колода превращается в Кардика");stage.classList.add("cl-turning");makeBubbles(color);
 later(()=>{if(phase!=="turning")return;stage.classList.remove("cl-turning");stage.classList.add("cl-buddy-visible");phase="revealing";later(()=>{if(phase!=="revealing")return;phase="menu";setMenu(true);sign.disabled=false;sign.setAttribute("aria-label","Вернуться к колоде");updateButtons();if(ready)course.focus({preventScroll:true})},reduced.matches?0:340)},reduced.matches?0:1000);
 later(()=>trail.replaceChildren(),reduced.matches?0:1720)
}
function updateButtons(){course.textContent=failed?"Повторить загрузку":hasProgress?"Продолжить обучение":"Начать обучение";buttons.forEach(b=>b.disabled=!ready&&!(failed&&b===course))}
function companion(){
 hideInstallHint();clearMorph();stopIdle();trail.replaceChildren();phase="companion";setMenu(false);setInert(false);document.body.classList.add("cards-companion");
 // Keep the existing sign in the DOM, transitioning its position/size rather than swapping the avatar.
 stage.classList.remove("cl-turning");stage.classList.add("cl-buddy-visible","cl-focus-view");sign.disabled=false;sign.setAttribute("aria-label","Поддержать проект");layout();startActions()
}
function showMenu(){hideInstallHint();clearMorph();stopActions();stopIdle();phase="menu";document.body.classList.remove("cards-companion");stage.classList.remove("cl-turning","cl-focus-view");stage.classList.add("cl-buddy-visible");setInert(true);setMenu(true);sign.disabled=false;sign.setAttribute("aria-label","Вернуться к колоде");updateButtons();if(ready)course.focus({preventScroll:true})}
sign.onclick=()=>{if(phase==="idle")morph();else if(phase==="menu")reset(true);else if(phase==="companion")hooks.support?.()};
buttons.forEach(b=>b.onclick=()=>{if(phase!=="menu")return;if(failed&&b===course){location.reload();return}if(!ready)return;companion();try{hooks.navigate?.(b.dataset.destination)}finally{layout();requestAnimationFrame(layout)}});
new MutationObserver(()=>{if(phase==="companion")layout()}).observe(document.body,{attributes:true,attributeFilter:["hidden"],subtree:true});
window.addEventListener("resize",layout);window.visualViewport?.addEventListener("resize",layout);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&phase==="menu"){reset();sign.focus()}});
window.CardsLaunch={configure(o){hooks=o||{}},progress(p){hasProgress=!!p;updateButtons()},ready(){ready=true;failed=false;updateButtons()},failed(){failed=true;updateButtons()},resume(){companion()},showMenu,layout};
reset();updateButtons();
})();
