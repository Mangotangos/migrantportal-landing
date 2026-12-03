const amts=document.querySelectorAll('.amt'),ct=document.getElementById('ctat'),imp=document.getElementById('impact');
const cta=document.getElementById('cta'),err=document.getElementById('err'),custom=document.getElementById('custom'),fee=document.getElementById('fee');
const lines={25:'Your $25 can put essentials in the hands of a newly arrived migrant family.',50:'Your $50 can help a migrant child start the school year ready to learn.',100:'Your $100 can help a migrant adult learn English and step toward a job.',250:'Your $250 can help a migrant family through an emergency and back to steady ground.'};
let val=50;
function render(){ct.textContent=val>=5?`Give $${val} securely`:'Give securely';imp.textContent=lines[val]||(val>=5?`Your $${val} helps a migrant neighbor begin again with dignity.`:'Choose an amount to see what your gift can do.')}
function showError(m){err.textContent=m;err.hidden=!m}
amts.forEach(b=>b.onclick=()=>{amts.forEach(x=>x.classList.remove('on'));b.classList.add('on');custom.value='';val=+b.textContent.slice(1);showError('');render()});
custom.oninput=()=>{amts.forEach(x=>x.classList.remove('on'));val=Math.round(parseFloat(custom.value)*100)/100||0;showError('');render()};
const pick=document.getElementById('pick'),paystep=document.getElementById('paystep'),sumamt=document.getElementById('sumamt'),change=document.getElementById('change');
const STRIPE_WAIT_MS=12000;
let checkout=null,stripeLoading=null;
function loadStripe(src){
  if(window.Stripe)return Promise.resolve();
  if(stripeLoading)return stripeLoading;
  stripeLoading=new Promise((resolve,reject)=>{
    const s=document.createElement('script');s.src=src;s.onload=resolve;
    s.onerror=()=>{stripeLoading=null;s.remove();reject(new Error('Stripe.js did not load'))};
    document.head.appendChild(s);
  });
  return stripeLoading;
}
function showStep(paying){pick.hidden=paying;paystep.hidden=!paying;document.body.classList.toggle('paying',paying)}
function closeCheckout(){if(checkout){checkout.destroy();checkout=null}showStep(false);cta.disabled=false}
// A request that stalls never raises an error, so give up after a time limit.
async function createCheckout(d){
  let abandoned=false,timer;
  const wallets=d.ui==='elements';
  const created=loadStripe(wallets?WALLET_STRIPE_JS:'https://js.stripe.com/v3/')
    .then(()=>wallets?createWalletCheckout(d):window.Stripe(d.publishable_key).initEmbeddedCheckout({clientSecret:d.client_secret}))
    .then(c=>{if(abandoned)c.destroy();return c});
  const limit=new Promise((_,reject)=>{timer=setTimeout(()=>{abandoned=true;reject(new Error('Stripe took too long'))},STRIPE_WAIT_MS)});
  try{return await Promise.race([created,limit])}finally{clearTimeout(timer)}
}
async function openCheckout(d){
  checkout=await createCheckout(d);
  sumamt.textContent='$'+(d.amount_cents/100).toFixed(2);
  showStep(true);
  checkout.mount('#checkout');
  paystep.scrollIntoView({block:'nearest'});
}
async function requestCheckout(embedded){
  const r=await fetch(API+'/donations/general-checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({amount_cents:Math.round(val*100),cover_fees:fee.checked,embedded,elements:embedded})});
  return {r,d:await r.json().catch(()=>({}))};
}
// For a form that appears but never fills in, which the page cannot detect.
async function useStripePage(){
  closeCheckout();cta.disabled=true;
  try{
    const {r,d}=await requestCheckout(false);
    if(r.ok&&d.checkout_url){location.href=d.checkout_url;return}
    showError('Something went wrong. Please try again.');
  }catch(e){showError('We could not reach our payment system. Please check your connection and try again.')}
  cta.disabled=false;
}
async function give(){
  showError('');
  if(!(val>=5&&val<=10000)){showError('Please choose an amount between $5 and $10,000.');return}
  cta.disabled=true;
  try{
    let {r,d}=await requestCheckout(true);
    if(r.ok&&d.client_secret){
      try{await openCheckout(d);return}
      catch(e){console.warn('On-page checkout unavailable, using the Stripe page.',e);closeCheckout();cta.disabled=true;({r,d}=await requestCheckout(false))}
    }else if(r.status>=500&&r.status!==503){({r,d}=await requestCheckout(false))}
    if(r.ok&&d.checkout_url){location.href=d.checkout_url;return}
    showError(r.status===503?"Online giving isn't open yet. To give now, please send a check (see below) or write to support@migrantportal.com.":(typeof d.detail==='string'?d.detail:'Something went wrong. Please try again.'));
  }catch(e){showError('We could not reach our payment system. Please check your connection and try again.')}
  cta.disabled=false;
}
cta.onclick=give;
change.onclick=closeCheckout;
document.getElementById('hosted').onclick=useStripePage;
render();
