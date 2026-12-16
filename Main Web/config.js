/* Add your public service details here when they are ready.
   Keep API keys on your server. Never put secrets in this file. */
window.ICORENIC_CONFIG = Object.freeze({
  contactEmail: 'sales@icorenic.com',
  bookingUrl: '',
  // A same-origin backend route, e.g. '/api/tts'. See README.md for the contract.
  ttsEndpoint: '',
  // URL of your live browser call experience. The walkthrough remains available.
  callDemoUrl: '',
  docsUrl: '',
  // Backend adapter accepting multipart audio and returning JSON { text: string }.
  sttEndpoint: '',
  // Reserved production connections. Draft configuration screens do not call these.
  agentEndpoint: '',
  campaignEndpoint: '',
  streamingEndpoint: '',
  authUrl: '',
  // Public Supabase settings. Never use a service_role or secret key here.
  supabaseUrl: '',
  supabasePublishableKey: '',
  billingUrl: ''
});
