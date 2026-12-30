/* Only load a vendor after an affirmative choice for its own purpose. */
(()=>{
 'use strict';
 const gaId='G-JWLTPX84JE', pixelId='2238735940332133';
 const key='gmf-consent-v3', byId=id=>document.getElementById(id);
 const panel=byId('cookiePanel'), settings=byId('cookieSettings');
 const stats=byId('analyticsChoice'), marketing=byId('marketingChoice');
 let gaLoaded=false, pixelLoaded=false, alarm, returnFocus=false;
 window['ga-disable-'+gaId]=true;
 panel.querySelectorAll('[data-en]').forEach(el=>el.textContent=el.dataset[document.documentElement.lang]);
 const expires=time=>{const d=new Date(time);return d.setMonth(d.getMonth()+6)};
 function read(){
  try{
   const c=JSON.parse(localStorage.getItem(key));
   if(c?.version===3 && typeof c.analytics==='boolean' && typeof c.marketing==='boolean' &&
      Number.isFinite(c.time) && c.time<=Date.now() && Date.now()<expires(c.time))return c;
  }catch{}
  return null;
 }
 let choice=read();
 function watch(){
  clearTimeout(alarm);
  if(choice)alarm=setTimeout(sync,Math.min(86400000,Math.max(1,expires(choice.time)-Date.now())));
 }
 // Only recognise the public codes on our campaign links. Never forward arbitrary query values.
 const codes=new Map([['google','cpc'],['instagram','social'],['facebook','social'],['villa','referral'],['concierge','referral'],['meta','paid_social']]);
 function campaign(){
  const q=new URLSearchParams(location.search), source=q.get('utm_source');
  if(source==='google'&&!choice?.analytics)return {};
  if(codes.has(source)&&codes.get(source)===q.get('utm_medium')&&q.get('utm_campaign')==='tuscany_2027')
   return {utm_source:source,utm_medium:codes.get(source),utm_campaign:'tuscany_2027'};
  return {};
 }
 function page(){
  const q=new URLSearchParams(campaign()).toString();
  return location.origin+location.pathname+(q?'?'+q:'');
 }
 function cleanAddress(){
  const url=new URL(page()), click=new URLSearchParams(location.search).get('fbclid');
  if(choice.marketing && click && /^[A-Za-z0-9_-]{10,500}$/.test(click))url.searchParams.set('fbclid',click);
  if(/^#[a-z-]+$/.test(location.hash)&&byId(location.hash.slice(1)))url.hash=location.hash;
  if(url.href!==location.href)history.replaceState(history.state,'',url.href);
 }
 function script(src){
  const el=document.createElement('script');el.async=true;el.src=src;document.head.appendChild(el);
 }
 function start(){
  if(!choice?.analytics&&!choice?.marketing)return;
  try{cleanAddress()}catch{return}
  if(choice.analytics&&!gaLoaded){
   gaLoaded=true;
   window['ga-disable-'+gaId]=false;
   window.dataLayer=window.dataLayer||[];
   const gtag=window.gtag=function(){window.dataLayer.push(arguments)};
   gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   gtag('js',new Date());
   let ref='';
   try{ref=new URL(document.referrer).origin}catch{}
   gtag('config',gaId,{send_page_view:false,page_location:page(),page_referrer:ref,allow_google_signals:false,
    allow_ad_personalization_signals:false,cookie_expires:15552000,cookie_update:false});
   gtag('event','page_view',{page_location:page()});
   script('https://www.googletagmanager.com/gtag/js?id='+gaId);
  }
  if(choice.marketing&&!pixelLoaded){
   pixelLoaded=true;
   const fbq=window.fbq=function(){fbq.callMethod?fbq.callMethod.apply(fbq,arguments):fbq.queue.push(arguments)};
   window._fbq=fbq;fbq.push=fbq;fbq.loaded=true;fbq.version='2.0';fbq.queue=[];
   fbq('consent','grant');
   fbq('set','autoConfig',false,pixelId);
   fbq('init',pixelId);
   fbq('track','PageView');
   script('https://connect.facebook.net/en_US/fbevents.js');
  }
 }
 function remove(pattern){
  try{
   const domains=['',';domain='+location.hostname,';domain=gianmariafiloni.com'];
   document.cookie.split(';').forEach(pair=>{
    const name=pair.split('=')[0].trim();
    if(pattern.test(name))for(const domain of domains)document.cookie=name+'=;Max-Age=0;path=/'+domain;
   });
  }catch{}
 }
 function open(fromFooter){
  returnFocus=fromFooter;
  stats.checked=!!choice?.analytics;marketing.checked=!!choice?.marketing;
  panel.hidden=false;panel.scrollTop=0;
  if(fromFooter)byId('cookieClose').focus({preventScroll:true});
 }
 function apply(next){
  choice=next;
  panel.hidden=true;
  if(!choice?.analytics){
   window['ga-disable-'+gaId]=true;
   remove(/^_ga($|_)/);
  }
  if(!choice?.marketing){
   if(pixelLoaded)try{window.fbq('consent','revoke')}catch{}
   remove(/^_(fbp|fbc)$/);
  }
  if((gaLoaded&&!choice?.analytics)||(pixelLoaded&&!choice?.marketing)){location.reload();return}
  if(!choice)open(false);
  else if(returnFocus)settings.focus({preventScroll:true});
  watch();start();
 }
 function sync(){
  const next=read();
  if(next?.time!==choice?.time||next?.analytics!==choice?.analytics||next?.marketing!==choice?.marketing)apply(next);
  else watch();
 }
 function save(analytics,marketing){
  const next={version:3,time:Date.now(),analytics,marketing};
  try{localStorage.setItem(key,JSON.stringify(next))}
  catch{try{localStorage.removeItem(key)}catch{}}
  const actual=read();
  if(location.hash==='#cookie-preferences')history.replaceState(null,'',location.pathname+location.search);
  if(!actual||actual.time!==next.time||actual.analytics!==analytics||actual.marketing!==marketing){
   apply(null);panel.hidden=true;return;
  }
  apply(actual);
 }
 settings.hidden=false;
 settings.addEventListener('click',()=>open(true));
 byId('cookieAccept').addEventListener('click',()=>save(true,true));
 byId('cookieReject').addEventListener('click',()=>save(false,false));
 byId('cookieClose').addEventListener('click',()=>choice?apply(choice):save(false,false));
 byId('cookieSave').addEventListener('click',()=>save(stats.checked,marketing.checked));
 window.addEventListener('storage',e=>{if(!e.key||e.key===key)sync()});
 window.addEventListener('pageshow',sync);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
 // No form fields pass to either vendor. A failed tracker must never affect delivery.
 window.gmfMeasurement={
  source(){
   if(gaLoaded&&read()?.analytics)return campaign().utm_source;
  },
  confirmed(){
   const consent=read();
   if(gaLoaded&&consent?.analytics)try{window.gtag('event','generate_lead',{page_location:page()})}catch{}
   if(pixelLoaded&&consent?.marketing)try{window.fbq('track','Lead')}catch{}
  }
 };
 apply(choice);
 if(location.hash==='#cookie-preferences')open(false);
})();
