export function validateSheet(sheet) {
  if (!sheet.name?.trim()) return 'Add a product name.';
  if (!Number.isFinite(Number(sheet.rate)) || Number(sheet.rate)<0) return 'Enter a valid non-negative rate.';
  const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'') && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
  if (!validDate(sheet.from) || !validDate(sheet.to) || sheet.to<sheet.from) return 'Choose a valid date range, with the end after the start.';
  return '';
}
export function searchKnowledge(sources,query) {
  const tokens=query.toLocaleLowerCase().trim().split(/\s+/u).filter(Boolean);
  if (!tokens.length) return [];
  return sources.map(source=>{
    const text=source.text||'',low=text.toLocaleLowerCase();
    const score=tokens.filter(token=>low.includes(token)).length;
    const pos=Math.max(0,low.indexOf(tokens.find(t=>low.includes(t))||''));
    return {id:source.id,name:source.name,score,excerpt:text.slice(Math.max(0,pos-90),pos+420)};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,4);
}
export const demoAgents=[
  {id:'support',name:'Customer support',company:'Serendib Home · fictional',question:'What are your opening hours?',match:/hour|open|support/i,reply:'Our sample support team is available Monday to Friday, 9 am to 5 pm. What can I help you with?',outcome:'Opening hours shared'},
  {id:'orders',name:'Order confirmation',company:'Lanka Basket · fictional',question:'Can you confirm order DEMO-104?',match:/order|confirm|104/i,reply:'In this example, order DEMO-104 contains one desk lamp. Shall the sample team confirm the delivery details?',outcome:'Sample order details reviewed'},
  {id:'sales',name:'Sales enquiries',company:'Ceylon Solar · fictional',question:'Tell me about your solar packages.',match:/solar|package|price|sales/i,reply:'Our fictional solar team can prepare a recommendation after learning about your property and energy use. Would you like to share those details?',outcome:'Sample enquiry prepared'},
  {id:'reminders',name:'Payment reminder',company:'Island Services · fictional',question:'What is the payment reminder about?',match:/pay|remind|invoice/i,reply:'This is an example reminder for demo invoice INV-008. Please use your provider’s official payment channel. No payment is collected in this demo.',outcome:'Sample reminder explained'}
];
export function demoReply(id,text) {const agent=demoAgents.find(a=>a.id===id);if(!agent)return null;return agent.match.test(text)?{reply:agent.reply,outcome:agent.outcome,fallback:false}:{reply:'I do not have that information in this short demo. A support person would need to help with that question.',outcome:'Fallback shown; no handoff was sent',fallback:true};}
