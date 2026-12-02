const amts=document.querySelectorAll('.amt'),ct=document.getElementById('ctat'),imp=document.getElementById('impact');
const cta=document.getElementById('cta'),err=document.getElementById('err'),custom=document.getElementById('custom'),fee=document.getElementById('fee');
const lines={25:'Your $25 can put essentials in the hands of a newly arrived migrant family.',50:'Your $50 can help a migrant child start the school year ready to learn.',100:'Your $100 can help a migrant adult learn English and step toward a job.',250:'Your $250 can help a migrant family through an emergency and back to steady ground.'};
let val=50;
function render(){ct.textContent=val>=5?`Give $${val} securely`:'Give securely';imp.textContent=lines[val]||(val>=5?`Your $${val} helps a migrant neighbor begin again with dignity.`:'Choose an amount to see what your gift can do.')}
function showError(m){err.textContent=m;err.hidden=!m}
amts.forEach(b=>b.onclick=()=>{amts.forEach(x=>x.classList.remove('on'));b.classList.add('on');custom.value='';val=+b.textContent.slice(1);showError('');render()});
custom.oninput=()=>{amts.forEach(x=>x.classList.remove('on'));val=Math.round(parseFloat(custom.value)*100)/100||0;showError('');render()};
async function give(){
  showError('');
  if(!(val>=5&&val<=10000)){showError('Please choose an amount between $5 and $10,000.');return}
  cta.disabled=true;
  try{
    const r=await fetch(API+'/donations/general-checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({amount_cents:Math.round(val*100),cover_fees:fee.checked})});
    const d=await r.json().catch(()=>({}));
    if(r.ok&&d.checkout_url){location.href=d.checkout_url;return}
    showError(r.status===503?"Online giving isn't open yet. To give now, please send a check (see below) or write to support@migrantportal.com.":(typeof d.detail==='string'?d.detail:'Something went wrong. Please try again.'));
  }catch(e){showError('We could not reach our payment system. Please check your connection and try again.')}
  cta.disabled=false;
}
cta.onclick=give;
render();
