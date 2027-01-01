import {accountTestimonials,bindAccountTestimonials} from './auth-testimonials.js';
import {authProducts,normalizeProduct,authRoute} from './auth-model.js';
import {getAuthClient,authConfigured,redirectFor,callbackError} from './auth-client.js';

const google=`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.2H12v4.1h5.4c-.2 1.2-.9 2.2-2 2.9v2.5h3.3c1.9-1.8 2.9-4.3 2.9-7.3Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.5l-3.3-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.2H3v2.6C4.7 19.7 8.1 22 12 22Z"/><path fill="#FBBC05" d="M6.4 13.7a6 6 0 0 1 0-3.4V7.7H3a10 10 0 0 0 0 8.6l3.4-2.6Z"/><path fill="#EA4335" d="M12 6.1c1.5 0 2.8.5 3.8 1.5l2.9-2.9C17 3 14.7 2 12 2 8.1 2 4.7 4.3 3 7.7l3.4 2.6C7.2 7.9 9.4 6.1 12 6.1Z"/></svg>`;
const mark='<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 11v6M8 6v16M14 2v24M20 8v12M25 11v6"/></svg>';
const password=(name,label,signup)=>`<label class="ia-field" for="ia-${name}">${label}</label><div class="ia-password"><input id="ia-${name}" name="${name}" type="password" required ${signup?'minlength="8"':''} maxlength="128" autocomplete="${signup?'new-password':'current-password'}" ${signup?'aria-describedby="ia-password-help"':''}><button type="button" data-password="ia-${name}" aria-label="Show ${label.toLowerCase()}" aria-pressed="false">Show</button></div>`;
// An invitation link looks like #sign-up/agent/<64 letters and numbers>.
const invitationToken=()=>/^[a-f0-9]{64}$/.exec(location.hash.split('/')[2]||'')?.[0]||'';
export function authPage(kind){
 const product=normalizeProduct(location.hash.split('/')[1]),p=authProducts[product];
 const invited=kind==='sign-up'&&Boolean(invitationToken());
 const signup=kind==='sign-up',reset=kind==='reset-password',update=kind==='update-password',out=kind==='sign-out';
 const title=out?'Ready to sign out?':update?'Choose a new password.':reset?'Forgot your password?':invited?'Join your team.':signup?'Start your next chapter.':'Welcome back.';
 const subtitle=out?'Your saved drafts will stay on this device.':update?'Make it something only you know.':reset?'We’ll send a link to help you get back in.':invited?'You have been invited to a workspace. Use the email address that received the invitation.':signup?`Create your account for ICORENIC ${p.name}.`:`Log in to your ICORENIC ${p.name} workspace.`;
 return `<div class="ia-page" data-auth-product="${product}" data-auth-kind="${kind}"><section class="ia-card" aria-labelledby="ia-title"><div class="ia-left"><header class="ia-top"><a class="ia-logo" href="#website" aria-label="icorenic home">${mark}<span>icorenic</span></a><div>${signup?'Already a member?':'New here?'}<a href="${authRoute(signup?'sign-in':'sign-up',product)}">${signup?'Log in':'Sign up'}</a></div></header><div class="ia-form-wrap"><span class="ia-eyebrow">ONE ACCOUNT. MORE POSSIBILITIES.</span><h1 id="ia-title">${title}</h1><p class="ia-subtitle">${subtitle}</p>${invited?'':`<nav class="ia-products" aria-label="Choose your product">${Object.entries(authProducts).map(([key,item])=>`<a href="${authRoute(kind,key)}" ${key===product?'aria-current="page"':''}>${item.name}</a>`).join('')}</nav>`}
 ${!reset&&!update&&!out?`<button class="ia-google" type="button" data-google>${google}Continue with Google (coming soon)</button><div class="ia-divider"><span>or continue with email</span></div>`:''}
 <form id="icorenic-auth-form">${signup?'<label class="ia-field" for="ia-name">Full name</label><input id="ia-name" name="name" autocomplete="name" required maxlength="80" placeholder="Your name">':''}${!update&&!out?'<label class="ia-field" for="ia-email">Email address</label><input id="ia-email" name="email" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com">':''}${!reset&&!out?password('password',update?'New password':'Password',signup||update):''}${signup||update?'<small id="ia-password-help" class="ia-help">Use at least 8 characters.</small>':''}${update?password('confirm','Confirm password',true):''}${!signup&&!reset&&!update&&!out?`<div class="ia-forgot"><a href="${authRoute('reset-password',product)}">Forgot password? (coming soon)</a></div>`:''}<button class="ia-submit" type="submit">${out?'Sign out':update?'Save new password':reset?'Send reset link':signup?'Create account':`Log in to ${p.name}`}</button><p id="ia-status" role="status" aria-live="polite" tabindex="-1"></p></form>
 ${signup?'<p class="ia-terms">By continuing, you agree to our <a href="#terms">Terms</a> and acknowledge our <a href="#privacy">Privacy notice</a>.</p>':''}${reset||update?`<a class="ia-back" href="${authRoute('sign-in',product)}">Back to login</a>`:''}${!authConfigured()?'<p class="ia-availability">Account access is coming soon. You can explore the product while we connect sign-in.</p>':''}</div><footer class="ia-foot"><span>© ${new Date().getFullYear()} icorenic</span><a href="#${p.page}">Explore ${p.name}</a></footer></div>
 <aside class="ia-art ia-art-${product} ia-art-with-testimonials"><div class="ia-art-heading"><span class="ia-product-name">ICORENIC <b>${p.name}</b></span><span class="ia-art-tag">${p.tag}</span><h2>${p.title}</h2><p>${p.description}</p></div>${accountTestimonials(product)}<div class="ia-testimonial-footer"><span>${p.detail}</span><span>Sinhala at heart. A world of possibility.</span></div></aside></section></div>`;
}
export function bindAuthPage(root,signal){
 const page=root.querySelector('.ia-page');if(!page)return;
 const {authProduct:product,authKind:kind}=page.dataset,form=page.querySelector('form'),status=page.querySelector('#ia-status');
 bindAccountTestimonials(page,product,signal);
 const say=(text,error=false)=>{if(!page.isConnected)return;status.textContent=text;status.dataset.error=String(error);};
 if(callbackError)say(callbackError,true);
 let busy=false;
 async function perform(action){
   if(busy)return;busy=true;page.querySelectorAll('button').forEach(b=>b.disabled=true);form.setAttribute('aria-busy','true');say('Connecting securely…');
   try{const client=await getAuthClient();if(page.isConnected)await action(client);}catch(error){say(error?.message||'We could not connect. Please try again.',true);}finally{busy=false;if(page.isConnected){page.querySelectorAll('button').forEach(b=>b.disabled=false);form.removeAttribute('aria-busy');}}
 }
 page.querySelectorAll('[data-password]').forEach(button=>button.addEventListener('click',()=>{const input=page.querySelector('#'+button.dataset.password),show=input.type==='password';input.type=show?'text':'password';button.textContent=show?'Hide':'Show';button.setAttribute('aria-pressed',String(show));button.setAttribute('aria-label',(show?'Hide':'Show')+' password');},{signal}));
 page.querySelector('[data-google]')?.addEventListener('click',()=>perform(async client=>{const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:redirectFor(product),queryParams:{prompt:'select_account'}}});if(error)throw error;}),{signal});
 form.addEventListener('submit',event=>{
   event.preventDefault();if(!form.reportValidity())return;
   const values=new FormData(form),email=String(values.get('email')||'').trim(),password=String(values.get('password')||'');
   if(kind==='update-password'&&password!==values.get('confirm')){say('Your passwords don’t match. Please check them and try again.',true);page.querySelector('#ia-confirm').focus();return;}
   perform(async client=>{
    let result;
    if(kind==='sign-up')result=await client.auth.signUp({email,password,options:{data:{full_name:String(values.get('name')).trim(),preferred_product:product,invitation_token:invitationToken()},emailRedirectTo:redirectFor(product)}});
    else if(kind==='reset-password')result=await client.auth.resetPasswordForEmail(email,{redirectTo:redirectFor(product,true)});
    else if(kind==='update-password')result=await client.auth.updateUser({password});
    else if(kind==='sign-out')result=await client.auth.signOut({scope:'local'});
    else result=await client.auth.signInWithPassword({email,password});
    if(result.error)throw result.error;if(!page.isConnected)return;
    form.querySelectorAll('input[name=password],input[name=confirm]').forEach(input=>input.value='');
    if(kind==='reset-password')say('If an account exists for this email, a reset link is on its way. Open it in this browser.');
    else if(kind==='sign-up'&&!result.data.account)say('Check your email to confirm your account. Open the confirmation link in this browser to continue.');
    else if(kind==='sign-out'){location.hash='sign-in/'+product;location.reload();}
    else {location.hash=authProducts[product].destination;location.reload();}
   });
 },{signal});
}
