// Our own payment step: Apple Pay and Google Pay side by side, with card fields underneath.
// Stripe draws the buttons and the card fields; this file only arranges them and confirms the payment.
const WALLET_STRIPE_JS='https://js.stripe.com/dahlia/stripe.js';
const WALLET_OPTIONS={
  buttonHeight:48,
  layout:{maxColumns:2,maxRows:0,overflow:'never'},
  paymentMethods:{applePay:'always',googlePay:'always',link:'never',paypal:'never',amazonPay:'never',klarna:'never'},
  buttonTheme:{applePay:'black',googlePay:'black'},
  buttonType:{applePay:'donate',googlePay:'donate'}
};
const CARD_OPTIONS={wallets:{applePay:'never',googlePay:'never',link:'never'},fields:{billingDetails:{name:'always'}}};
const PAY_FAILED='Your payment did not go through. Please try again.';
function walletNodes(){
  const get=id=>document.getElementById(id);
  return {form:get('walletform'),embedded:get('checkout'),wallets:get('wallets'),divider:get('ordiv'),email:get('payemail'),error:get('payerr'),button:get('paybtn')};
}
function showPayError(ui,message){ui.error.textContent=message;ui.error.hidden=!message}
async function confirmPayment(ui,actions,details){
  showPayError(ui,'');ui.button.disabled=true;
  try{
    const result=await actions.confirm(details);
    if(result&&result.type==='error')showPayError(ui,result.error.message||PAY_FAILED);
  }catch(e){console.warn('Payment confirmation failed.',e);showPayError(ui,PAY_FAILED)}
  ui.button.disabled=false;
}
function payByCard(ui,actions){
  const email=ui.email.value.trim();
  if(!email||!ui.email.checkValidity()){showPayError(ui,'Enter your email so we can send your receipt.');ui.email.focus();return}
  confirmPayment(ui,actions,{email});
}
// Hide the wallet row only when Stripe says this device has none to offer.
function showWallets(ui,methods){
  const any=!!methods&&Object.values(methods).some(m=>m===true||(!!m&&m.available!==false));
  ui.wallets.hidden=!any;ui.divider.hidden=!any;
}
async function createWalletCheckout(d){
  const sdk=window.Stripe(d.publishable_key).initCheckoutElementsSdk({clientSecret:d.client_secret});
  const express=sdk.createExpressCheckoutElement(WALLET_OPTIONS),card=sdk.createPaymentElement(CARD_OPTIONS);
  const loaded=await sdk.loadActions();
  if(loaded.type!=='success')throw new Error('Stripe checkout did not start');
  const ui=walletNodes(),actions=loaded.actions;
  express.on('confirm',event=>confirmPayment(ui,actions,{expressCheckoutConfirmEvent:event}));
  express.on('availablepaymentmethodschange',event=>showWallets(ui,event.paymentMethods));
  let mounted=false;
  return {
    mount(){
      mounted=true;ui.embedded.hidden=true;ui.form.hidden=false;ui.wallets.hidden=false;ui.divider.hidden=true;
      showPayError(ui,'');ui.button.disabled=false;
      ui.button.textContent='Donate $'+(d.amount_cents/100).toFixed(2);
      ui.button.onclick=()=>payByCard(ui,actions);
      express.mount('#wallets');card.mount('#cardel');
    },
    destroy(){
      if(!mounted)return;
      express.destroy();card.destroy();ui.button.onclick=null;ui.form.hidden=true;ui.embedded.hidden=false;
    }
  };
}
