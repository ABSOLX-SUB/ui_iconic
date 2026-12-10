import test from 'node:test';
import assert from 'node:assert/strict';
import {welcomePage,invitationPage,tourStops} from '../onboarding.js';

test('common onboarding uses the existing Colombo artwork without seeded company metrics',()=>{
 const html=invitationPage({organization:'A real company'});
 assert.match(html,/colombo-hero-v3.png/);
 assert.match(html,/A real company/);
 assert.match(html,/WELCOME TO ICORENIC/);
 assert.doesNotMatch(html,/Asiri|AMW|sample data|12 calls/);
});
test('invitation account creation fails closed without configured identity',()=>{
 const html=invitationPage({organization:'Company <script>bad</script>'},{ready:false,phase:'account'});
 assert.match(html,/<fieldset disabled>/);
 assert.match(html,/Company &lt;script&gt;/);
 assert.doesNotMatch(html,/<script>/);
 assert.match(html,/autocomplete="new-password"/);
 assert.doesNotMatch(html,/name="activation_key"/);
});
test('preferences validate username and explain email sign-in',()=>{
 const html=welcomePage({step:'preferences',username:'evil" autofocus',display_name:'<b>name</b>'});
 assert.doesNotMatch(html,/<b>name/);
 assert.match(html,/Sign in with your email/);
 assert.doesNotMatch(html,/name="goal"/);
});
test('every tour stop has accessible pagination, back navigation and required sequential navigation',()=>{
 tourStops.forEach((_,tour_index)=>{
  const html=welcomePage({step:'tour',tour_index});
  assert.match(html,/aria-current="step"/);
  assert.match(html,/data-welcome="tour-back"/);
  assert.doesNotMatch(html,/Skip the tour/);
  if(tour_index<4)assert.match(html,new RegExp('data-tour="'+(tour_index+1)+'" disabled'));
  assert.match(html,tour_index===4?/Finish tour/:/>Next/);
 });
});

test('activation precedes credentials and uses the actual company name',()=>{
 const html=invitationPage({organization:'North Company'});
 assert.match(html,/North Company<\/span><h2 tabindex="-1">WELCOME TO ICORENIC/);
 assert.match(html,/pattern="\[0-9\]\{12\}"/);
 assert.doesNotMatch(html,/name="password"|name="username"|XYZ/);
});
