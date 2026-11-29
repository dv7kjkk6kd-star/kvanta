(()=>{const csv=(n,p0)=>{let s='timestamp,open,high,low,close,volume\r\n',p=p0,d=new Date(Date.UTC(2026,10,27));const rows=[];for(let i=0;i<n;i++){const o=p*(1+(Math.random()-.5)*.02),c=p;rows.push(`${d.toISOString().slice(0,10)},${o.toFixed(2)},${(Math.max(o,c)*1.01).toFixed(2)},${(Math.min(o,c)*.99).toFixed(2)},${c.toFixed(2)},${Math.round(1e6*Math.random())}`);p=p/(1+(Math.random()-.5)*.03);do{d.setUTCDate(d.getUTCDate()-1)}while(d.getUTCDay()%6===0)}return s+rows.join('\r\n')};
const mcsv=(n,b)=>{let s='timestamp,value\r\n';const d=new Date(Date.UTC(2026,9,1));for(let i=0;i<n;i++){s+=`${d.toISOString().slice(0,10)},${(b+Math.sin(i/7)).toFixed(2)}\r\n`;d.setUTCMonth(d.getUTCMonth()-1)}return s};
window.__calls=[];
const mock={listTools:async()=>({servers:[{server:'Alpha Vantage MCP Server',authStatus:'connected',tools:[{name:'TIME_SERIES_DAILY'}]}]}),
describeTool:async(s,t)=>({name:t,inputSchema:{properties:{symbol:{},market:{},outputsize:{},interval:{},maturity:{},tickers:{},limit:{}}}}),
callTool:async(s,t,i)=>{window.__calls.push([t,i]);let p;
 if(t==='TIME_SERIES_DAILY')p=csv(100,i.symbol==='SPY'?729:358);
 else if(t==='TIME_SERIES_WEEKLY')p=csv(300,300);
 else if(t==='DIGITAL_CURRENCY_DAILY')p={preview:true,data_type:'csv',sample_data:csv(730,1600)};
 else if(t==='GLOBAL_QUOTE')p='symbol,open,high,low,price,volume,latestDay,previousClose,change,changePercent\r\n'+i.symbol+',10,11,9,123.45,1000,2026-11-27,120,3,2.5%';
 else if(t==='COMPANY_OVERVIEW')p={Symbol:i.symbol,PERatio:'28.5',PriceToBookRatio:'45',ReturnOnEquityTTM:'1.5',ProfitMargin:'0.26',QuarterlyRevenueGrowthYOY:'0.08',RevenueTTM:'420000000000',SharesOutstanding:'14800000000'};
 else if(t==='NEWS_SENTIMENT')p={feed:[{title:'Test <b>headline</b>',url:'https://example.com/a',source:'Reuters',overall_sentiment_score:.2,ticker_sentiment:[{ticker:i.tickers,ticker_sentiment_score:'0.31'}]}]};
 else p=mcsv(200,t==='REAL_GDP'?24000:3);
 return {content:[],payload:p}}};
window.claude={use:async n=>n==='mcp'?mock:null};})();
