const fs=require('fs'); const files=['00_core.js','10_sim.js','20_engine.js','30_strat_intra.js','31_strat_daily.js','32_strat_new.js','40_lab.js','45_live.js','50_charts.js','55_content.js','60_ui.js','62_extras.js','63_wow.js','64_pages.js'];
const js=files.map(f=>'/* ==== '+f+' ==== */\n'+fs.readFileSync('src/'+f,'utf8')).join('\n');
if (/<\/script/i.test(js)) throw new Error('script close tag in js');
const tpl=fs.readFileSync('src/index.template.html','utf8');
const out=tpl.replace('/*__JS__*/', ()=>'(function(){\n'+js+'\n})();');
fs.mkdirSync('dist',{recursive:true}); fs.writeFileSync('dist/index.html', out); console.log('built', (out.length/1024).toFixed(0)+' KB');

const lib=['00_core.js','10_sim.js','server_mock.js'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n');
