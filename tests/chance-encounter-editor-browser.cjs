const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const base = path.resolve(__dirname, '../void-runner');
const sampleId=require('../void-runner/cherry-dialogue.json')[1].lines[0].id;
const sampleName=sampleId+'.mp3', sampleFile='void-runner/assets/audio/voice/extra/cherry/'+sampleName;
const sampleHash=require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync(path.join(base,'assets/audio/voice/extra/cherry',sampleName))).digest('hex');
const sampleKey='sha256/'+sampleHash+'/'+sampleName;
const seed = require('../void-runner/chance-encounter-seed.json');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE });
  try {
    const page = await browser.newPage({viewport:{width:1400,height:1250}});
    await page.route('http://localhost/**', route => {
      const speechPath=new URL(route.request().url()).pathname.replace(/^\/(?:void-runner\/)?/, '');
      if(['dialogue-speech.mjs','dialogue-phonemes-worker.js','vendor/phonemes/engine.js','vendor/phonemes/engine.wasm.gz','vendor/phonemes/acoustic.gz'].includes(speechPath))
        return route.fulfill({path:path.join(base,speechPath),contentType:/\.m?js$/.test(speechPath)?'application/javascript':'application/octet-stream'});
      if(['asset-url.js','asset-endpoint.js'].includes(speechPath))return route.fulfill({path:path.join(base,speechPath),contentType:'text/javascript'});
      if(speechPath==='asset-manifest.json')return route.fulfill({json:{[sampleFile]:{key:sampleKey}}});
      if (route.request().url().endsWith('/asset-pipeline.js')) return route.fulfill({path:path.join(base,'asset-pipeline.js'),contentType:'text/javascript'});
      if (route.request().url().endsWith('/sound-library.json')) return route.fulfill({json:['assets/audio/ambience/door-lock.ogg']});
      if(speechPath==='cherry-dialogue.json')return route.fulfill({json:require(path.join(base,speechPath))});
      const castFile = new URL(route.request().url()).pathname.match(/chance-encounter-(street-tacos|street-meat|no-strings|cherry-byte)\.json$/);
      if (castFile) return route.fulfill({json:require(path.join(base, castFile[0]))});
      if (route.request().url().endsWith('.json')) return route.fulfill({ json: seed });
      return route.fulfill({ contentType: 'text/html', body: '<main></main>' });
    });
    await page.goto('http://localhost/');
    for (const file of ['voice-imports.js','chance-encounter.js', 'chance-encounter-editor.js']) {
      await page.addScriptTag({ path: path.join(base, file) });
    }
    await page.addScriptTag({url:'http://localhost/asset-pipeline.js'});
    await page.addStyleTag({path:path.join(base,'chance-encounter.css')});
    await page.evaluate(async () => {
      let saved;
      const tools = { uid: 'test', authorized: true, request: async (path, body) => {
        if(path==='developer/chance-encounters/diagnose')return {eligible:true,reason:'Eligible for a percentage roll.'};
        if(path==='developer/voice-clips')return {missing:[],missingPhonemes:[],speechVersion:'rhubarb-phonetic-1'};
        if(!body)return { encounters: saved ? [saved] : [] };
        if(body.action==='unpublish'){
          window.unpublishPayload=body;
          saved={id:saved.id,revision:body.revision+1,draft:saved.draft};
        }else{
          saved={...saved,id:body.id,revision:body.revision+1,draft:structuredClone(body.graph)};
          if(body.action==='publish'){saved.live=structuredClone(body.graph);saved.liveRevision=saved.revision;}
        }
        return saved;
      } };
      window.mountEncounter = () => VoidEncounterEditor.mount(document.querySelector('main'), tools);
      window.VoidEncounterGame = { diagnostic:()=>({reason:'Inside the published activation area.',position:{scene:'sacramento',x:52,z:-84},distance:0,ready:true,next:Date.now()+26000}),playtest: (graph, start, point, parent) => {
        window.playedParent=parent?.id;
        window.waitingRepeat = graph.dialogue.find(line => line.id === 'lace_wait_01')?.repeatSpeech;
        window.testStart = start;window.testPoint=point;window.playedGraph=structuredClone(graph);
        window.decisionAfter = graph.decisionAfter;
        window.testRecording = graph.dialogue[0]?.recording;
        sessionStorage.setItem('chance-editor-return', graph.id);
      } };
      window.VoidLiveContent={env:{trees:[{missions:[{id:'awakening',name:'Awakening'}]}]}};
      await mountEncounter();
    });
    const picker = page.getByLabel('Select an encounter');
    const pickSeed = async () => {
      assert.equal(await picker.inputValue(), '');
      assert.equal(await page.getByLabel('Name', { exact: true }).count(), 0);
      await picker.selectOption(seed.id);
    };
    page.on('dialog',dialog=>dialog.accept());
    await picker.selectOption('cherry-byte');
    assert.equal(await page.getByLabel('Encounter activation chance (%)').inputValue(),'37.5');
    assert(await page.getByLabel('Street Tacos',{exact:true}).isChecked());
    assert(await page.getByLabel('Between the Buns',{exact:true}).isChecked());
    for(const parent of ['street-tacos','street-meat']){
      await page.getByLabel('Play this encounter from').selectOption(parent);
      await page.getByRole('button',{name:'▶ Play This Chance Encounter',exact:true}).click();
      assert.deepEqual(await page.evaluate(()=>[playedGraph.id,playedParent,testStart]),['cherry-byte',parent,'opening']);
    }
    for(const name of ['Add cast member','Duplicate','Play From Selected Node'])assert(await page.getByRole('button',{name,exact:true}).isVisible());
    await page.getByLabel('Dialogue group').selectOption('1');
    await page.waitForFunction(url=>document.querySelector('audio')?.src===url,'https://assets.thedarknetdistrict.com/'+sampleKey);
    assert.match(await page.locator('audio').nth(1).getAttribute('src'),/extra\/cherry\/cherry-/);
    for (const id of ['street-tacos','street-meat','no-strings']) {
      await picker.selectOption(id);
      if(id==='street-tacos'){
        for(const [actor,index] of [['sugar',0],['spice',1]]){
          await page.locator('button.encounter-pose[data-actor="'+actor+'"][data-position="'+index+'"]').click();
          await page.getByRole('button',{name:'Play this position',exact:true}).click();
          assert.equal(await page.evaluate(()=>testPoint.section),'pose_'+actor+'_'+index);
        }
      }
      const graph = require(path.join(base,'chance-encounter-'+id+'.json'));
      assert.equal(await page.getByLabel('Encounter activation chance (%)',{exact:true}).inputValue(),String(graph.conditions.chance));
      if(id==='no-strings'){
        const opening=page.locator('section[data-section="opening"]');
        const first=opening.locator('[data-line-id="riva_1_1"]');
        await first.getByRole('button',{name:'Add action before',exact:true}).click();
        await page.locator('textarea:focus').fill('Riva notices the player.');
        const pose=page.locator('.encounter-pose-picker section[data-actor="riva-lux"]').first();
        await pose.getByRole('button',{name:'Add line',exact:true}).click();
        await page.locator('textarea:focus').fill('Riva position preview.');
        assert.equal(await pose.getByLabel('Speaker',{exact:true}).first().inputValue(),'riva-lux');
      }
      await page.getByRole('button',{name:'Publish',exact:true}).click();
      const publication = page.getByRole('group',{name:'Currently published settings'});
      await publication.getByText('Revision 1 · Enabled').waitFor();
      if(id==='no-strings')await publication.getByText(/Blocked during active missions: m002-eyes-on-the-street/).waitFor();
      await page.getByRole('button',{name:/Play This Chance Encounter/}).click();
      assert.equal(await page.evaluate(()=>window.playedGraph.id),id);
      if(id==='no-strings'){
        const saved=await page.evaluate(()=>window.playedGraph),line=saved.dialogue.find(a=>a.text==='Riva notices the player.');
        assert.ok(saved.nodes.find(n=>n.id==='approach').exchanges.some(group=>group[group.indexOf('riva_1_1')-1]===line.id));
      }
    }
    await page.evaluate(()=>{sessionStorage.removeItem('chance-editor-return');return mountEncounter();});
    await pickSeed();
    await page.getByLabel('Name', { exact: true }).fill('Old Town draft');
    await page.getByLabel('Start trigger',{exact:true}).selectOption('game-time');
    await page.getByLabel('Trigger mission').selectOption('awakening');
    await page.getByLabel('In-game minutes after completion').fill('45');
    await page.getByLabel('Also allow nearby percentage rolls without this trigger').check();
    await page.getByLabel('Show player choices').selectOption('lace_arrival_01');
    assert.equal(await page.getByLabel('Spoken line', { exact: true }).first().isVisible(), true);
    assert.equal(await page.getByLabel('Spoken line', { exact: true }).count(), 9);
    const waiting=page.getByRole('group',{name:'lace_wait_01',exact:true});
    const motions=await waiting.getByLabel('Animation',{exact:true}).evaluate(input=>[...input.list.options].map(o=>o.value));
    for(const name of ['sz-tiedbf','sz-tiedbf-look-back','sz-tiedbf-look-back-return'])assert.ok(motions.includes(name));
    await waiting.getByText('Advanced action settings',{exact:true}).click();
    await waiting.getByLabel('Repeat spoken line until canceled').check();
    assert.equal(await waiting.getByLabel('Repeat animation until canceled').isChecked(), false);
    await waiting.getByLabel('Spoken line',{exact:true}).fill('Still deciding?');
    await waiting.getByLabel('Wait before this line (seconds)').fill('7');
    await page.getByLabel('Spoken line', { exact: true }).first().fill('Preview only');
    await page.getByLabel('Import recording',{exact:true}).first().setInputFiles(path.join(base,'assets/audio/voice/bartender-ebb7d2f21c.ogg'));
    await page.getByText('Recorded',{exact:true}).waitFor();
    const bytes=require('node:fs').readFileSync(path.join(base,'assets/audio/voice/bartender-ebb7d2f21c.ogg'));
    await page.getByLabel('Spoken line',{exact:true}).nth(1).fill('Second take');
    await page.getByLabel('Bulk import recordings',{exact:true}).setInputFiles(
      ['lace_arrival_02.ogg','unknown.ogg'].map(name=>({name,mimeType:'audio/ogg',buffer:bytes})));
    await page.getByText(/1 imported.*unknown.ogg.*Unknown line ID/).waitFor();
    await page.getByRole('button', { name: '▶ Play This Chance Encounter' }).click();
    assert.equal(await page.evaluate(() => window.testStart), 'crossing');
    assert.deepEqual(await page.evaluate(()=>window.playedGraph.conditions.startTrigger),
      {kind:'game-time',target:'awakening',minutes:45,alsoRandom:true});
    assert.equal(await page.evaluate(() => window.waitingRepeat), true);
    assert.equal(await page.evaluate(() => window.decisionAfter), 'lace_arrival_01');
    assert.equal(await page.evaluate(() => window.testRecording.who), 'lace');
    assert.equal(await page.evaluate(() => window.testRecording.text), 'Preview only');
    await page.evaluate(() => mountEncounter());
    assert.equal(await page.getByLabel('Name', { exact: true }).inputValue(), 'Old Town draft');
    assert.equal(await page.getByLabel('Trigger mission').inputValue(),'awakening');
    assert.equal(await page.getByLabel('Spoken line', { exact: true }).first().isVisible(), true);
    assert.equal(await page.getByLabel('Spoken line', { exact: true }).first().inputValue(), 'Preview only');
    assert.equal(await waiting.getByLabel('Spoken line',{exact:true}).inputValue(),'Still deciding?');
    assert.equal(await waiting.getByLabel('Wait before this line (seconds)').inputValue(),'7');
    const group=id=>page.getByRole('group',{name:id,exact:true});
    const free=page.locator('section[data-conversation=free]');
    const first=group('lace_free_01'),second=group('lace_free_02'),third=group('lace_free_03');
    await first.getByLabel('Spoken line',{exact:true}).fill('First main action');
    await second.getByLabel('Animation',{exact:true}).fill('sz-tiedbf-look-back-return');
    await second.getByLabel('Animation speed (×)',{exact:true}).fill('0.5');
    await third.getByLabel('Spoken line',{exact:true}).fill('Third main action');
    await first.getByLabel('Select action',{exact:true}).check();
    await third.getByLabel('Select action',{exact:true}).check();
    await free.getByRole('button',{name:'Create playlist from selected'}).click();
    const main=free.locator('.encounter-main-playlist');
    const members=()=>main.locator(':scope > [data-line-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.lineId));
    assert.deepEqual(await members(),['lace_free_01','lace_free_03']);
    assert.equal(await first.getAttribute('data-conversation'),'free');
    await second.getByLabel('Select action',{exact:true}).check();
    await main.getByRole('button',{name:'Add selected to this playlist'}).click();
    assert.deepEqual(await members(),['lace_free_01','lace_free_02','lace_free_03']);
    const transfer=await page.evaluateHandle(()=>new DataTransfer());
    await third.getByText('Drag to reorder',{exact:true}).dispatchEvent('dragstart',{dataTransfer:transfer});
    const dropHandle=second.getByText('Drag to reorder',{exact:true});
    await dropHandle.dispatchEvent('dragover',{dataTransfer:transfer});
    await dropHandle.dispatchEvent('drop',{dataTransfer:transfer});
    await transfer.dispose();
    assert.deepEqual(await members(),['lace_free_01','lace_free_03','lace_free_02']);
    await third.getByRole('button',{name:'Move earlier',exact:true}).click();
    assert.deepEqual(await members(),['lace_free_03','lace_free_01','lace_free_02']);
    await third.getByRole('button',{name:'Remove from main playlist',exact:true}).click();
    assert.equal(await third.getByLabel('Spoken line',{exact:true}).inputValue(),'Third main action');
    assert.deepEqual(await members(),['lace_free_01','lace_free_02']);
    await main.getByLabel('Repeat',{exact:true}).selectOption('count');
    await main.getByLabel('Main playlist passes').fill('2');
    await first.getByRole('button',{name:'Create chance playlist',exact:true}).click();
    const chance=first.locator(':scope > .encounter-chance-playlist');
    await chance.getByLabel('Playlist chance (%)',{exact:true}).fill('50');
    await chance.getByLabel('Spoken line',{exact:true}).fill('Branch dialogue');
    assert.equal(await chance.getByLabel('After chance playlist').inputValue(),'reroll');
    await chance.getByRole('button',{name:'Add branch action'}).click();
    const branchActions=chance.locator(':scope > [data-line-id]');
    await branchActions.nth(1).getByLabel('Animation',{exact:true}).fill('sz-tiedbf-look-back-return');
    await branchActions.nth(1).getByRole('button',{name:'Remove from chance playlist',exact:true}).click();
    assert.equal(await branchActions.count(),1);
    await second.getByRole('button',{name:'Create chance playlist',exact:true}).click();
    const later=second.locator(':scope > .encounter-chance-playlist');
    await later.getByLabel('Playlist chance (%)',{exact:true}).fill('0');
    await later.getByLabel('After chance playlist').selectOption('action');
    await later.getByLabel('Return to action').selectOption('lace_free_01');
    // A recorded action changes conversation with its recording intact.
    await group('lace_arrival_02').getByLabel('Conversation for this line').selectOption('free');
    await group('lace_free_05').getByText('Recorded',{exact:true}).waitFor();
    await group('lace_free_05').getByLabel('Conversation for this line').selectOption('arrival');
    await page.getByText('Apartment placement and animation', { exact: true }).click();
    await page.getByRole('button', { name: 'Preview in apartment' }).click();
    assert.equal(await page.evaluate(() => window.testStart), 'flat');

    await page.locator('.encounter-board').getByRole('button',{name:'Lace',exact:true}).click();
    await page.getByRole('button',{name:'Start from this point: Free Lace',exact:true}).last().click();
    assert.equal(await page.evaluate(()=>window.testStart),'rescue');
    await free.getByRole('button',{name:'Start from this point: Free Lace',exact:true}).click();
    assert.deepEqual(await page.evaluate(()=>window.testPoint),{section:'free'});
    await chance.getByRole('button',{name:'Start from this point: Chance playlist 1',exact:true}).click();
    assert.deepEqual(await page.evaluate(()=>[window.testPoint.section,window.testPoint.target.branch.actions.length]),['free',1]);
    await main.getByRole('button',{name:'Start from this point: Main playlist 1',exact:true}).click();
    assert.equal(await page.evaluate(()=>window.testPoint.target.segment.rows[0].id),'lace_free_01');
    const branchStart=chance.getByRole('button',{name:'Preview execution: Chance playlist 1',exact:true});
    await branchStart.click();
    await free.getByText(/Playing .*Branch dialogue/).waitFor();
    await free.getByText('Preview complete',{exact:true}).waitFor();
    await page.evaluate(()=>{Math.random=()=>.99;});
    await main.getByRole('button',{name:'Preview execution: Main playlist 1',exact:true}).click();
    await free.getByText(/Playing .*First main action/).waitFor();
    await free.getByRole('button',{name:'Stop execution preview',exact:true}).click();
    await free.getByText('Preview stopped',{exact:true}).waitFor();

    await page.evaluate(()=>{const rolls=[.1,.2,.95,.3,.99,.3];Math.random=()=>rolls.shift()??.99;});
    const encounterSounds=page.locator('.encounter-sound-cues').filter({has:page.getByText(/Encounter start and stop sounds/)});
    await encounterSounds.locator('summary').click();
    await encounterSounds.getByRole('button',{name:'Add sound effect',exact:true}).click();
    await free.getByRole('button',{name:'Preview execution: Free Lace',exact:true}).click();
    await free.getByText(/Playing .*First main action/).waitFor();
    await free.getByText(/Reroll after .*First main action/).first().waitFor();
    await free.getByText(/Rolled 95.00% after .*First main action .* Continue/).first().waitFor();
    await free.getByRole('button',{name:'Stop execution preview',exact:true}).click();
    await free.getByText('Preview stopped',{exact:true}).waitFor();
    await encounterSounds.getByRole('button',{name:'Remove sound effect',exact:true}).click();
    if(process.env.ENCOUNTER_SCREENSHOT)await free.screenshot({path:process.env.ENCOUNTER_SCREENSHOT});
    await page.getByRole('button',{name:'Save draft',exact:true}).click();
    await page.getByText('Saved draft',{exact:true}).waitFor();
    await page.evaluate(()=>mountEncounter());
    assert.equal(await picker.inputValue(), seed.id);
    assert.deepEqual(await members(),['lace_free_01','lace_free_04','lace_free_02']);
    assert.equal(await main.getByLabel('Main playlist passes').inputValue(),'2');
    assert.equal(await second.locator(':scope > .encounter-action-fields').getByLabel('Animation speed (×)',{exact:true}).inputValue(),'0.5');
    assert.equal(await chance.getByLabel('Playlist chance (%)',{exact:true}).inputValue(),'50');
    assert.equal(await later.getByLabel('Return to action').inputValue(),'lace_free_01');
    await group('lace_arrival_02').getByText('Recorded',{exact:true}).waitFor();
    assert.equal(await second.locator(':scope > .encounter-action-fields').getByLabel('Animation',{exact:true}).inputValue(),'sz-tiedbf-look-back-return');
    await main.locator(':scope > summary').click();
    assert.equal(await first.isVisible(),false);
    await main.locator(':scope > summary').click();
    assert.equal(await first.isVisible(),true);
    const original=group('lace_arrival_01');
    await original.getByRole('button',{name:'Clone action',exact:true}).click();
    await page.getByRole('button',{name:'Apply',exact:true}).click();
    const cloneId=await page.locator('[data-line-id]').evaluateAll(rows=>rows.find(row=>
      row.dataset.lineId!=='lace_arrival_01'&&row.querySelector('textarea[aria-label="Spoken line"]')?.value==='Preview only'
    )?.dataset.lineId);
    assert.ok(cloneId);
    assert.notEqual(cloneId,'lace_arrival_01');
    await group(cloneId).getByText('Recorded',{exact:true}).waitFor();
    await group(cloneId).getByLabel('Select action',{exact:true}).check();
    await page.getByRole('button',{name:'Move to Saved Actions',exact:true}).click();
    await page.getByText('Saved Actions (1)',{exact:true}).waitFor();
    assert.equal(await group(cloneId).count(),0);
    await page.getByRole('button',{name:'Save draft',exact:true}).click();
    await page.getByText('Saved draft',{exact:true}).waitFor();
    await page.evaluate(()=>mountEncounter());
    await pickSeed();
    await page.getByText('Saved Actions (1)',{exact:true}).click();
    await page.getByRole('button',{name:'Restore action',exact:true}).click();
    await page.getByRole('button',{name:'Apply',exact:true}).click();
    await page.getByText('Saved Actions (0)',{exact:true}).waitFor();
    await page.getByRole('button',{name:/Play This Chance Encounter/}).click();
    const copies=await page.evaluate(()=>window.playedGraph.dialogue.filter(row=>row.text==='Preview only'));
    assert.equal(copies.length,2);
    assert.equal(copies[0].recording.hash,copies[1].recording.hash);
    assert.notEqual(copies[0].id,copies[1].id);
    await first.getByRole('button',{name:'Clone action',exact:true}).first().click();
    await page.getByLabel('Include attached chance playlists',{exact:true}).check();
    await page.getByRole('button',{name:'Apply',exact:true}).click();
    await page.getByRole('button',{name:/Play This Chance Encounter/}).click();
    const duplicated=await page.evaluate(()=>window.playedGraph.dialogue.filter(row=>row.text==='First main action'));
    assert.equal(duplicated.length,2);
    assert.equal(duplicated[0].mainPlaylist,duplicated[1].mainPlaylist);
    assert.notEqual(duplicated[0].branches[0].actions[0],duplicated[1].branches[0].actions[0]);
    const standalone=free.locator(':scope > [data-line-id]');
    await main.getByRole('button',{name:'Add action before playlist',exact:true}).click();
    await page.locator('textarea:focus').fill('New standalone action');
    const added=standalone.filter({has:page.locator('textarea:focus')});
    const addedId=await added.getAttribute('data-line-id');
    const row=group(addedId);
    await row.getByRole('button',{name:'Move later',exact:true}).click();
    assert.equal(await row.evaluate(node=>node.previousElementSibling.classList.contains('encounter-main-playlist')),true);
    await first.locator(':scope > .encounter-add-action').getByRole('button',{name:'Add action',exact:true}).click();
    await page.locator('textarea:focus').fill('After the attached chance playlist');
    assert.equal(await page.locator('textarea:focus').evaluate(node=>node.closest('[data-line-id]').previousElementSibling.dataset.lineId),'lace_free_01');
    const branchFirst=chance.locator(':scope > [data-line-id]').first();
    await branchFirst.getByRole('button',{name:'Add action before',exact:true}).click();
    await page.locator('textarea:focus').fill('Inserted in chance playlist');
    assert.equal(await chance.locator(':scope > [data-line-id]').first().getByLabel('Spoken line',{exact:true}).inputValue(),'Inserted in chance playlist');
    await chance.locator(':scope > [data-line-id]').first().getByRole('button',{name:'Move action',exact:true}).click();
    await page.getByLabel('Destination',{exact:true}).selectOption({label:'Free Lace / Conversation'});
    await page.getByRole('button',{name:'Apply',exact:true}).click();
    assert.equal(await standalone.last().getByLabel('Spoken line',{exact:true}).inputValue(),'Inserted in chance playlist');

    const encounterName=page.getByLabel('Name',{exact:true});
    await page.getByRole('button',{name:'Publish',exact:true}).click();
    await page.getByRole('button',{name:'Unpublish',exact:true}).waitFor();
    await encounterName.fill('Unsaved after publish');
    const published=page.getByRole('group',{name:'Currently published settings'});
    const chanceBefore=await page.getByLabel('Encounter activation chance (%)').inputValue();
    await page.getByLabel('Encounter activation chance (%)').fill('3');
    await published.getByText(new RegExp('Encounter activation '+chanceBefore+'%')).waitFor();
    await published.getByText('Live activation diagnostics').click();
    await published.getByText(/Published account check.*Eligible for a percentage roll/).waitFor();
    await published.getByText(/Next check.*in \d+s/).waitFor();
    await page.getByRole('button',{name:'Unpublish',exact:true}).click();
    await page.getByText('Unpublished · Unsaved draft changes',{exact:true}).waitFor();
    assert.equal(await encounterName.inputValue(),'Unsaved after publish');
    assert(await page.getByRole('button',{name:'Unpublish',exact:true}).isDisabled());
    assert.equal(await page.getByRole('button',{name:'Play published version',exact:true}).count(),0);
    assert.equal((await page.evaluate(()=>window.unpublishPayload)).graph,undefined);
    await page.getByRole('button',{name:'Save draft',exact:true}).click();
    await page.getByText('Saved draft',{exact:true}).waitFor();
    await page.evaluate(()=>{
      window.VoidSoundStudio={asset:(_,src)=>({src}),player:asset=>{
        window.auditionSrc=asset.src;window.auditionStopped=false;
        return {dispose(){window.auditionStopped=true;}};
      }};
    });
    await page.getByRole('button',{name:'New encounter',exact:true}).click();
    await page.getByLabel('Encounter location',{exact:true}).selectOption('planet-low-quay');
    await page.getByRole('button',{name:'Add cast member',exact:true}).click();
    const file=require('node:fs').readFileSync(path.join(base,'assets/models/keycards/kade-lace-key.glb'));
    await page.getByLabel('Import .glb',{exact:true}).setInputFiles({name:'Nia_Meshy_preview.glb',mimeType:'model/gltf-binary',buffer:file});
    await page.getByText('Local model: Nia_Meshy_preview.glb',{exact:true}).waitFor();
    assert.equal(await page.getByLabel('NPC ID',{exact:true}).inputValue(),'nia');
    assert.equal(await page.getByLabel('NPC name',{exact:true}).inputValue(),'Nia');
    const emptyFree=page.locator('section[data-section=opening]');
    await emptyFree.getByRole('button',{name:'Add action to conversation',exact:true}).click();
    assert.equal(await emptyFree.locator(':scope > [data-line-id]').count(),1);
    assert.equal(await emptyFree.locator('textarea:focus').count(),1);
    assert.equal(await emptyFree.getByLabel('Speaker',{exact:true}).inputValue(),'nia');
    const sounds=emptyFree.locator('.encounter-dialogue-action > .encounter-sound-cues');
    await sounds.locator('summary').click();
    const addSound=sounds.getByRole('button',{name:'Add sound effect',exact:true});
    await addSound.click();
    const builtIn=sounds.getByLabel('Built-in sound',{exact:true});
    await builtIn.fill('assets/audio/ambience/door-lock.ogg');await builtIn.press('Tab');
    await sounds.getByLabel('Loop sound effect',{exact:true}).check();
    await sounds.getByLabel('Stop loop',{exact:true}).selectOption('seconds');
    await sounds.getByLabel('Loop duration (seconds)',{exact:true}).fill('2');
    await addSound.click();
    const mp3=require('node:fs').readFileSync(path.join(base,'assets/audio/voice/kade-taxi-impact.mp3'));
    await sounds.getByLabel('Import local sound file',{exact:true}).nth(1).setInputFiles({name:'taxi.mp3',mimeType:'audio/mpeg',buffer:mp3});
    await sounds.getByText('Using imported file: taxi.mp3',{exact:true}).waitFor();
    assert.equal(await builtIn.nth(1).isVisible(),false);
    await sounds.getByRole('button',{name:'Choose a built-in sound instead'}).click();
    await builtIn.nth(1).fill('Sound01');await builtIn.nth(1).press('Tab');
    await sounds.getByText(/Still using imported file: taxi.mp3/).waitFor();
    const volume=sounds.getByLabel('Volume (0–1)',{exact:true}).nth(1);
    await volume.fill('2');
    await sounds.getByText('Enter a value from 0 to 1.',{exact:true}).waitFor();
    assert.equal(await volume.getAttribute('aria-invalid'),'true');
    await volume.fill('1');
    assert.equal(await volume.getAttribute('aria-invalid'),'false');
    await sounds.getByLabel('Cue moment',{exact:true}).nth(1).selectOption('end');
    assert.match(await emptyFree.locator('.encounter-duration').first().innerText(),/Estimated duration/);
    await page.getByRole('button',{name:'Publish',exact:true}).click();
    await page.getByText(/Imported GLBs are stored in this browser/).waitFor();
    await page.getByRole('button',{name:'Save draft',exact:true}).click();
    await page.getByText('Saved draft',{exact:true}).waitFor();
    if(!await sounds.getByRole('button',{name:'Preview sound',exact:true}).nth(1).isVisible())await sounds.locator('summary').click();
    await sounds.getByRole('button',{name:'Preview sound',exact:true}).nth(1).click();
    assert.match(await page.evaluate(()=>window.auditionSrc),/^imported:/);
    await page.getByRole('button',{name:/Play This Chance Encounter/}).click();
    assert.equal(await page.evaluate(()=>window.auditionStopped),true);
    const castDraft=await page.evaluate(async()=>{
      const graph=window.playedGraph;
      const cues=graph.dialogue[0].soundCues;
      const hash=VoidChanceEncounter.importedSoundHash(cues[1].src);
      return {scene:graph.playtest.scene,name:graph.cast[0].name,bytes:(await VoidChanceEncounter.castAsset(graph.cast[0].localAsset)).size,cues:cues.map(cue=>[cue.when,cue.stop]),soundBytes:(await VoidVoiceImports.getData(hash)).byteLength};
    });
    assert.deepEqual(castDraft,{scene:'planet-low-quay',name:'Nia',bytes:file.length,cues:[['start','seconds'],['end',undefined]],soundBytes:mp3.length});
    const game = await browser.newPage();
    await game.addScriptTag({path:path.join(base,'chance-encounter.js')});
    const gameSource = require('node:fs').readFileSync(path.join(base,'chance-encounter-game.js'),'utf8');
    await game.addScriptTag({content:gameSource
      .replace('root.VoidEncounterGame={','root.VoidEncounterGame={runGraph,')
      .replace('async function drop(run){','async function drop(run){run.holds=true;} async function originalDrop(run){')});
    const pickedUp=await game.evaluate(async()=>{
      const run={private:true,graph:{id:'dropped-cardkey',start:'item',nodes:[
        {id:'item',kind:'item',edges:[{to:'end'}]},{id:'end',kind:'end',edges:[]}
      ]},signal:new AbortController().signal};
      await VoidEncounterGame.runGraph(run,'item');
      return {holds:run.holds,node:run.node.id};
    });
    assert.deepEqual(pickedUp,{holds:true,node:'end'});
    assert.equal(await game.getByRole('status').count(),0);
    await game.close();
    console.log('Draft playback, selection, drag and drop, chance returns, cancellation and save/reload passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
